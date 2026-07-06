import { validationResult } from 'express-validator';
import { Delivery, Donation, User } from '../models/index.js';

const volAttrs  = ['id','name','phone'];
const ngoAttrs  = ['id','name','organizationName','phone','locationAddress','locationCity'];
const donorAttrs = ['id','name','organizationName','phone','locationCity'];

const formatDelivery = (d) => {
  const obj = d.toJSON ? d.toJSON() : { ...d };
  obj._id = obj.id;
  if (obj.volunteer) { obj.volunteer._id = obj.volunteer.id; obj.volunteerId = obj.volunteer; }
  if (obj.ngo)       { obj.ngo._id = obj.ngo.id; obj.ngoId = obj.ngo; }
  if (obj.donation)  {
    obj.donation._id = obj.donation.id;
    obj.donation.quantity = { amount: obj.donation.quantityAmount, unit: obj.donation.quantityUnit };
    obj.donation.location = { address: obj.donation.locationAddress, city: obj.donation.locationCity };
    if (obj.donation.donor) {
      obj.donation.donor._id = obj.donation.donor.id;
      obj.donation.donorId = obj.donation.donor;
    }
    obj.donationId = obj.donation;
  }
  obj.pickupLocation = { address: obj.pickupAddress };
  obj.dropLocation   = { address: obj.dropAddress };
  return obj;
};

const donationInclude = {
  model: Donation, as: 'donation',
  include: [{ model: User, as: 'donor', attributes: donorAttrs }]
};

export const createDelivery = async (req, res) => {
  try {
    const { donationId, volunteerId, specialInstructions } = req.body;

    const donation = await Donation.findByPk(donationId);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    if (donation.assignedNGOId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (donation.status !== 'accepted') return res.status(400).json({ success: false, message: 'Donation must be accepted first' });

    const volunteer = await User.findByPk(volunteerId);
    if (!volunteer || volunteer.role !== 'volunteer' || !volunteer.isActive)
      return res.status(400).json({ success: false, message: 'Invalid volunteer selected' });

    const ngoUser = await User.findByPk(req.user.id);

    const delivery = await Delivery.create({
      donationId, volunteerId, ngoId: req.user.id,
      pickupAddress: donation.locationAddress,
      dropAddress: ngoUser?.locationAddress || ngoUser?.locationCity || 'NGO Location',
      specialInstructions,
      pickupVerificationCode: Math.random().toString(36).substr(2, 8).toUpperCase(),
      deliveryVerificationCode: Math.random().toString(36).substr(2, 8).toUpperCase()
    });

    await donation.update({ assignedVolunteerId: volunteerId });

    const full = await Delivery.findByPk(delivery.id, {
      include: [donationInclude, { model: User, as: 'volunteer', attributes: volAttrs }, { model: User, as: 'ngo', attributes: ngoAttrs }]
    });

    res.status(201).json({ success: true, message: 'Delivery created successfully', data: { delivery: formatDelivery(full) } });
  } catch (error) {
    console.error('Create delivery error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getDeliveries = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const userId = req.user.id;
    const userRole = req.user.role;

    let where = {};
    if (userRole === 'volunteer') where.volunteerId = userId;
    else if (userRole === 'ngo')  where.ngoId = userId;
    else if (userRole === 'donor') {
      const donations = await Donation.findAll({ where: { donorId: userId }, attributes: ['id'] });
      where.donationId = donations.map(d => d.id);
    }
    if (status && status !== 'all') where.deliveryStatus = status;

    const { count, rows } = await Delivery.findAndCountAll({
      where, order: [['createdAt','DESC']],
      limit: parseInt(limit), offset: (parseInt(page) - 1) * parseInt(limit),
      include: [donationInclude, { model: User, as: 'volunteer', attributes: volAttrs }, { model: User, as: 'ngo', attributes: ngoAttrs }]
    });

    res.json({ success: true, data: { deliveries: rows.map(formatDelivery), pagination: { current: parseInt(page), total: count } } });
  } catch (error) {
    console.error('Get deliveries error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateDeliveryStatus = async (req, res) => {
  try {
    const { status, notes } = req.body;
    const delivery = await Delivery.findByPk(req.params.id);
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found' });
    if (delivery.volunteerId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const validTransitions = { pending:['accepted'], accepted:['picked'], picked:['in_transit'], in_transit:['delivered','failed'] };
    if (!validTransitions[delivery.deliveryStatus]?.includes(status))
      return res.status(400).json({ success: false, message: 'Invalid status transition' });

    const updates = { deliveryStatus: status, notes };
    const now = new Date();
    if (status === 'accepted')   updates.acceptedAt = now;
    if (status === 'picked')     { updates.pickedAt = now; await Donation.update({ status: 'picked', pickedAt: now }, { where: { id: delivery.donationId } }); }
    if (status === 'in_transit') updates.inTransitAt = now;
    if (status === 'delivered')  { updates.deliveredAt = now; await Donation.update({ status: 'delivered', deliveredAt: now }, { where: { id: delivery.donationId } }); }
    if (status === 'failed')     { updates.failedAt = now; updates.failureReason = req.body.failureReason; }

    await delivery.update(updates);

    const full = await Delivery.findByPk(delivery.id, {
      include: [donationInclude, { model: User, as: 'volunteer', attributes: volAttrs }, { model: User, as: 'ngo', attributes: ngoAttrs }]
    });

    res.json({ success: true, message: `Delivery status updated to ${status}`, data: { delivery: formatDelivery(full) } });
  } catch (error) {
    console.error('Update delivery status error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getDelivery = async (req, res) => {
  try {
    const delivery = await Delivery.findByPk(req.params.id, {
      include: [donationInclude, { model: User, as: 'volunteer', attributes: volAttrs }, { model: User, as: 'ngo', attributes: ngoAttrs }]
    });
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found' });
    res.json({ success: true, data: { delivery: formatDelivery(delivery) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const acceptDelivery = async (req, res) => {
  try {
    const delivery = await Delivery.findByPk(req.params.id);
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found' });
    if (delivery.volunteerId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (delivery.deliveryStatus !== 'pending') return res.status(400).json({ success: false, message: 'Not available' });
    await delivery.update({ deliveryStatus: 'accepted', acceptedAt: new Date() });
    res.json({ success: true, message: 'Delivery accepted', data: { delivery: formatDelivery(delivery) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
