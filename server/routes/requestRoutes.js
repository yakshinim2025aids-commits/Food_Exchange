import { Router } from 'express';
import { body } from 'express-validator';
import {
  acceptRequest,
  createRequest,
  getMyRequests,
  rejectRequest,
} from '../controllers/requestController.js';
import { authorize, protect, requireVerified } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.use(protect);
router.get('/mine', getMyRequests);
router.post(
  '/:listingId',
  authorize('receiver'),
  requireVerified,
  [body('message').optional().isLength({ max: 400 }).withMessage('Message too long')],
  validateRequest,
  createRequest
);
router.patch('/:id/accept', authorize('donor', 'admin'), acceptRequest);
router.patch('/:id/reject', authorize('donor', 'admin'), rejectRequest);

export default router;
