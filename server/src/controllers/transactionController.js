import mongoose from 'mongoose';
import { Transaction } from '../models/Transaction.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const listTransactions = asyncHandler(async (req, res) => {
  const {
    type = '',
    productId = '',
    rollId = '',
    vendorId = '',
    startDate = '',
    endDate = '',
    page = '1',
    limit = '25',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(200, Math.max(1, parseInt(limit, 10) || 25));
  const skip = (pageNum - 1) * limitNum;

  const filter = {};

  if (type && type !== 'ALL') {
    filter.type = type;
  }

  if (productId) {
    if (!mongoose.isValidObjectId(productId)) {
      throw new ApiError(400, 'Invalid productId');
    }
    filter.product = productId;
  }

  if (rollId) {
    if (!mongoose.isValidObjectId(rollId)) {
      throw new ApiError(400, 'Invalid rollId');
    }
    filter.roll = rollId;
  }

  if (vendorId) {
    if (!mongoose.isValidObjectId(vendorId)) {
      throw new ApiError(400, 'Invalid vendorId');
    }
    filter.vendor = vendorId;
  }

  if (startDate || endDate) {
    filter.createdAt = {};
    if (startDate) {
      const start = new Date(startDate);
      if (Number.isNaN(start.getTime())) {
        throw new ApiError(400, 'Invalid startDate');
      }
      filter.createdAt.$gte = start;
    }
    if (endDate) {
      const end = new Date(endDate);
      if (Number.isNaN(end.getTime())) {
        throw new ApiError(400, 'Invalid endDate');
      }
      // Include the entire end day when a YYYY-MM-DD date string is passed.
      if (endDate.length <= 10) {
        end.setHours(23, 59, 59, 999);
      }
      filter.createdAt.$lte = end;
    }
  }

  const [items, total] = await Promise.all([
    Transaction.find(filter)
      .populate('product', 'name sku category isActive')
      .populate('roll', 'rollId status remainingLength')
      .populate('vendor', 'name')
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNum)
      .lean(),
    Transaction.countDocuments(filter),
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
    'Transactions fetched'
  );
});
