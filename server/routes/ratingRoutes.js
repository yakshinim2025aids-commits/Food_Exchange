import { Router } from 'express';
import { body } from 'express-validator';
import { createRating, getMyRatings } from '../controllers/ratingController.js';
import { protect } from '../middleware/auth.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();
router.get('/mine', protect, getMyRatings);
router.post(
  '/',
  protect,
  [
    body('listingId').isMongoId().withMessage('Valid listingId is required'),
    body('toUser').isMongoId().withMessage('Valid toUser is required'),
    body('score').isInt({ min: 1, max: 5 }).withMessage('score must be between 1 and 5'),
    body('comment').optional().isLength({ max: 500 }).withMessage('Comment is too long'),
  ],
  validateRequest,
  createRating
);

export default router;
