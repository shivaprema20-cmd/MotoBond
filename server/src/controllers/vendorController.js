import mongoose from 'mongoose';
import { Vendor } from '../models/Vendor.js';
import { Roll } from '../models/Roll.js';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const listVendors = asyncHandler(async (req, res) => {
  const {
    search = '',
    activeOnly = 'true',
    page = '1',
    limit = '50',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const matchStage = {};
  if (activeOnly === 'true') {
    matchStage.isActive = true;
  } else if (activeOnly === 'inactive') {
    matchStage.isActive = false;
  }

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    matchStage.$or = [
      { name: regex },
      { contactPerson: regex },
      { email: regex },
    ];
  }

  const pipeline = [
    { $match: matchStage },
    {
      $lookup: {
        from: 'rolls',
        let: { vendorId: '$_id' },
        pipeline: [
          { $match: { $expr: { $eq: ['$vendor', '$$vendorId'] } } },
          {
            $group: {
              _id: null,
              totalRollsSupplied: { $sum: 1 },
              totalMetresSupplied: { $sum: '$originalLength' },
              totalPurchaseValue: {
                $sum: { $multiply: ['$originalLength', '$unitCostPerMetre'] },
              },
            },
          },
        ],
        as: 'supplyStats',
      },
    },
    {
      $addFields: {
        totalRollsSupplied: {
          $ifNull: [{ $arrayElemAt: ['$supplyStats.totalRollsSupplied', 0] }, 0],
        },
        totalMetresSupplied: {
          $round: [
            {
              $ifNull: [
                { $arrayElemAt: ['$supplyStats.totalMetresSupplied', 0] },
                0,
              ],
            },
            2,
          ],
        },
        totalPurchaseValue: {
          $round: [
            {
              $ifNull: [
                { $arrayElemAt: ['$supplyStats.totalPurchaseValue', 0] },
                0,
              ],
            },
            2,
          ],
        },
      },
    },
    { $project: { supplyStats: 0 } },
    { $sort: { name: 1 } },
    {
      $facet: {
        items: [{ $skip: skip }, { $limit: limitNum }],
        totalCount: [{ $count: 'count' }],
      },
    },
  ];

  const [result] = await Vendor.aggregate(pipeline);
  const items = result?.items || [];
  const total = result?.totalCount?.[0]?.count || 0;

  return sendSuccess(
    res,
    200,
    {
      items,
      pagination: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.max(1, Math.ceil(total / limitNum)),
      },
    },
    'Vendors fetched'
  );
});

export const getVendorById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid vendor ID');
  }

  const vendor = await Vendor.findById(id).lean();
  if (!vendor) {
    throw new ApiError(404, 'Vendor not found');
  }

  const vendorObjectId = new mongoose.Types.ObjectId(id);

  const [productsSupplied, purchaseHistory] = await Promise.all([
    Roll.aggregate([
      { $match: { vendor: vendorObjectId } },
      {
        $group: {
          _id: '$product',
          rollsSupplied: { $sum: 1 },
          totalMetres: { $sum: '$originalLength' },
          availableMetres: {
            $sum: {
              $cond: [{ $eq: ['$status', 'AVAILABLE'] }, '$remainingLength', 0],
            },
          },
          totalSpend: {
            $sum: { $multiply: ['$originalLength', '$unitCostPerMetre'] },
          },
          lastSuppliedAt: { $max: '$receivedAt' },
        },
      },
      {
        $lookup: {
          from: 'products',
          localField: '_id',
          foreignField: '_id',
          as: 'product',
        },
      },
      { $unwind: '$product' },
      {
        $project: {
          _id: 0,
          productId: '$product._id',
          name: '$product.name',
          sku: '$product.sku',
          category: '$product.category',
          rollsSupplied: 1,
          totalMetres: { $round: ['$totalMetres', 2] },
          availableMetres: { $round: ['$availableMetres', 2] },
          totalSpend: { $round: ['$totalSpend', 2] },
          lastSuppliedAt: 1,
        },
      },
      { $sort: { lastSuppliedAt: -1 } },
    ]),
    Transaction.find({ vendor: vendorObjectId, type: 'RECEIPT' })
      .populate('product', 'name sku category')
      .populate('roll', 'rollId purchaseRef unitCostPerMetre')
      .sort({ createdAt: -1 })
      .limit(50)
      .lean(),
  ]);

  return sendSuccess(
    res,
    200,
    {
      vendor,
      productsSupplied,
      purchaseHistory,
    },
    'Vendor details fetched'
  );
});

export const createVendor = asyncHandler(async (req, res) => {
  const vendor = await Vendor.create(req.body);
  return sendSuccess(res, 201, vendor, 'Vendor created successfully');
});

export const updateVendor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid vendor ID');
  }

  const updated = await Vendor.findByIdAndUpdate(
    id,
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new ApiError(404, 'Vendor not found');
  }

  return sendSuccess(res, 200, updated, 'Vendor updated successfully');
});

export const deactivateVendor = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid vendor ID');
  }

  const updated = await Vendor.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(404, 'Vendor not found');
  }

  return sendSuccess(res, 200, updated, 'Vendor deactivated successfully');
});
