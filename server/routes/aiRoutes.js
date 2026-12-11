import { Router } from 'express';
import { checkFoodSafety } from '../controllers/aiController.js';
import { authorize, protect, requireVerified } from '../middleware/auth.js';
import upload from '../middleware/upload.js';

const router = Router();

router.post(
  '/food-safety-check',
  protect,
  authorize('donor'),
  requireVerified,
  upload.single('image'),
  checkFoodSafety
);

export default router;
