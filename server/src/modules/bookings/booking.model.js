import mongoose from 'mongoose';

const schema = new mongoose.Schema(
  {
    requestId: { type: mongoose.Schema.Types.ObjectId, ref: 'ServiceRequest', required: true },
    quotationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Quotation', required: true, unique: true },
    customerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    professionalId: { type: mongoose.Schema.Types.ObjectId, ref: 'Professional', required: true, index: true },
    amountPaise: { type: Number, required: true, min: 100 }, // integer paise
    slotKey: { type: String, required: true }, // "YYYY-MM-DDTHH:MM"
    status: { type: String, enum: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETION_PENDING', 'COMPLETED', 'CANCELLED'], default: 'CONFIRMED', index: true },
    paymentStatus: { type: String, enum: ['UNPAID', 'PAID', 'REFUNDED'], default: 'UNPAID' },
    isActive: { type: Boolean, default: true }, // true while the booking occupies the professional's time slot
    cancelReason: { type: String, maxlength: 300 },
    reminder24hSentAt: { type: Date, default: null },
    reminder2hSentAt: { type: Date, default: null },
    extraParts: {
      type: [
        {
          title: { type: String, required: true, trim: true, maxlength: 120 },
          amountPaise: { type: Number, required: true, min: 100 },
          status: { type: String, enum: ['PENDING', 'APPROVED', 'REJECTED'], default: 'PENDING' },
          addedAt: { type: Date, default: Date.now },
          decidedAt: { type: Date, default: null },
        },
      ],
      validate: [(v) => !v || v.length <= 25, 'Maximum 25 extra parts per booking'],
    },
    history: [{ _id: false, status: String, by: { type: mongoose.Schema.Types.ObjectId, ref: 'User' }, at: { type: Date, default: Date.now } }],
  },
  { timestamps: true }
);

// Database-level guard: a professional cannot hold two active bookings in the same slot
schema.index({ professionalId: 1, slotKey: 1, isActive: 1 }, { unique: true, partialFilterExpression: { isActive: true } });
schema.index({ customerId: 1, createdAt: -1 });
schema.index({ professionalId: 1, createdAt: -1 });
schema.index({ status: 1, reminder24hSentAt: 1, reminder2hSentAt: 1 });

export const Booking = mongoose.model('Booking', schema);
