import mongoose from 'mongoose';
import { Product, PRODUCT_CATEGORIES } from '../models/Product.js';
import { Roll } from '../models/Roll.js';
import { ApiError } from '../utils/ApiError.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export const getCategories = asyncHandler(async (_req, res) => {
  return sendSuccess(res, 200, PRODUCT_CATEGORIES, 'Categories fetched');
});

export const listProducts = asyncHandler(async (req, res) => {
  const {
    search = '',
    category = '',
    activeOnly = 'true',
    lowStockOnly = 'false',
    page = '1',
    limit = '25',
  } = req.query;

  const pageNum = Math.max(1, parseInt(page, 10) || 1);
  const limitNum = Math.min(300, Math.max(1, parseInt(limit, 10) || 25));
  const skip = (pageNum - 1) * limitNum;

  const matchStage = {};
  if (activeOnly === 'true') {
    matchStage.isActive = true;
  } else if (activeOnly === 'inactive') {
    matchStage.isActive = false;
  }

  if (category && category !== 'ALL') {
    matchStage.category = category;
  }

  if (search.trim()) {
    const regex = new RegExp(escapeRegex(search.trim()), 'i');
    matchStage.$or = [{ name: regex }, { sku: regex }, { brand: regex }];
  }

  const pipeline = [
    { $match: matchStage },
    {
      $lookup: {
        from: 'rolls',
        let: { prodId: '$_id' },
        pipeline: [
          {
            $match: {
              $expr: {
                $and: [
                  { $eq: ['$product', '$$prodId'] },
                  { $eq: ['$status', 'AVAILABLE'] },
                ],
              },
            },
          },
          {
            $group: {
              _id: null,
              availableRollCount: { $sum: 1 },
              totalAvailableMetres: { $sum: '$remainingLength' },
              inventoryValue: {
                $sum: { $multiply: ['$remainingLength', '$unitCostPerMetre'] },
              },
            },
          },
        ],
        as: 'stockStats',
      },
    },
    {
      $addFields: {
        availableRollCount: {
          $ifNull: [{ $arrayElemAt: ['$stockStats.availableRollCount', 0] }, 0],
        },
        totalAvailableMetres: {
          $round: [
            {
              $ifNull: [
                { $arrayElemAt: ['$stockStats.totalAvailableMetres', 0] },
                0,
              ],
            },
            2,
          ],
        },
        inventoryValue: {
          $round: [
            {
              $ifNull: [{ $arrayElemAt: ['$stockStats.inventoryValue', 0] }, 0],
            },
            2,
          ],
        },
      },
    },
    {
      $addFields: {
        isLowStock: {
          $and: [
            { $eq: ['$isActive', true] },
            { $lt: ['$totalAvailableMetres', '$minStockLevel'] },
          ],
        },
      },
    },
    { $project: { stockStats: 0, rollSequence: 0 } },
  ];

  if (lowStockOnly === 'true') {
    pipeline.push({ $match: { isLowStock: true } });
  }

  pipeline.push(
    { $sort: { sku: 1 } },
    {
      $facet: {
        items: [{ $skip: skip }, { $limit: limitNum }],
        totalCount: [{ $count: 'count' }],
      },
    }
  );

  const [result] = await Product.aggregate(pipeline);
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
    'Products fetched'
  );
});

export const getProductById = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid product ID');
  }

  const product = await Product.findById(id).lean();
  if (!product) {
    throw new ApiError(404, 'Product not found');
  }

  const rolls = await Roll.find({ product: id })
    .populate('vendor', 'name')
    .sort({ status: 1, receivedAt: -1 })
    .lean();

  const availableRolls = rolls.filter((r) => r.status === 'AVAILABLE');
  const totalAvailableMetres = Number(
    availableRolls.reduce((sum, r) => sum + r.remainingLength, 0).toFixed(2)
  );
  const inventoryValue = Number(
    availableRolls
      .reduce((sum, r) => sum + r.remainingLength * r.unitCostPerMetre, 0)
      .toFixed(2)
  );

  return sendSuccess(
    res,
    200,
    {
      ...product,
      availableRollCount: availableRolls.length,
      totalAvailableMetres,
      inventoryValue,
      isLowStock: product.isActive && totalAvailableMetres < product.minStockLevel,
      rolls,
    },
    'Product details fetched'
  );
});

export const createProduct = asyncHandler(async (req, res) => {
  const existing = await Product.findOne({ sku: req.body.sku }).lean();
  if (existing) {
    throw new ApiError(409, `A product with SKU ${req.body.sku} already exists`);
  }

  const product = await Product.create(req.body);
  return sendSuccess(res, 201, product, 'Product created successfully');
});

export const updateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid product ID');
  }

  if (req.body.sku) {
    const duplicate = await Product.findOne({
      sku: req.body.sku,
      _id: { $ne: id },
    }).lean();
    if (duplicate) {
      throw new ApiError(409, `SKU ${req.body.sku} is already in use`);
    }
  }

  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: req.body },
    { new: true, runValidators: true }
  );

  if (!updated) {
    throw new ApiError(404, 'Product not found');
  }

  return sendSuccess(res, 200, updated, 'Product updated successfully');
});

export const deactivateProduct = asyncHandler(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) {
    throw new ApiError(400, 'Invalid product ID');
  }

  const updated = await Product.findByIdAndUpdate(
    id,
    { $set: { isActive: false } },
    { new: true }
  );

  if (!updated) {
    throw new ApiError(404, 'Product not found');
  }

  return sendSuccess(res, 200, updated, 'Product deactivated successfully');
});
