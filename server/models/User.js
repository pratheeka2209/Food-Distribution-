import { DataTypes } from 'sequelize';
import bcrypt from 'bcryptjs';
import sequelize from '../config/db.js';

const User = sequelize.define('User', {
  id:               { type: DataTypes.UUID, defaultValue: DataTypes.UUIDV4, primaryKey: true },
  name:             { type: DataTypes.STRING(50), allowNull: false },
  email:            { type: DataTypes.STRING, allowNull: false, unique: true, validate: { isEmail: true } },
  password:         { type: DataTypes.STRING, allowNull: false },
  role:             { type: DataTypes.ENUM('donor','ngo','volunteer','admin'), allowNull: false },
  organizationName: { type: DataTypes.STRING(100) },
  phone:            { type: DataTypes.STRING, allowNull: false },
  locationAddress:  { type: DataTypes.STRING },
  locationCity:     { type: DataTypes.STRING },
  locationState:    { type: DataTypes.STRING },
  locationPincode:  { type: DataTypes.STRING },
  ratingAverage:    { type: DataTypes.FLOAT, defaultValue: 0 },
  ratingCount:      { type: DataTypes.INTEGER, defaultValue: 0 },
  // NGO-specific fields for smart prioritization
  ngoType:          { type: DataTypes.ENUM('orphanage','shelter','disaster_zone','general'), defaultValue: 'general' },
  stockLevel:       { type: DataTypes.ENUM('critical','low','medium','high'), defaultValue: 'medium' },
  isVerified:       { type: DataTypes.BOOLEAN, defaultValue: false },
  isActive:         { type: DataTypes.BOOLEAN, defaultValue: true },
  bio:              { type: DataTypes.TEXT }
}, {
  tableName: 'users',
  timestamps: true,
  hooks: {
    beforeCreate: async (user) => {
      if (user.password) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    },
    beforeUpdate: async (user) => {
      if (user.changed('password')) {
        const salt = await bcrypt.genSalt(12);
        user.password = await bcrypt.hash(user.password, salt);
      }
    }
  }
});

User.prototype.comparePassword = async function(candidatePassword) {
  return bcrypt.compare(candidatePassword, this.password);
};

User.prototype.toSafeObject = function() {
  const obj = this.toJSON();
  delete obj.password;
  obj._id = obj.id;
  obj.location = { address: obj.locationAddress, city: obj.locationCity, state: obj.locationState, pincode: obj.locationPincode };
  obj.rating = { average: obj.ratingAverage, count: obj.ratingCount };
  return obj;
};

export default User;
