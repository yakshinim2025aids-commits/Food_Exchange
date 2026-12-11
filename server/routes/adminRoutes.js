import { Router } from 'express';
import {
  getAdminListings,
  getAdminPickups,
  getAdminRequests,
  getAdminStats,
  getUsers,
  reviewVerification,
  verifyUser,
} from '../controllers/adminController.js';
import { protect, requireAdmin } from '../middleware/auth.js';

const router = Router();
router.use(protect, requireAdmin);
router.get('/users', getUsers);
router.get('/listings', getAdminListings);
router.get('/food', getAdminListings);
router.get('/pickups', getAdminPickups);
router.get('/requests', getAdminRequests);
router.get('/stats', getAdminStats);
router.get('/dashboard/stats', getAdminStats);
router.get('/donors', (req, res, next) => {
  req.query.role = 'donor';
  next();
}, getUsers);
router.get('/donors/pending', (req, res, next) => {
  req.query.role = 'donor';
  req.query.verificationStatus = 'pending';
  next();
}, getUsers);
router.get('/receivers', (req, res, next) => {
  req.query.role = 'receiver';
  next();
}, getUsers);
router.get('/receivers/pending', (req, res, next) => {
  req.query.role = 'receiver';
  req.query.verificationStatus = 'pending';
  next();
}, getUsers);
router.patch('/users/:userId/verification', reviewVerification);
router.patch('/donors/:id/approve', (req, res, next) => {
  req.params.userId = req.params.id;
  req.body.action = 'approve';
  next();
}, reviewVerification);
router.patch('/donors/:id/reject', (req, res, next) => {
  req.params.userId = req.params.id;
  req.body.action = 'reject';
  next();
}, reviewVerification);
router.patch('/receivers/:id/approve', (req, res, next) => {
  req.params.userId = req.params.id;
  req.body.action = 'approve';
  next();
}, reviewVerification);
router.patch('/receivers/:id/reject', (req, res, next) => {
  req.params.userId = req.params.id;
  req.body.action = 'reject';
  next();
}, reviewVerification);
router.patch('/verify/:userId', verifyUser);
router.patch('/users/:id/verify', (req, res, next) => {
  req.params.userId = req.params.id;
  next();
}, verifyUser);

export default router;
