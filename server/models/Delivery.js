import { DataTypes } from 'sequelize';
import sequelize from '../config/db.js';

const Delivery = sequelize.define('Delivery', {
  id: { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  donationId: { type: DataTypes.UUID, allowNull: false, references: { model: 'donations', key: 'id' } },
  volunteerId: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
  ngoId: { type: DataTypes.UUID, allowNull: false, references: { model: 'users', key: 'id' } },
  deliveryStatus: {
    type: DataTypes.ENUM('pending','accepted','picked','in_transit','delivered','failed'),
    defaultValue: 'pending'
  },
  pickupAddress: { type: DataTypes.STRING },
  dropAddress: { type: DataTypes.STRING },
  specialInstructions: { type: DataTypes.TEXT },
  notes: { type: DataTypes.TEXT },
  pickupVerificationCode: { type: DataTypes.STRING },
  deliveryVerificationCode: { type: DataTypes.STRING },
  acceptedAt: { type: DataTypes.DATE },
  pickedAt: { type: DataTypes.DATE },
  inTransitAt: { type: DataTypes.DATE },
  deliveredAt: { type: DataTypes.DATE },
  failedAt: { type: DataTypes.DATE },
  failureReason: { type: DataTypes.STRING },
  pickupPhotoUrl: { type: DataTypes.STRING },
  deliveryPhotoUrl: { type: DataTypes.STRING }
}, {
  tableName: 'deliveries',
  timestamps: true
});

export default Delivery;
