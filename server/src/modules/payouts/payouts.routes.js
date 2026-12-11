import { Router } from 'express';
import { z } from 'zod';
import { protect, authorize } from '../../middleware/auth.js';
import { validate, validateObjectId } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { Payout } from './payout.model.js';
import { Professional } from '../professionals/professional.model.js';
import { AuditLog } from '../admin/auditLog.model.js';

const router = Router();
router.use(protect);

router.get('/mine', authorize('professional'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 50));
  const skip = (page - 1) * limit;

  const pro = await Professional.findOne({ userId: req.user._id });
  if (!pro) return res.json({ success: true, data: { items: [], summary: {}, pagination: { page, limit, total: 0, hasMore: false } } });

  const [items, total, aggRows] = await Promise.all([
    Payout.find({ professionalId: pro._id })
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate({ path: 'bookingId', select: 'requestId', populate: { path: 'requestId', select: 'category' } }),
    Payout.countDocuments({ professionalId: pro._id }),
    Payout.aggregate([
      { $match: { professionalId: pro._id, status: { $ne: 'CANCELLED' } } },
      {
        $group: {
          _id: '$status',
          grossPaise: { $sum: '$grossPaise' },
          commissionPaise: { $sum: '$commissionPaise' },
          amountPaise: { $sum: '$amountPaise' },
        },
      },
    ]),
  ]);

  const byStatus = Object.fromEntries(aggRows.map((r) => [r._id, r]));
  const sumField = (field) => aggRows.reduce((acc, r) => acc + (r[field] || 0), 0);

  res.json({
    success: true,
    data: {
      items,
      summary: {
        grossPaise: sumField('grossPaise'),
        commissionPaise: sumField('commissionPaise'),
        netPaise: sumField('amountPaise'),
        pendingPaise: byStatus.PENDING?.amountPaise || 0,
        paidPaise: byStatus.PAID?.amountPaise || 0,
      },
      pagination: { page, limit, total, hasMore: skip + items.length < total },
    },
  });
}));

router.get('/', authorize('admin'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 100));
  const skip = (page - 1) * limit;
  const [items, total] = await Promise.all([
    Payout.find().sort({ createdAt: -1 }).skip(skip).limit(limit).populate({ path: 'professionalId', select: 'userId', populate: { path: 'userId', select: 'name' } }),
    Payout.countDocuments(),
  ]);
  res.json({ success: true, data: { items, pagination: { page, limit, total, hasMore: skip + items.length < total } } });
}));

// Settlement is recorded manually in this prototype (no live payout provider is connected)
router.patch('/:id/mark-paid', authorize('admin'), validateObjectId('id'), validate(z.object({ reference: z.string().trim().min(3).max(80) })), asyncHandler(async (req, res) => {
  const p = await Payout.findOneAndUpdate(
    { _id: req.params.id, status: 'PENDING' },
    { status: 'PAID', reference: req.body.reference, paidAt: new Date() },
    { new: true }
  );
  if (!p) throw new ApiError(409, 'Only pending payouts can be marked as paid');
  await AuditLog.create({ adminId: req.user._id, action: 'payout_paid', targetType: 'Payout', targetId: p._id, reason: req.body.reference });
  res.json({ success: true, data: { payout: p } });
}));

export default router;
