import { Enquiry } from '../models/Enquiry.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const createEnquiry = asyncHandler(async (req, res) => {
  const enquiry = await Enquiry.create(req.body);
  return sendSuccess(
    res,
    201,
    enquiry,
    'Thank you for contacting Motobond Industries. Our team will respond shortly.'
  );
});

export const listEnquiries = asyncHandler(async (req, res) => {
  const pageNum = Math.max(1, parseInt(req.query.page || '1', 10) || 1);
  const limitNum = Math.min(100, Math.max(1, parseInt(req.query.limit || '20', 10) || 20));
  const skip = (pageNum - 1) * limitNum;

  const [items, total] = await Promise.all([
    Enquiry.find().sort({ createdAt: -1 }).skip(skip).limit(limitNum).lean(),
    Enquiry.countDocuments(),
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
    'Enquiries fetched'
  );
});
