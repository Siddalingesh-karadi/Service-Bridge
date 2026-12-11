import mongoose from 'mongoose';

const serviceItemSchema = new mongoose.Schema(
  {
    categorySlug: { type: String, required: true, lowercase: true, trim: true, index: true },
    name: { type: String, required: true, trim: true, maxlength: 80 },
    price: { type: Number, required: true, min: 1, max: 1000000 },
    etaLabel: { type: String, trim: true, maxlength: 30, default: '45 mins' },
    imageData: { type: String, maxlength: 350000, default: '' },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export const ServiceItem = mongoose.model('ServiceItem', serviceItemSchema);
