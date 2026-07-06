import jwt from 'jsonwebtoken';
import { validationResult } from 'express-validator';
import { User } from '../models/index.js';

const generateToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

const userFields = ['id','name','email','role','organizationName','phone',
  'locationAddress','locationCity','locationState','locationPincode',
  'ratingAverage','ratingCount','isVerified','isActive','bio',
  'ngoType','stockLevel','createdAt','updatedAt'];

const formatUser = (user) => {
  const u = user.toJSON ? user.toJSON() : { ...user };
  u._id = u.id;
  u.location = { address: u.locationAddress, city: u.locationCity, state: u.locationState, pincode: u.locationPincode };
  u.rating = { average: u.ratingAverage, count: u.ratingCount };
  return u;
};

export const register = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });

    const { name, email, password, role, organizationName, phone, location, bio } = req.body;

    const existing = await User.findOne({ where: { email } });
    if (existing) return res.status(400).json({ success: false, message: 'User already exists with this email' });

    const user = await User.create({
      name, email, password, role, organizationName, phone, bio,
      locationAddress: location?.address,
      locationCity: location?.city,
      locationState: location?.state,
      locationPincode: location?.pincode,
      ngoType: role === 'ngo' ? (req.body.ngoType || 'general') : 'general',
      stockLevel: role === 'ngo' ? (req.body.stockLevel || 'medium') : 'medium',
    });

    const token = generateToken(user.id);
    res.status(201).json({ success: true, message: 'User registered successfully', data: { user: formatUser(user), token } });
  } catch (error) {
    console.error('Register error:', error);
    res.status(500).json({ success: false, message: 'Server error during registration', error: error.message });
  }
};

export const login = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });

    const { email, password } = req.body;
    const user = await User.findOne({ where: { email } });
    if (!user) return res.status(401).json({ success: false, message: 'Invalid email or password' });
    if (!user.isActive) return res.status(401).json({ success: false, message: 'Account has been deactivated.' });

    const valid = await user.comparePassword(password);
    if (!valid) return res.status(401).json({ success: false, message: 'Invalid email or password' });

    const token = generateToken(user.id);
    res.json({ success: true, message: 'Login successful', data: { user: formatUser(user), token } });
  } catch (error) {
    console.error('Login error:', error);
    res.status(500).json({ success: false, message: 'Server error during login', error: error.message });
  }
};

export const getProfile = async (req, res) => {
  try {
    const user = await User.findByPk(req.user.id, { attributes: userFields });
    res.json({ success: true, data: { user: formatUser(user) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateProfile = async (req, res) => {
  try {
    const { name, organizationName, phone, location, bio } = req.body;
    await User.update({
      name, organizationName, phone, bio,
      locationAddress: location?.address,
      locationCity: location?.city,
      locationState: location?.state,
    }, { where: { id: req.user.id } });
    const user = await User.findByPk(req.user.id, { attributes: userFields });
    res.json({ success: true, message: 'Profile updated', data: { user: formatUser(user) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const changePassword = async (req, res) => {
  try {
    const { currentPassword, newPassword } = req.body;
    const user = await User.findByPk(req.user.id);
    const valid = await user.comparePassword(currentPassword);
    if (!valid) return res.status(400).json({ success: false, message: 'Current password is incorrect' });
    user.password = newPassword;
    await user.save();
    res.json({ success: true, message: 'Password changed successfully' });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getVolunteers = async (req, res) => {
  try {
    const volunteers = await User.findAll({
      where: { role: 'volunteer', isActive: true },
      attributes: ['id','name','phone','locationCity']
    });
    const formatted = volunteers.map(v => ({
      _id: v.id, id: v.id, name: v.name, phone: v.phone,
      location: { city: v.locationCity }
    }));
    res.json({ success: true, data: { volunteers: formatted } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
