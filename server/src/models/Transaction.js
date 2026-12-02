import mongoose from 'mongoose';

export const TRANSACTION_TYPES = ['RECEIPT', 'CUT', 'ADJUSTMENT', 'DAMAGE'];

const transactionSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: TRANSACTION_TYPES,
      required: true,
    },
    product: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Product',
      required: true,
    },
    roll: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Roll',
      required: true,
    },
    vendor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Vendor',
    },
    quantity: {
      type: Number,
      required: true,
      min: [0, 'Quantity cannot be negative'],
    },
    lengthBefore: {
      type: Number,
      required: true,
      min: 0,
    },
    lengthAfter: {
      type: Number,
      required: true,
      min: 0,
    },
    note: {
      type: String,
      trim: true,
      maxlength: 300,
      default: '',
    },
    createdAt: {
      type: Date,
      default: Date.now,
    },
  },
  { timestamps: false }
);

transactionSchema.index({ createdAt: -1 });
transactionSchema.index({ product: 1, createdAt: -1 });
transactionSchema.index({ type: 1, createdAt: -1 });

export const Transaction = mongoose.model('Transaction', transactionSchema);
