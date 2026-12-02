import {
  receiveStock,
  cutRoll,
  adjustRoll,
  damageRoll,
} from '../services/stockService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { asyncHandler } from '../utils/asyncHandler.js';

export const handleReceiveStock = asyncHandler(async (req, res) => {
  const result = await receiveStock(req.body);
  return sendSuccess(
    res,
    201,
    result,
    `Added ${result.rollsCreated} roll(s) totaling ${result.totalLengthAdded} m`
  );
});

export const handleCutStock = asyncHandler(async (req, res) => {
  const result = await cutRoll(req.body);
  return sendSuccess(
    res,
    200,
    result,
    `Cut ${req.body.cutLength} m from roll ${result.roll.rollId}. Remaining: ${result.roll.remainingLength} m`
  );
});

export const handleAdjustStock = asyncHandler(async (req, res) => {
  const result = await adjustRoll(req.body);
  return sendSuccess(
    res,
    200,
    result,
    `Adjusted roll ${result.roll.rollId} to ${result.roll.remainingLength} m`
  );
});

export const handleDamageStock = asyncHandler(async (req, res) => {
  const result = await damageRoll(req.body);
  return sendSuccess(
    res,
    200,
    result,
    `Marked roll ${result.roll.rollId} as DAMAGED`
  );
});
