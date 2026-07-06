import express from 'express';
import { body } from 'express-validator';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import {
  createDelivery,
  getDeliveries,
  getDelivery,
  acceptDelivery,
  updateDeliveryStatus,
} from '../controllers/deliveryController.js';
import { protect, authorize } from '../middleware/auth.js';
import { Delivery } from '../models/index.js';

const router = express.Router();

// Multer for proof photos
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/proofs';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `proof-${Date.now()}${path.extname(file.originalname)}`);
  }
});
const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only images allowed'));
  }
});

const statusUpdateValidation = [
  body('status')
    .isIn(['accepted','picked','in_transit','delivered','failed'])
    .withMessage('Invalid delivery status')
];

router.route('/')
  .get(protect, getDeliveries)
  .post(protect, authorize('ngo'), createDelivery);

router.route('/:id')
  .get(protect, getDelivery);

router.post('/:id/accept', protect, authorize('volunteer'), acceptDelivery);
router.put('/:id/status', protect, authorize('volunteer'), statusUpdateValidation, updateDeliveryStatus);

// Upload proof photo (pickup or delivery)
router.post('/:id/proof', protect, authorize('volunteer'), upload.single('photo'), async (req, res) => {
  try {
    const { type } = req.body; // 'pickup' or 'delivery'
    if (!['pickup','delivery'].includes(type))
      return res.status(400).json({ success: false, message: 'type must be pickup or delivery' });
    if (!req.file)
      return res.status(400).json({ success: false, message: 'No photo uploaded' });

    const delivery = await Delivery.findByPk(req.params.id);
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found' });
    if (delivery.volunteerId !== req.user.id)
      return res.status(403).json({ success: false, message: 'Not authorized' });

    const url = `${req.protocol}://${req.get('host')}/uploads/proofs/${req.file.filename}`;
    const field = type === 'pickup' ? 'pickupPhotoUrl' : 'deliveryPhotoUrl';
    await delivery.update({ [field]: url });

    res.json({ success: true, data: { url, type } });
  } catch (err) {
    console.error('Proof upload error:', err);
    res.status(500).json({ success: false, message: 'Server error', error: err.message });
  }
});

export default router;
