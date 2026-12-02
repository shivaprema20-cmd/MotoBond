import mongoose from 'mongoose';

export const ROLL_STATUSES = ['AVAILABLE', 'CONSUMED', 'DAMAGED'];

const rollSchema = new mongoose.Schema(
  {
    rollId: {
      type: String,
      required: true,
      unique: true,
      uppercase: true,
      trim: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
      required: true,
    },
    originalLength: {
      type: Number,
      required: true,
      min: [0.01, 'Original length must be greater than 0'],
    },
    remainingLength: {
      type: Number,
      required: true,
      min: [0, 'Remaining length cannot be negative'],
    },
    unitCostPerMetre: {
      type: Number,
      required: true,
      min: [0, 'Unit cost cannot be negative'],
    },
    status: {
      type: String,
      enum: ROLL_STATUSES,
      default: 'AVAILABLE',
    },
    receivedAt: {
      type: Date,
      default: Date.now,
    },
    purchaseRef: {
      type: String,
      trim: true,
      maxlength: 80,
      default: '',
    },
  },
  { timestamps: true }
);

rollSchema.index({ product: 1, status: 1 });
rollSchema.index({ vendor: 1, receivedAt: -1 });

export const Roll = mongoose.model('Roll', rollSchema);
