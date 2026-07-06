import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Donation = sequelize.define('Donation', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  donorId: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
  foodName: { type: DataTypes.STRING(100), allowNull: false },
  category: {
    type: DataTypes.ENUM('Cooked Food','Raw Ingredients','Packaged Food','Fruits & Vegetables','Dairy Products','Beverages','Bakery Items','Other'),
    allowNull: false
  },
  quantityAmount: { type: DataTypes.FLOAT, allowNull: false },
  quantityUnit: {
    type: DataTypes.ENUM('kg','g','plates','packets','boxes','liters','pieces'),
    allowNull: false
  },
  description: { type: DataTypes.TEXT },
  expiryTime: { type: DataTypes.DATE, allowNull: false },
  locationAddress: { type: DataTypes.STRING, allowNull: false },
  locationCity: { type: DataTypes.STRING, allowNull: false },
  locationState: { type: DataTypes.STRING },
  status: {
    type: DataTypes.ENUM('available','accepted','picked','delivered','cancelled','expired'),
    defaultValue: 'available'
  },
  assignedNGOId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  assignedVolunteerId: { type: DataTypes.UUID, references: { model: 'users', key: 'id' } },
  acceptedAt: { type: DataTypes.DATE },
  pickedAt: { type: DataTypes.DATE },
  deliveredAt: { type: DataTypes.DATE },
  cancelledAt: { type: DataTypes.DATE },
  cancellationReason: { type: DataTypes.STRING },
  safetyFreshlyCooked: { type: DataTypes.BOOLEAN, defaultValue: false },
  safetyProperlyStored: { type: DataTypes.BOOLEAN, defaultValue: false },
  safetyNoContamination: { type: DataTypes.BOOLEAN, defaultValue: false },
  // Food safety AI analysis
  foodSafetyStatus: { type: DataTypes.ENUM('safe','consume_soon','risky','unchecked'), defaultValue: 'unchecked' },
  foodSafetyScore: { type: DataTypes.INTEGER, defaultValue: 0 }, // 0-100
  foodSafetyNotes: { type: DataTypes.TEXT },
  foodImageUrl: { type: DataTypes.STRING },
  // Smart auction / urgency scoring
  urgencyScore: { type: DataTypes.INTEGER, defaultValue: 0 }, // computed score for NGO prioritization
  claimedByNGOType: { type: DataTypes.STRING }, // orphanage, shelter, disaster_zone, general
  priority: { type: DataTypes.ENUM('low','medium','high','urgent'), defaultValue: 'medium' },
  qrCode: { type: DataTypes.STRING },
  estimatedMeals: { type: DataTypes.INTEGER },
  actualMeals: { type: DataTypes.INTEGER }
}, {
  tableName: 'donations',
  timestamps: true,
  hooks: {
    beforeCreate: (donation) => setDonationPriority(donation),
    beforeUpdate: (donation) => setDonationPriority(donation),
  }
});

function setDonationPriority(donation) {
  if (donation.expiryTime) {
    const hours = (new Date(donation.expiryTime) - new Date()) / (1000 * 60 * 60);
    if (hours <= 1) donation.priority = 'urgent';
    else if (hours <= 3) donation.priority = 'high';
    else if (hours <= 12) donation.priority = 'medium';
    else donation.priority = 'low';
  }
  if (!donation.estimatedMeals && donation.quantityAmount) {
    if (donation.quantityUnit === 'plates') donation.estimatedMeals = donation.quantityAmount;
    else if (donation.quantityUnit === 'kg') donation.estimatedMeals = Math.floor(donation.quantityAmount * 4);
    else donation.estimatedMeals = Math.floor(donation.quantityAmount / 2);
  }
}

export default Donation;
