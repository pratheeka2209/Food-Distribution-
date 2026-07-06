import { User, Donation, Delivery } from '../models/index.js';
import { Op } from 'sequelize';

export const getAdminStats = async (req, res) => {
  try {
    const totalUsers     = await User.count({ where: { isActive: true } });
    const totalDonations = await Donation.count();
    const totalDeliveries = await Delivery.count();

    const usersByRole = await User.findAll({
      where: { isActive: true },
      attributes: ['role', [User.sequelize.fn('COUNT', User.sequelize.col('id')), 'count']],
      group: ['role'],
      raw: true
    });

    const donationBreakdown = await Donation.findAll({
      attributes: ['status', [Donation.sequelize.fn('COUNT', Donation.sequelize.col('id')), 'count']],
      group: ['status'],
      raw: true
    });

    const deliveryBreakdown = await Delivery.findAll({
      attributes: ['deliveryStatus', [Delivery.sequelize.fn('COUNT', Delivery.sequelize.col('id')), 'count']],
      group: ['deliveryStatus'],
      raw: true
    });

    res.json({
      success: true,
      data: {
        stats: {
          overview: { totalUsers, totalDonations, totalDeliveries },
          usersByRole: usersByRole.reduce((a, r) => { a[r.role] = parseInt(r.count); return a; }, {}),
          donationBreakdown: donationBreakdown.reduce((a, r) => { a[r.status] = parseInt(r.count); return a; }, {}),
          deliveryStats: deliveryBreakdown.reduce((a, r) => { a[r.deliveryStatus] = parseInt(r.count); return a; }, {}),
        }
      }
    });
  } catch (error) {
    console.error('Admin stats error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getUsers = async (req, res) => {
  try {
    const { role, search, page = 1, limit = 20 } = req.query;
    const where = {};
    if (role && role !== 'all') where.role = role;
    if (search) where[Op.or] = [
      { name: { [Op.iLike]: `%${search}%` } },
      { email: { [Op.iLike]: `%${search}%` } }
    ];

    const { count, rows } = await User.findAndCountAll({
      where, attributes: { exclude: ['password'] },
      order: [['createdAt','DESC']],
      limit: parseInt(limit), offset: (parseInt(page) - 1) * parseInt(limit)
    });

    const users = rows.map(u => {
      const obj = u.toJSON();
      obj._id = obj.id;
      obj.location = { city: obj.locationCity, state: obj.locationState };
      return obj;
    });

    res.json({ success: true, data: { users, pagination: { current: parseInt(page), total: count, pages: Math.ceil(count / limit) } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const toggleUserStatus = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.id === req.user.id) return res.status(400).json({ success: false, message: 'Cannot deactivate yourself' });
    await user.update({ isActive: !user.isActive });
    res.json({ success: true, message: `User ${user.isActive ? 'activated' : 'deactivated'}` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const verifyNGO = async (req, res) => {
  try {
    const user = await User.findByPk(req.params.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });
    if (user.role !== 'ngo') return res.status(400).json({ success: false, message: 'Only NGOs can be verified' });
    await user.update({ isVerified: !user.isVerified });
    res.json({ success: true, message: `NGO ${user.isVerified ? 'verified' : 'unverified'}` });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getAnalytics = async (req, res) => {
  try {
    const donations = await Donation.findAll({
      attributes: ['category', 'status', 'createdAt', 'locationCity', 'estimatedMeals'],
      raw: true
    });
    res.json({ success: true, data: { donations } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
