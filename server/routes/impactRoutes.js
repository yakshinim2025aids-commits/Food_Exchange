import { Router } from 'express';
import { getDonorImpact, getImpactSummary } from '../controllers/impactController.js';
import { protect } from '../middleware/auth.js';

const router = Router();

router.get('/summary', getImpactSummary);
router.get('/donor/:id', protect, getDonorImpact);

export default router;
