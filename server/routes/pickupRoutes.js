import { Router } from 'express';
import { body } from 'express-validator';
import { authorize, protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';
import { cancelPickup, confirmPickup, getMyPickups } from '../controllers/pickupController.js';

const router = Router();

router.use(protect);
router.get('/my', getMyPickups);
router.post(
  '/:id/confirm',
  authorize('donor', 'admin'),
  [body('otp').optional().isString(), body('pickupPin').optional().isString(), body('verificationToken').optional().isString()],
  validateRequest,
  confirmPickup
);
router.patch('/:id/cancel', authorize('receiver'), cancelPickup);

export default router;
