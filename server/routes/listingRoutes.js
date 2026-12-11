import { Router } from 'express';
import { body } from 'express-validator';
import {
  createListing,
  deleteListing,
  getMyListings,
  getNearbyListings,
  getReceiverMatches,
  updateListing,
} from '../controllers/listingController.js';
import { authorize, protect, requireVerified } from '../middleware/auth.js';
import upload from '../middleware/upload.js';
import { validateRequest } from '../middleware/validate.js';

const router = Router();

router.get('/nearby', getNearbyListings);
router.get('/mine', protect, authorize('donor', 'admin'), getMyListings);
router.get('/:id/matches', protect, authorize('donor'), getReceiverMatches);

router.post(
  '/',
  protect,
  authorize('donor'),
  requireVerified,
  upload.fields([
    { name: 'photo', maxCount: 1 },
    { name: 'image', maxCount: 1 },
  ]),
  [
    body('foodName')
      .optional()
      .custom((value, { req }) => Boolean(value || req.body.title))
      .withMessage('foodName is required'),
    body('quantity')
      .optional()
      .custom((value, { req }) => Number(value ?? req.body.servings) >= 1)
      .withMessage('quantity must be at least 1 meal'),
    body('expiresAt')
      .optional()
      .custom((value, { req }) => Boolean(value || req.body.safeUntil))
      .withMessage('expiresAt is required'),
  ],
  validateRequest,
  createListing
);

router.patch('/:id', protect, authorize('donor', 'admin'), updateListing);
router.delete('/:id', protect, authorize('donor', 'admin'), deleteListing);

export default router;
