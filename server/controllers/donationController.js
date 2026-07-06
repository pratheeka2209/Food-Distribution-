import { validationResult } from 'express-validator';
import { Op } from 'sequelize';
import { Donation, User, Delivery } from '../models/index.js';

const donorAttrs = ['id','name','organizationName','phone','locationCity','ratingAverage'];
const ngoAttrs   = ['id','name','organizationName','phone','locationCity','ngoType','stockLevel'];
const volAttrs   = ['id','name','phone'];

const formatDonation = (d) => {
  const obj = d.toJSON ? d.toJSON() : { ...d };
  obj._id = obj.id;
  obj.quantity = { amount: obj.quantityAmount, unit: obj.quantityUnit };
  obj.location = { address: obj.locationAddress, city: obj.locationCity, state: obj.locationState };
  obj.safetyChecklist = { freshlyCooked: obj.safetyFreshlyCooked, properlyStored: obj.safetyProperlyStored, noContamination: obj.safetyNoContamination };
  if (obj.donor)             { obj.donor._id = obj.donor.id; obj.donor.rating = { average: obj.donor.ratingAverage }; obj.donorId = obj.donor; }
  if (obj.assignedNGO)       { obj.assignedNGO._id = obj.assignedNGO.id; }
  if (obj.assignedVolunteer) { obj.assignedVolunteer._id = obj.assignedVolunteer.id; }
  const hours = (new Date(obj.expiryTime) - new Date()) / (1000 * 60 * 60);
  obj.timeRemaining = Math.max(0, Math.floor(hours));
  obj.isExpiringSoon = hours <= 3;
  return obj;
};

// Compute urgency score for smart NGO prioritization
const computeUrgencyScore = (donation, ngo) => {
  let score = 0;
  // Expiry urgency (0-40 pts)
  const hours = (new Date(donation.expiryTime) - new Date()) / (1000 * 60 * 60);
  if (hours <= 1) score += 40;
  else if (hours <= 3) score += 30;
  else if (hours <= 6) score += 20;
  else if (hours <= 12) score += 10;
  // NGO type priority (0-35 pts)
  const typeScore = { disaster_zone: 35, orphanage: 30, shelter: 25, general: 10 };
  score += typeScore[ngo.ngoType] || 10;
  // Stock level (0-25 pts)
  const stockScore = { critical: 25, low: 18, medium: 10, high: 0 };
  score += stockScore[ngo.stockLevel] || 10;
  return score;
};

// Analyze food safety from checklist (simulated AI)
const analyzeFoodSafety = (safetyChecklist, description = '', hoursUntilExpiry) => {
  let score = 100;
  const notes = [];

  if (!safetyChecklist?.freshlyCooked) { score -= 30; notes.push('Not confirmed freshly cooked'); }
  if (!safetyChecklist?.properlyStored) { score -= 25; notes.push('Storage conditions unconfirmed'); }
  if (!safetyChecklist?.noContamination) { score -= 35; notes.push('Contamination risk not ruled out'); }

  // Check description for risk keywords
  const riskWords = ['old','leftover','yesterday','stale','smell','doubt'];
  const safeWords = ['fresh','today','just','cooked','prepared'];
  const desc = description.toLowerCase();
  riskWords.forEach(w => { if (desc.includes(w)) { score -= 10; notes.push(`Description mentions "${w}"`); } });
  safeWords.forEach(w => { if (desc.includes(w)) score += 5; });

  // Expiry factor
  if (hoursUntilExpiry <= 1) { score -= 20; notes.push('Expires very soon'); }
  else if (hoursUntilExpiry <= 3) { score -= 10; notes.push('Expires soon'); }

  score = Math.max(0, Math.min(100, score));

  let status;
  if (score >= 75) status = 'safe';
  else if (score >= 45) status = 'consume_soon';
  else status = 'risky';

  return { status, score, notes };
};

export const createDonation = async (req, res) => {
  try {
    const errors = validationResult(req);
    if (!errors.isEmpty()) return res.status(400).json({ success: false, message: 'Validation failed', errors: errors.array() });

    const { foodName, category, quantity, description, expiryTime, location, estimatedMeals, safetyChecklist } = req.body;

    const hours = (new Date(expiryTime) - new Date()) / (1000 * 60 * 60);
    const safety = analyzeFoodSafety(safetyChecklist, description, hours);

    const donation = await Donation.create({
      donorId: req.user.id,
      foodName, category, description, expiryTime, estimatedMeals,
      quantityAmount: quantity.amount,
      quantityUnit: quantity.unit,
      locationAddress: location.address,
      locationCity: location.city,
      locationState: location.state,
      safetyFreshlyCooked: safetyChecklist?.freshlyCooked || false,
      safetyProperlyStored: safetyChecklist?.properlyStored || false,
      safetyNoContamination: safetyChecklist?.noContamination || false,
      foodSafetyStatus: safety.status,
      foodSafetyScore: safety.score,
      foodSafetyNotes: safety.notes.join('; '),
      qrCode: `FOODSHARE-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`
    });

    const full = await Donation.findByPk(donation.id, {
      include: [{ model: User, as: 'donor', attributes: donorAttrs }]
    });

    res.status(201).json({ success: true, message: 'Donation created successfully', data: { donation: formatDonation(full) } });
  } catch (error) {
    console.error('Create donation error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Analyze food safety on demand (re-analyze)
export const analyzeDonationSafety = async (req, res) => {
  try {
    const donation = await Donation.findByPk(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    if (donation.donorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });

    const hours = (new Date(donation.expiryTime) - new Date()) / (1000 * 60 * 60);
    const safety = analyzeFoodSafety(
      { freshlyCooked: donation.safetyFreshlyCooked, properlyStored: donation.safetyProperlyStored, noContamination: donation.safetyNoContamination },
      donation.description || '',
      hours
    );

    await donation.update({ foodSafetyStatus: safety.status, foodSafetyScore: safety.score, foodSafetyNotes: safety.notes.join('; ') });

    res.json({ success: true, data: { safety } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Smart claim — NGO claims with urgency scoring
export const claimDonation = async (req, res) => {
  try {
    const donation = await Donation.findByPk(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    if (donation.status !== 'available') return res.status(400).json({ success: false, message: 'Donation not available' });
    if (new Date() > new Date(donation.expiryTime)) {
      await donation.update({ status: 'expired' });
      return res.status(400).json({ success: false, message: 'Donation has expired' });
    }

    const ngo = await User.findByPk(req.user.id);
    const urgencyScore = computeUrgencyScore(donation, ngo);

    await donation.update({
      status: 'accepted',
      assignedNGOId: req.user.id,
      acceptedAt: new Date(),
      urgencyScore,
      claimedByNGOType: ngo.ngoType
    });

    const full = await Donation.findByPk(donation.id, {
      include: [
        { model: User, as: 'donor',       attributes: donorAttrs },
        { model: User, as: 'assignedNGO', attributes: ngoAttrs },
      ]
    });

    res.json({
      success: true,
      message: `Donation claimed! Urgency score: ${urgencyScore}`,
      data: { donation: formatDonation(full), urgencyScore }
    });
  } catch (error) {
    console.error('Claim donation error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

// Panic mode — reassign delivery to nearest available volunteer
export const panicReassign = async (req, res) => {
  try {
    const delivery = await Delivery.findByPk(req.params.id, {
      include: [{ model: Donation, as: 'donation' }]
    });
    if (!delivery) return res.status(404).json({ success: false, message: 'Delivery not found' });
    if (delivery.ngoId !== req.user.id && req.user.role !== 'admin')
      return res.status(403).json({ success: false, message: 'Not authorized' });

    // Find all available volunteers (not currently on an active delivery)
    const busyVolunteerIds = await Delivery.findAll({
      where: { deliveryStatus: ['pending','accepted','picked','in_transit'] },
      attributes: ['volunteerId']
    }).then(rows => rows.map(r => r.volunteerId));

    const availableVolunteers = await User.findAll({
      where: {
        role: 'volunteer',
        isActive: true,
        id: { [Op.notIn]: busyVolunteerIds.length ? busyVolunteerIds : ['00000000-0000-0000-0000-000000000000'] }
      },
      attributes: volAttrs
    });

    if (availableVolunteers.length === 0)
      return res.status(400).json({ success: false, message: 'No available volunteers right now' });

    // Pick first available (in production: pick nearest by location)
    const newVolunteer = availableVolunteers[0];
    const oldVolunteerId = delivery.volunteerId;

    await delivery.update({ volunteerId: newVolunteer.id, deliveryStatus: 'pending', acceptedAt: null });
    await Donation.update({ assignedVolunteerId: newVolunteer.id }, { where: { id: delivery.donationId } });

    res.json({
      success: true,
      message: `🚨 Panic reassigned to ${newVolunteer.name}!`,
      data: { newVolunteer: { id: newVolunteer.id, name: newVolunteer.name, phone: newVolunteer.phone }, oldVolunteerId }
    });
  } catch (error) {
    console.error('Panic reassign error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getDonations = async (req, res) => {
  try {
    const { category, city, status, sortBy = 'urgency', page = 1, limit = 12, search } = req.query;

    const where = { status: status || 'available' };
    if (category && category !== 'all') where.category = category;
    if (city) where.locationCity = { [Op.iLike]: `%${city}%` };
    if (search) where[Op.or] = [
      { foodName: { [Op.iLike]: `%${search}%` } },
      { description: { [Op.iLike]: `%${search}%` } }
    ];

    const orderMap = {
      urgency:  [['urgencyScore','DESC'],['expiryTime','ASC']],
      priority: [['priority','DESC'],['expiryTime','ASC']],
      expiry:   [['expiryTime','ASC']],
      newest:   [['createdAt','DESC']],
    };
    const order = orderMap[sortBy] || [['expiryTime','ASC']];

    const { count, rows } = await Donation.findAndCountAll({
      where, order,
      limit: parseInt(limit),
      offset: (parseInt(page) - 1) * parseInt(limit),
      include: [
        { model: User, as: 'donor',             attributes: donorAttrs },
        { model: User, as: 'assignedNGO',       attributes: ngoAttrs },
        { model: User, as: 'assignedVolunteer', attributes: volAttrs },
      ]
    });

    res.json({
      success: true,
      data: {
        donations: rows.map(formatDonation),
        pagination: { current: parseInt(page), pages: Math.ceil(count / limit), total: count, hasNext: page < Math.ceil(count / limit) }
      }
    });
  } catch (error) {
    console.error('Get donations error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getDonation = async (req, res) => {
  try {
    const donation = await Donation.findByPk(req.params.id, {
      include: [
        { model: User, as: 'donor',             attributes: donorAttrs },
        { model: User, as: 'assignedNGO',       attributes: ngoAttrs },
        { model: User, as: 'assignedVolunteer', attributes: volAttrs },
      ]
    });
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    res.json({ success: true, data: { donation: formatDonation(donation) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getMyAcceptedDonations = async (req, res) => {
  try {
    const donations = await Donation.findAll({
      where: { assignedNGOId: req.user.id },
      order: [['createdAt','DESC']],
      include: [
        { model: User, as: 'donor',             attributes: donorAttrs },
        { model: User, as: 'assignedVolunteer', attributes: volAttrs },
      ]
    });
    res.json({ success: true, data: { donations: donations.map(formatDonation) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getMyDonations = async (req, res) => {
  try {
    const { status, page = 1, limit = 10 } = req.query;
    const where = { donorId: req.user.id };
    if (status && status !== 'all') where.status = status;

    const { count, rows } = await Donation.findAndCountAll({
      where, order: [['createdAt','DESC']],
      limit: parseInt(limit), offset: (parseInt(page) - 1) * parseInt(limit),
      include: [
        { model: User, as: 'assignedNGO',       attributes: ngoAttrs },
        { model: User, as: 'assignedVolunteer', attributes: volAttrs },
      ]
    });
    res.json({ success: true, data: { donations: rows.map(formatDonation), pagination: { current: parseInt(page), total: count } } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const acceptDonation = async (req, res) => {
  try {
    const donation = await Donation.findByPk(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    if (donation.status !== 'available') return res.status(400).json({ success: false, message: 'Donation not available' });
    if (new Date() > new Date(donation.expiryTime)) {
      await donation.update({ status: 'expired' });
      return res.status(400).json({ success: false, message: 'Donation has expired' });
    }
    const ngo = await User.findByPk(req.user.id);
    const urgencyScore = computeUrgencyScore(donation, ngo);
    await donation.update({ status: 'accepted', assignedNGOId: req.user.id, acceptedAt: new Date(), urgencyScore, claimedByNGOType: ngo.ngoType });
    const full = await Donation.findByPk(donation.id, {
      include: [{ model: User, as: 'donor', attributes: donorAttrs }, { model: User, as: 'assignedNGO', attributes: ngoAttrs }]
    });
    res.json({ success: true, message: 'Donation accepted successfully', data: { donation: formatDonation(full) } });
  } catch (error) {
    console.error('Accept donation error:', error);
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const updateDonation = async (req, res) => {
  try {
    const donation = await Donation.findByPk(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    if (donation.donorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (donation.status !== 'available') return res.status(400).json({ success: false, message: 'Cannot update accepted donation' });
    await donation.update(req.body);
    res.json({ success: true, message: 'Donation updated', data: { donation: formatDonation(donation) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const cancelDonation = async (req, res) => {
  try {
    const { reason } = req.body;
    const donation = await Donation.findByPk(req.params.id);
    if (!donation) return res.status(404).json({ success: false, message: 'Donation not found' });
    if (donation.donorId !== req.user.id) return res.status(403).json({ success: false, message: 'Not authorized' });
    if (donation.status === 'delivered') return res.status(400).json({ success: false, message: 'Cannot cancel delivered donation' });
    await donation.update({ status: 'cancelled', cancelledAt: new Date(), cancellationReason: reason });
    res.json({ success: true, message: 'Donation cancelled', data: { donation: formatDonation(donation) } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};

export const getDonationStats = async (req, res) => {
  try {
    const where = req.user.role === 'donor' ? { donorId: req.user.id } : req.user.role === 'ngo' ? { assignedNGOId: req.user.id } : {};
    const all = await Donation.findAll({ where, attributes: ['status','estimatedMeals','quantityAmount'] });
    const result = {
      totalDonations: all.length,
      availableDonations: all.filter(d => d.status === 'available').length,
      acceptedDonations: all.filter(d => d.status === 'accepted').length,
      deliveredDonations: all.filter(d => d.status === 'delivered').length,
      totalMeals: all.reduce((s, d) => s + (d.estimatedMeals || 0), 0),
    };
    res.json({ success: true, data: { stats: result } });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Server error', error: error.message });
  }
};
