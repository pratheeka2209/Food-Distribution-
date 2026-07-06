import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { createServer } from 'http';
import { Server } from 'socket.io';
import multer from 'multer';
import path from 'path';
import fs from 'fs';

dotenv.config();

import { connectDB } from './config/db.js';
import './models/index.js';

import authRoutes from './routes/auth.js';
import donationRoutes from './routes/donations.js';
import deliveryRoutes from './routes/deliveries.js';
import adminRoutes from './routes/admin.js';

connectDB();

const app = express();
const server = createServer(app);

const io = new Server(server, {
  cors: { origin: process.env.CLIENT_URL || 'http://localhost:5173', methods: ['GET','POST'] }
});

app.use(cors({ origin: process.env.CLIENT_URL || 'http://localhost:5173', credentials: true }));
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));
app.use('/uploads', express.static('uploads'));

// Image upload endpoint
const storage = multer.diskStorage({
  destination: (req, file, cb) => {
    const dir = 'uploads/food';
    if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
    cb(null, dir);
  },
  filename: (req, file, cb) => {
    cb(null, `food-${Date.now()}${path.extname(file.originalname)}`);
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

app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ success: false, message: 'No file uploaded' });
  const url = `${req.protocol}://${req.get('host')}/uploads/food/${req.file.filename}`;
  res.json({ success: true, data: { url } });
});

app.use('/api/auth', authRoutes);
app.use('/api/donations', donationRoutes);
app.use('/api/deliveries', deliveryRoutes);
app.use('/api/admin', adminRoutes);

app.get('/api/health', (req, res) => res.json({ success: true, message: 'FoodShare API running!', db: 'PostgreSQL' }));

io.on('connection', (socket) => {
  console.log(`✅ User connected: ${socket.id}`);

  socket.on('join-role-room', (role) => { socket.join(role); console.log(`User joined ${role} room`); });
  socket.on('join-user-room', (userId) => { socket.join(userId); });

  socket.on('new-donation', (donation) => {
    socket.to('ngo').emit('donation-available', { message: 'New food donation available!', donation, timestamp: new Date() });
  });

  socket.on('donation-accepted', ({ donation, ngoId }) => {
    socket.to(donation.donorId).emit('donation-accepted', { message: 'Your donation has been accepted!', donation, timestamp: new Date() });
    socket.to('volunteer').emit('delivery-available', { message: 'New delivery available!', donation, timestamp: new Date() });
  });

  socket.on('delivery-status-update', ({ delivery, status }) => {
    socket.to(delivery.donorId).emit('delivery-update', { message: `Delivery: ${status}`, delivery, timestamp: new Date() });
    socket.to(delivery.ngoId).emit('delivery-update', { message: `Delivery: ${status}`, delivery, timestamp: new Date() });
  });

  socket.on('disconnect', () => console.log(`❌ User disconnected: ${socket.id}`));
});

app.use((err, req, res, next) => {
  console.error('Global error:', err);
  res.status(err.status || 500).json({ success: false, message: err.message || 'Internal server error' });
});

app.use('*', (req, res) => res.status(404).json({ success: false, message: `Route ${req.originalUrl} not found` }));

const PORT = process.env.PORT || 5000;
server.listen(PORT, () => {
  console.log(`\n🚀 FoodShare Server running on port ${PORT}\n🐘 Database: PostgreSQL @ ${process.env.DB_HOST}:${process.env.DB_PORT}`);
});

process.on('unhandledRejection', (err) => { console.error('Unhandled Rejection:', err); server.close(() => process.exit(1)); });
process.on('uncaughtException', (err) => { console.error('Uncaught Exception:', err); process.exit(1); });

export default app;
