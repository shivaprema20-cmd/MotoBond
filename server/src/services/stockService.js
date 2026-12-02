import mongoose from 'mongoose';
import { Product } from '../models/Product.js';
import { Vendor } from '../models/Vendor.js';
import { Roll } from '../models/Roll.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';

function roundLength(value) {
  return Math.round(value * 10000) / 10000;
}

function buildRollLookupFilter(rollIdentifier) {
  if (mongoose.isValidObjectId(rollIdentifier)) {
    return { _id: rollIdentifier };
  }
  return { rollId: String(rollIdentifier).trim().toUpperCase() };
}

function formatRollId(sku, sequence) {
  const prefix = sku.startsWith('MB-') ? sku : `MB-${sku}`;
  return `${prefix}-${String(sequence).padStart(4, '0')}`;
}

export async function receiveStock({
  productId,
  vendorId,
  rollCount,
  lengthPerRoll,
  unitCostPerMetre,
  receivedAt,
  purchaseRef = '',
  note = '',
}) {
  if (!mongoose.isValidObjectId(productId)) {
    throw new ApiError(400, 'Invalid product ID');
  }
  if (!mongoose.isValidObjectId(vendorId)) {
    throw new ApiError(400, 'Invalid vendor ID');
  }

  const vendor = await Vendor.findById(vendorId);
  if (!vendor) {
    throw new ApiError(404, 'Vendor not found');
  }
  if (!vendor.isActive) {
    throw new ApiError(400, 'Cannot receive stock from a deactivated vendor');
  }

  const existingProduct = await Product.findById(productId);
  if (!existingProduct) {
    throw new ApiError(404, 'Product not found');
  }
  if (!existingProduct.isActive) {
    throw new ApiError(400, 'Cannot receive stock for a deactivated product');
  }

  const updatedProduct = await Product.findOneAndUpdate(
    { _id: productId, isActive: true },
    { $inc: { rollSequence: rollCount } },
    { new: true, select: '+rollSequence' }
  );

  const normalizedLength = roundLength(lengthPerRoll);
  const startSeq = updatedProduct.rollSequence - rollCount + 1;
  const receiveDate = receivedAt ? new Date(receivedAt) : new Date();

  const rollDocs = [];
  for (let i = 0; i < rollCount; i += 1) {
    const seq = startSeq + i;
    rollDocs.push({
      rollId: formatRollId(updatedProduct.sku, seq),
      product: updatedProduct._id,
      vendor: vendor._id,
      originalLength: normalizedLength,
      remainingLength: normalizedLength,
      unitCostPerMetre,
      status: 'AVAILABLE',
      receivedAt: receiveDate,
      purchaseRef,
    });
  }

  const createdRolls = await Roll.insertMany(rollDocs);

  const txNote =
    note ||
    (purchaseRef
      ? `Received ${rollCount} roll(s) via ${purchaseRef}`
      : `Received ${rollCount} roll(s)`);

  const transactionDocs = createdRolls.map((roll) => ({
    type: 'RECEIPT',
    product: updatedProduct._id,
    roll: roll._id,
    vendor: vendor._id,
    quantity: normalizedLength,
    lengthBefore: 0,
    lengthAfter: normalizedLength,
    note: txNote,
    createdAt: receiveDate,
  }));

  await Transaction.insertMany(transactionDocs);

  return {
    product: {
      _id: updatedProduct._id,
      name: updatedProduct.name,
      sku: updatedProduct.sku,
    },
    vendor: {
      _id: vendor._id,
      name: vendor.name,
    },
    rollsCreated: createdRolls.length,
    totalLengthAdded: roundLength(createdRolls.length * normalizedLength),
    rolls: createdRolls,
  };
}

export async function cutRoll({ rollId, cutLength, note = '' }) {
  const normalizedCut = roundLength(cutLength);
  if (!(normalizedCut > 0)) {
    throw new ApiError(400, 'Cut length must be greater than 0');
  }

  const idFilter = buildRollLookupFilter(rollId);

  // Atomic check-and-deduct prevents concurrent cuts from over-deducting.
  const updatedRoll = await Roll.findOneAndUpdate(
    {
      ...idFilter,
      status: 'AVAILABLE',
      remainingLength: { $gte: normalizedCut },
    },
    [
      {
        $set: {
          remainingLength: {
            $round: [{ $subtract: ['$remainingLength', normalizedCut] }, 4],
          },
          status: {
            $cond: [
              {
                $lte: [
                  { $round: [{ $subtract: ['$remainingLength', normalizedCut] }, 4] },
                  0,
                ],
              },
              'CONSUMED',
              'AVAILABLE',
            ],
          },
        },
      },
    ],
    { new: true }
  )
    .populate('product', 'name sku category isActive')
    .populate('vendor', 'name');

  if (!updatedRoll) {
    const existing = await Roll.findOne(idFilter).lean();
    if (!existing) {
      throw new ApiError(404, 'Roll not found');
    }
    if (existing.status !== 'AVAILABLE') {
      throw new ApiError(
        400,
        `Roll ${existing.rollId} is ${existing.status} and cannot be cut`
      );
    }
    throw new ApiError(
      400,
      `Cut length (${normalizedCut} m) exceeds remaining length (${existing.remainingLength} m) on roll ${existing.rollId}`
    );
  }

  const lengthAfter = roundLength(updatedRoll.remainingLength);
  const lengthBefore = roundLength(lengthAfter + normalizedCut);

  const transaction = await Transaction.create({
    type: 'CUT',
    product: updatedRoll.product._id,
    roll: updatedRoll._id,
    vendor: updatedRoll.vendor?._id,
    quantity: normalizedCut,
    lengthBefore,
    lengthAfter,
    note,
  });

  return {
    roll: updatedRoll,
    transaction,
  };
}

export async function adjustRoll({ rollId, newLength, note }) {
  if (!note || !note.trim()) {
    throw new ApiError(400, 'A reason is required for stock adjustments');
  }
  const normalizedNew = roundLength(newLength);
  if (normalizedNew < 0) {
    throw new ApiError(400, 'Adjusted length cannot be negative');
  }

  const idFilter = buildRollLookupFilter(rollId);
  const nextStatus = normalizedNew === 0 ? 'CONSUMED' : 'AVAILABLE';

  const rollBefore = await Roll.findOneAndUpdate(
    { ...idFilter, status: { $ne: 'DAMAGED' } },
    {
      $set: {
        remainingLength: normalizedNew,
        status: nextStatus,
      },
    },
    { new: false }
  );

  if (!rollBefore) {
    const existing = await Roll.findOne(idFilter).lean();
    if (!existing) {
      throw new ApiError(404, 'Roll not found');
    }
    throw new ApiError(
      400,
      `Roll ${existing.rollId} is marked DAMAGED and cannot be adjusted`
    );
  }

  const lengthBefore = roundLength(rollBefore.remainingLength);
  const delta = roundLength(Math.abs(normalizedNew - lengthBefore));

  const [updatedRoll, transaction] = await Promise.all([
    Roll.findById(rollBefore._id)
      .populate('product', 'name sku category')
      .populate('vendor', 'name'),
    Transaction.create({
      type: 'ADJUSTMENT',
      product: rollBefore.product,
      roll: rollBefore._id,
      vendor: rollBefore.vendor,
      quantity: delta,
      lengthBefore,
      lengthAfter: normalizedNew,
      note: note.trim(),
    }),
  ]);

  return {
    roll: updatedRoll,
    transaction,
  };
}

export async function damageRoll({ rollId, note = 'Marked as damaged' }) {
  const idFilter = buildRollLookupFilter(rollId);

  const rollBefore = await Roll.findOneAndUpdate(
    { ...idFilter, status: 'AVAILABLE' },
    {
      $set: {
        status: 'DAMAGED',
        remainingLength: 0,
      },
    },
    { new: false }
  );

  if (!rollBefore) {
    const existing = await Roll.findOne(idFilter).lean();
    if (!existing) {
      throw new ApiError(404, 'Roll not found');
    }
    throw new ApiError(
      400,
      `Roll ${existing.rollId} is ${existing.status}; only AVAILABLE rolls can be marked damaged`
    );
  }

  const lengthBefore = roundLength(rollBefore.remainingLength);

  const [updatedRoll, transaction] = await Promise.all([
    Roll.findById(rollBefore._id)
      .populate('product', 'name sku category')
      .populate('vendor', 'name'),
    Transaction.create({
      type: 'DAMAGE',
      product: rollBefore.product,
      roll: rollBefore._id,
      vendor: rollBefore.vendor,
      quantity: lengthBefore,
      lengthBefore,
      lengthAfter: 0,
      note: note?.trim() || 'Marked as damaged',
    }),
  ]);

  return {
    roll: updatedRoll,
    transaction,
  };
}
