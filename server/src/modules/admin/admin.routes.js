import { Router } from 'express';
import { z } from 'zod';
import { protect, authorize } from '../../middleware/auth.js';
import { validate, validateObjectId } from '../../middleware/validate.js';
import {
  listProfessionals,
  getProfessional,
  decide,
  addProfessional,
  removeProfessional,
  reviewAadhaar,
  addProfessionalSchema,
  aadhaarReviewSchema,
  removeProfessionalSchema,
} from './admin.controller.js';

const decisionSchema = z
  .object({ decision: z.enum(['approve', 'reject', 'suspend']), reason: z.string().trim().max(300).optional() })
  .refine((d) => d.decision === 'approve' || !!d.reason, { message: 'A reason is required', path: ['reason'] });

const router = Router();
router.use(protect, authorize('admin'));
router.post('/professionals', validate(addProfessionalSchema), addProfessional);
router.get('/professionals', listProfessionals);
router.get('/professionals/:id', validateObjectId('id'), getProfessional);
router.patch('/professionals/:id/aadhaar', validateObjectId('id'), validate(aadhaarReviewSchema), reviewAadhaar);
router.patch('/professionals/:id/decision', validateObjectId('id'), validate(decisionSchema), decide);
router.delete('/professionals/:id', validateObjectId('id'), validate(removeProfessionalSchema), removeProfessional);
export default router;
