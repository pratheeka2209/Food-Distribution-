import jwt from 'jsonwebtoken';
import { User } from '../models/index.js';

export const protect = async (req, res, next) => {
  try {
    let token;
    if (req.headers.authorization?.startsWith('Bearer')) {
      token = req.headers.authorization.split(' ')[1];
    }
    if (!token) return res.status(401).json({ success: false, message: 'Access denied. No token provided.' });

    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    const user = await User.findByPk(decoded.id, {
      attributes: { exclude: ['password'] }
    });

    if (!user) return res.status(401).json({ success: false, message: 'Token is not valid. User not found.' });
    if (!user.isActive) return res.status(401).json({ success: false, message: 'Account has been deactivated.' });

    // Normalize user object so controllers can use req.user.id
    req.user = { ...user.toJSON(), id: user.id };
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: 'Token is not valid.' });
  }
};

export const authorize = (...roles) => (req, res, next) => {
  if (!req.user) return res.status(401).json({ success: false, message: 'Not authenticated.' });
  if (!roles.includes(req.user.role)) return res.status(403).json({ success: false, message: `Access denied for role: ${req.user.role}` });
  next();
};
