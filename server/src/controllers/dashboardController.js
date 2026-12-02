import { Product } from '../models/Product.js';
import { Roll } from '../models/Roll.js';
import { Transaction } from '../models/Transaction.js';
import { Vendor } from '../models/Vendor.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const getDashboardSummary = asyncHandler(async (_req, res) => {
  const fourteenDaysAgo = new Date();
  fourteenDaysAgo.setDate(fourteenDaysAgo.getDate() - 13);
  fourteenDaysAgo.setHours(0, 0, 0, 0);

  const [
    totalActiveProducts,
    totalActiveVendors,
    rollSummaryAgg,
    stockByCategory,
    lowStockProducts,
    recentMovements,
    movementsByDayAgg,
  ] = await Promise.all([
    Product.countDocuments({ isActive: true }),
    Vendor.countDocuments({ isActive: true }),
    Roll.aggregate([
      { $match: { status: 'AVAILABLE' } },
      {
        $group: {
          _id: null,
          totalAvailableRolls: { $sum: 1 },
          totalAvailableMetres: { $sum: '$remainingLength' },
          totalInventoryValue: {
            $sum: { $multiply: ['$remainingLength', '$unitCostPerMetre'] },
          },
        },
      },
    ]),
    Product.aggregate([
      { $match: { isActive: true } },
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
                rollCount: { $sum: 1 },
                totalMetres: { $sum: '$remainingLength' },
                value: {
                  $sum: { $multiply: ['$remainingLength', '$unitCostPerMetre'] },
                },
              },
            },
          ],
          as: 'stats',
        },
      },
      {
        $group: {
          _id: '$category',
          productCount: { $sum: 1 },
          rollCount: {
            $sum: { $ifNull: [{ $arrayElemAt: ['$stats.rollCount', 0] }, 0] },
          },
          totalMetres: {
            $sum: {
              $ifNull: [{ $arrayElemAt: ['$stats.totalMetres', 0] }, 0],
            },
          },
          inventoryValue: {
            $sum: { $ifNull: [{ $arrayElemAt: ['$stats.value', 0] }, 0] },
          },
        },
      },
      {
        $project: {
          _id: 0,
          category: '$_id',
          productCount: 1,
          rollCount: 1,
          totalMetres: { $round: ['$totalMetres', 2] },
          inventoryValue: { $round: ['$inventoryValue', 2] },
        },
      },
      { $sort: { totalMetres: -1 } },
    ]),
    Product.aggregate([
      { $match: { isActive: true } },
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
                rollCount: { $sum: 1 },
                totalMetres: { $sum: '$remainingLength' },
              },
            },
          ],
          as: 'stats',
        },
      },
      {
        $addFields: {
          availableRollCount: {
            $ifNull: [{ $arrayElemAt: ['$stats.rollCount', 0] }, 0],
          },
          totalAvailableMetres: {
            $round: [
              { $ifNull: [{ $arrayElemAt: ['$stats.totalMetres', 0] }, 0] },
              2,
            ],
          },
        },
      },
      {
        $match: {
          $expr: { $lt: ['$totalAvailableMetres', '$minStockLevel'] },
        },
      },
      {
        $addFields: {
          deficitMetres: {
            $round: [
              { $subtract: ['$minStockLevel', '$totalAvailableMetres'] },
              2,
            ],
          },
        },
      },
      {
        $project: {
          _id: 1,
          name: 1,
          sku: 1,
          category: 1,
          minStockLevel: 1,
          availableRollCount: 1,
          totalAvailableMetres: 1,
          deficitMetres: 1,
        },
      },
      { $sort: { deficitMetres: -1 } },
    ]),
    Transaction.find()
      .populate('product', 'name sku category')
      .populate('roll', 'rollId')
      .populate('vendor', 'name')
      .sort({ createdAt: -1 })
      .limit(10)
      .lean(),
    Transaction.aggregate([
      { $match: { createdAt: { $gte: fourteenDaysAgo } } },
      {
        $group: {
          _id: {
            date: {
              $dateToString: { format: '%Y-%m-%d', date: '$createdAt' },
            },
            type: '$type',
          },
          totalMetres: { $sum: '$quantity' },
          count: { $sum: 1 },
        },
      },
      { $sort: { '_id.date': 1 } },
    ]),
  ]);

  const rollStats = rollSummaryAgg[0] || {
    totalAvailableRolls: 0,
    totalAvailableMetres: 0,
    totalInventoryValue: 0,
  };

  // Normalize 14-day series so days with zero movements still appear cleanly.
  const dayMap = new Map();
  for (let i = 0; i < 14; i += 1) {
    const d = new Date(fourteenDaysAgo);
    d.setDate(fourteenDaysAgo.getDate() + i);
    const key = d.toISOString().slice(0, 10);
    dayMap.set(key, {
      date: key,
      RECEIPT: 0,
      CUT: 0,
      ADJUSTMENT: 0,
      DAMAGE: 0,
    });
  }

  for (const row of movementsByDayAgg) {
    const entry = dayMap.get(row._id.date);
    if (entry && row._id.type in entry) {
      entry[row._id.type] = Number(row.totalMetres.toFixed(2));
    }
  }

  return sendSuccess(
    res,
    200,
    {
      kpis: {
        totalProducts: totalActiveProducts,
        totalVendors: totalActiveVendors,
        totalAvailableRolls: rollStats.totalAvailableRolls,
        totalAvailableMetres: Number(
          (rollStats.totalAvailableMetres || 0).toFixed(2)
        ),
        totalInventoryValue: Number(
          (rollStats.totalInventoryValue || 0).toFixed(2)
        ),
        lowStockCount: lowStockProducts.length,
      },
      lowStockProducts,
      recentMovements,
      charts: {
        stockByCategory,
        movementsOverTime: Array.from(dayMap.values()),
      },
    },
    'Dashboard summary fetched'
  );
});
