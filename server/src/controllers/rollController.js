import mongoose from 'mongoose';
import { Roll } from '../models/Roll.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const listRolls = asyncHandler(async (req, res) => {
  const {
    productId = '',
    vendorId = '',
    status = '',
    search = '',
    page = '1',
    limit = '50',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 50));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};

  if (productId) {
    if (!mongoose.isValidObjectId(productId)) {
      throw new ApiError(400, 'Invalid productId');
    }
    filter.product = productId;
  }

  if (vendorId) {
    if (!mongoose.isValidObjectId(vendorId)) {
      throw new ApiError(400, 'Invalid vendorId');
    }
    filter.vendor = vendorId;
  }

  if (status && status !== 'ALL') {
    filter.status = status;
  }

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    filter.$or = [{ rollId: regex }, { purchaseRef: regex }];
  }

  const [items, total] = await Promise.all([
    Roll.find(filter)
      .populate('product', 'name sku category widthMm thickness brand isActive')
      .populate('vendor', 'name contactPerson')
      .sort({ status: 1, receivedAt: -1, rollId: 1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Roll.countDocuments(filter),
  ]);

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
    'Rolls fetched'
  );
});
