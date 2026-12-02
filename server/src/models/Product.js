import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = [
  'Double-Sided Foam',
  'Masking',
  'PET',
  'VHB',
  'Protective Film',
  'Reflective',
  'Branding & Graphics',
  'Wire Harness & Cloth',
];

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Product name is required'],
      trim: true,
      maxlength: 160,
    },
    sku: {
      type: String,
      required: [true, 'SKU is required'],
      unique: true,
      index: true,
      uppercase: true,
      trim: true,
      maxlength: 60,
    },
    category: {
      type: String,
      required: [true, 'Category is required'],
      enum: PRODUCT_CATEGORIES,
      index: true,
    },
    widthMm: {
      type: Number,
      required: [true, 'Width (mm) is required'],
      min: [1, 'Width must be positive'],
    },
    thickness: {
      type: String,
      required: [true, 'Thickness is required'],
      trim: true,
      maxlength: 40,
    },
    brand: {
      type: String,
      required: [true, 'Brand/manufacturer is required'],
      trim: true,
      maxlength: 80,
    },
    standardRollLength: {
      type: Number,
      required: [true, 'Standard roll length (m) is required'],
      min: [0.1, 'Standard roll length must be positive'],
    },
    purchasePrice: {
      type: Number,
      required: [true, 'Purchase price per metre is required'],
      min: [0, 'Purchase price cannot be negative'],
    },
    sellingPrice: {
      type: Number,
      required: [true, 'Selling price per metre is required'],
      min: [0, 'Selling price cannot be negative'],
    },
    /** Minimum stock threshold measured in total available metres across AVAILABLE rolls. */
    minStockLevel: {
      type: Number,
      required: [true, 'Minimum stock level (metres) is required'],
      min: [0, 'Minimum stock level cannot be negative'],
      default: 100,
    },
    isActive: {
      type: Boolean,
      default: true,
      index: true,
    },
    rollSequence: {
      type: Number,
      default: 0,
      select: false,
    },
  },
  { timestamps: true }
);

productSchema.index({ name: 'text', sku: 'text', brand: 'text' });

export const Product = mongoose.model('Product', productSchema);
