import { Router } from 'express';
import { z } from 'zod';
import { withTransaction, sessionOpt } from '../../config/db.js';
import { Review } from '../reviews/review.model.js';
import { Complaint } from '../complaints/complaint.model.js';
import { notify } from '../notifications/notify.js';
import { protect, authorize } from '../../middleware/auth.js';
import { validate, validateObjectId } from '../../middleware/validate.js';
import { asyncHandler } from '../../utils/asyncHandler.js';
import { ApiError } from '../../utils/ApiError.js';
import { Booking } from './booking.model.js';
import { Quotation } from '../quotations/quotation.model.js';
import { ServiceRequest } from '../serviceRequests/serviceRequest.model.js';
import { Professional } from '../professionals/professional.model.js';

const router = Router();
router.use(protect);

router.post('/', authorize('customer'), validate(z.object({ quotationId: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid quotation ID') })), asyncHandler(async (req, res) => {
  const q = await Quotation.findById(req.body.quotationId);
  const reqDoc = q && (await ServiceRequest.findOne({ _id: q.requestId, customerId: req.user._id }));
  if (!q || !reqDoc) throw new ApiError(404, 'Quotation not found');
  if (q.status !== 'submitted') throw new ApiError(409, 'This quotation is no longer available');
  const pro = await Professional.findById(q.professionalId);
  if (!pro || pro.status !== 'approved') throw new ApiError(409, 'This professional is not available');

  const booking = await withTransaction(async (session) => {
    const opts = sessionOpt(session);
    const claimed = await ServiceRequest.findOneAndUpdate(
      { _id: reqDoc._id, status: 'open' },
      { status: 'booked' },
      opts
    );
    if (!claimed) throw new ApiError(409, 'This request already has a booking');

    let created;
    try {
      [created] = await Booking.create([{
        requestId: reqDoc._id,
        quotationId: q._id,
        customerId: req.user._id,
        professionalId: pro._id,
        amountPaise: q.price * 100,
        slotKey: `${reqDoc.preferredDate}T${reqDoc.preferredTime}`,
        history: [{ status: 'CONFIRMED', by: req.user._id }],
      }], opts);
    } catch (err) {
      if (!session) await ServiceRequest.updateOne({ _id: reqDoc._id }, { status: 'open' });
      if (err.code === 11000) throw new ApiError(409, 'This professional already has a booking at that time. Choose another quotation.');
      throw err;
    }

    await Quotation.updateOne({ _id: q._id }, { status: 'accepted' }, opts);
    await Quotation.updateMany({ requestId: reqDoc._id, _id: { $ne: q._id }, status: 'submitted' }, { status: 'rejected' }, opts);
    return created;
  });

  await notify(pro.userId, { type: 'booking', title: 'New booking confirmed', body: `You have a new booking for ₹${booking.amountPaise / 100}.`, link: '/bookings' });
  res.status(201).json({ success: true, data: { booking } });
}));

router.get('/mine', authorize('customer', 'professional'), asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 50));
  const skip = (page - 1) * limit;

  let filter = { customerId: req.user._id };
  if (req.user.role === 'professional') {
    const pro = await Professional.findOne({ userId: req.user._id });
    if (!pro) return res.json({ success: true, data: { items: [], pagination: { page, limit, total: 0, hasMore: false } } });
    filter = { professionalId: pro._id };
  }

  const [items, total] = await Promise.all([
    Booking.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit)
      .populate('requestId', 'category description address preferredDate preferredTime urgency instructions photoData')
      .populate('customerId', 'name')
      .populate({ path: 'professionalId', select: 'experienceYears userId', populate: { path: 'userId', select: 'name' } }),
    Booking.countDocuments(filter),
  ]);

  const ids = items.map((i) => i._id);
  const [revs, comps] = await Promise.all([
    Review.find({ bookingId: { $in: ids } }).select('bookingId'),
    Complaint.find({ bookingId: { $in: ids }, raisedBy: req.user._id }).sort({ createdAt: 1 }).select('bookingId status'),
  ]);
  const reviewed = new Set(revs.map((r) => String(r.bookingId)));
  const complaintBy = Object.fromEntries(comps.map((c) => [String(c.bookingId), c.status]));

  const mapped = items.map((i) => {
    const obj = i.toObject();
    if (req.user.role === 'professional' && obj.status === 'CANCELLED' && obj.requestId) {
      delete obj.requestId.address;
      delete obj.requestId.photoData;
    }
    return {
      ...obj,
      reviewed: reviewed.has(String(i._id)),
      complaintStatus: complaintBy[String(i._id)] || null,
    };
  });

  res.json({
    success: true,
    data: {
      items: mapped,
      pagination: { page, limit, total, hasMore: skip + mapped.length < total },
    },
  });
}));

// A customer may view the assigned professional's photo only for their own active booking.
router.get('/:id/professional-photo', authorize('customer'), validateObjectId('id'), asyncHandler(async (req, res) => {
  const booking = await Booking.findOne({
    _id: req.params.id,
    customerId: req.user._id,
    status: { $in: ['CONFIRMED', 'IN_PROGRESS', 'COMPLETION_PENDING'] },
  }).select('professionalId');
  if (!booking) throw new ApiError(404, 'Active booking not found');
  const professional = await Professional.findById(booking.professionalId).select('+livePhotoData');
  if (!professional?.livePhotoData) throw new ApiError(404, 'This professional has not added a camera photo yet');
  res.set('Cache-Control', 'private, no-store');
  res.json({ success: true, data: { photoData: professional.livePhotoData } });
}));

router.post('/:id/cancel', authorize('customer', 'professional'), validateObjectId('id'), validate(z.object({ reason: z.string().trim().max(300).optional() })), asyncHandler(async (req, res) => {
  const b = await Booking.findById(req.params.id);
  if (!b) throw new ApiError(404, 'Booking not found');
  let allowed = String(b.customerId) === String(req.user._id);
  if (!allowed && req.user.role === 'professional') {
    const pro = await Professional.findOne({ userId: req.user._id });
    allowed = !!pro && String(pro._id) === String(b.professionalId);
  }
  if (!allowed) throw new ApiError(404, 'Booking not found'); // do not reveal other users' bookings

  const updated = await withTransaction(async (session) => {
    const opts = { ...sessionOpt(session), new: true };
    const cancelled = await Booking.findOneAndUpdate(
      { _id: b._id, status: 'CONFIRMED' },
      { status: 'CANCELLED', isActive: false, cancelReason: req.body.reason, $push: { history: { status: 'CANCELLED', by: req.user._id } } },
      opts
    );
    if (!cancelled) throw new ApiError(409, 'Only confirmed bookings can be cancelled');

    // Reopen the service request so the customer can accept another quote or cancel the request.
    await ServiceRequest.updateOne({ _id: cancelled.requestId, status: 'booked' }, { status: 'open' }, sessionOpt(session));
    await Quotation.updateOne({ _id: cancelled.quotationId }, { status: 'rejected' }, sessionOpt(session));
    await Quotation.updateMany(
      { requestId: cancelled.requestId, _id: { $ne: cancelled.quotationId }, status: 'rejected' },
      { status: 'submitted' },
      sessionOpt(session)
    );
    return cancelled;
  });

  const otherUser = String(req.user._id) === String(updated.customerId) ? (await Professional.findById(updated.professionalId))?.userId : updated.customerId;
  if (otherUser) await notify(otherUser, { type: 'booking', title: 'Booking cancelled', body: 'A confirmed booking was cancelled.', link: '/bookings' });
  res.json({ success: true, data: { booking: updated } });
}));

router.post('/:id/ready', authorize('professional'), validateObjectId('id'), asyncHandler(async (req, res) => {
  const pro = await Professional.findOne({ userId: req.user._id });
  const booking = pro && (await Booking.findOneAndUpdate(
    { _id: req.params.id, professionalId: pro._id, status: 'IN_PROGRESS' },
    { status: 'COMPLETION_PENDING', $push: { history: { status: 'COMPLETION_PENDING', by: req.user._id } } },
    { new: true }
  ));
  if (!booking) throw new ApiError(409, 'Only a booking in progress can be marked ready for completion');
  await notify(booking.customerId, { type: 'booking', title: 'Work finished', body: 'Confirm the work and get the completion OTP.', link: '/bookings' });
  res.json({ success: true, data: { booking } });
}));

const extraPartSchema = z.object({
  title: z.string().trim().min(2, 'Enter item or part name').max(120),
  price: z.coerce.number().int('Whole rupees only').min(1).max(100000),
});

router.post('/:id/extra-parts', authorize('professional'), validateObjectId('id'), validate(extraPartSchema), asyncHandler(async (req, res) => {
  const pro = await Professional.findOne({ userId: req.user._id });
  if (!pro) throw new ApiError(404, 'Professional profile not found');
  const booking = await Booking.findOneAndUpdate(
    {
      _id: req.params.id,
      professionalId: pro._id,
      status: { $in: ['IN_PROGRESS', 'COMPLETION_PENDING'] },
      paymentStatus: 'UNPAID',
      'extraParts.24': { $exists: false },
    },
    { $push: { extraParts: { title: req.body.title, amountPaise: req.body.price * 100, status: 'PENDING' } } },
    { new: true }
  );
  if (!booking) throw new ApiError(409, 'Extra parts can only be added while the job is in progress, unpaid, and under the 25-item limit');
  await notify(booking.customerId, {
    type: 'booking',
    title: 'Extra part charge requested',
    body: `${req.body.title} (₹${req.body.price}) awaits your approval.`,
    link: '/bookings',
  });
  res.status(201).json({ success: true, data: { booking } });
}));

router.post('/:id/extra-parts/:partId/decision', authorize('customer'), validateObjectId('id', 'partId'), validate(z.object({ decision: z.enum(['approve', 'reject']) })), asyncHandler(async (req, res) => {
  const nextStatus = req.body.decision === 'approve' ? 'APPROVED' : 'REJECTED';
  const existing = await Booking.findOne({
    _id: req.params.id,
    customerId: req.user._id,
    status: { $in: ['IN_PROGRESS', 'COMPLETION_PENDING'] },
    paymentStatus: 'UNPAID',
    'extraParts._id': req.params.partId,
  });
  if (!existing) throw new ApiError(404, 'Extra part request not found');
  const part = existing.extraParts.id(req.params.partId);
  if (!part || part.status !== 'PENDING') throw new ApiError(409, 'This extra part has already been decided');

  const update = {
    $set: {
      'extraParts.$.status': nextStatus,
      'extraParts.$.decidedAt': new Date(),
    },
  };
  if (nextStatus === 'APPROVED') {
    update.$inc = { amountPaise: part.amountPaise };
  }

  const booking = await Booking.findOneAndUpdate(
    {
      _id: req.params.id,
      customerId: req.user._id,
      'extraParts._id': req.params.partId,
      'extraParts.status': 'PENDING',
    },
    update,
    { new: true }
  );
  if (!booking) throw new ApiError(409, 'This extra part has already been decided');

  const pro = await Professional.findById(booking.professionalId).select('userId');
  if (pro?.userId) {
    await notify(pro.userId, {
      type: 'booking',
      title: `Extra part ${nextStatus.toLowerCase()}`,
      body: `${part.title} (₹${part.amountPaise / 100}) was ${nextStatus.toLowerCase()} by the customer.`,
      link: '/bookings',
    });
  }
  res.json({ success: true, data: { booking } });
}));

export default router;
