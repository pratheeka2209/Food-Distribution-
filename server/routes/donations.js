import express from 'express';
import { body } from 'express-validator';
import {
  createDonation,
  getDonations,
  getDonation,
  getMyDonations,
  getMyAcceptedDonations,
  acceptDonation,
  claimDonation,
  analyzeDonationSafety,
  panicReassign,
  updateDonation,
  cancelDonation,
  getDonationStats
} from '../controllers/donationController.js';
import { protect, authorize } from '../middleware/auth.js';

const router = express.Router();

// Validation rules
const donationValidation = [
  body('foodName')
    .trim()
    .isLength({ min: 2, max: 100 })
    .withMessage('Food name must be between 2 and 100 characters'),
  body('category')
    .isIn(['Cooked Food', 'Raw Ingredients', 'Packaged Food', 'Fruits & Vegetables', 'Dairy Products', 'Beverages', 'Bakery Items', 'Other'])
    .withMessage('Invalid category'),
  body('quantity.amount')
    .isInt({ min: 1 })
    .withMessage('Quantity amount must be at least 1'),
  body('quantity.unit')
    .isIn(['kg', 'g', 'plates', 'packets', 'boxes', 'liters', 'pieces'])
    .withMessage('Invalid quantity unit'),
  body('expiryTime')
    .isISO8601()
    .withMessage('Invalid expiry time format'),
  body('location.address')
    .trim()
    .isLength({ min: 5, max: 200 })
    .withMessage('Address must be between 5 and 200 characters'),
  body('location.city')
    .trim()
    .isLength({ min: 2, max: 50 })
    .withMessage('City must be between 2 and 50 characters')
];

// Routes - specific routes MUST come before /:id
router.get('/my', protect, authorize('donor'), getMyDonations);
router.get('/my-accepted', protect, authorize('ngo'), getMyAcceptedDonations);
router.get('/stats', protect, getDonationStats);

router.route('/')
  .get(getDonations)
  .post(protect, authorize('donor'), donationValidation, createDonation);

router.route('/:id')
  .get(getDonation)
  .put(protect, authorize('donor'), updateDonation)
  .delete(protect, authorize('donor'), cancelDonation);

router.post('/:id/accept', protect, authorize('ngo'), acceptDonation);
router.post('/:id/claim', protect, authorize('ngo'), claimDonation);
router.post('/:id/analyze-safety', protect, authorize('donor'), analyzeDonationSafety);
router.post('/:id/panic-reassign', protect, authorize('ngo', 'admin'), panicReassign);

export default router;