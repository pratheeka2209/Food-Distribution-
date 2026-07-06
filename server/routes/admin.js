import express from 'express';
import {
  getAdminStats,
  getUsers,
  toggleUserStatus,
  verifyNGO,
  getAnalytics
} from '../controllers/adminController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// All admin routes require admin role
router.use(protect, authorize('admin'));

// Routes
router.get('/stats', getAdminStats);
router.get('/users', getUsers);
router.get('/analytics', getAnalytics);
router.put('/users/:id/toggle', toggleUserStatus);
router.put('/users/:id/verify', verifyNGO);

export default router;