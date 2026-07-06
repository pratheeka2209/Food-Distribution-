import dotenv from 'dotenv';
dotenv.config();

import { connectDB } from './config/db.js';
import './models/index.js';
import { User, Donation, Delivery } from './models/index.js';

const seed = async () => {
  try {
    await connectDB();
    await Delivery.destroy({ where: {} });
    await Donation.destroy({ where: {} });
    await User.destroy({ where: {} });

    // Admin
    await User.create({
      name: 'Admin User', email: 'admin@foodshare.com', password: 'admin123',
      role: 'admin', phone: '9999999999',
      locationCity: 'Delhi', locationState: 'Delhi', isVerified: true
    });

    // Donors
    const donor1 = await User.create({
      name: 'Spice Garden Restaurant', email: 'donor1@test.com', password: 'password123',
      role: 'donor', organizationName: 'Spice Garden Restaurant', phone: '9876543210',
      locationAddress: '12 MG Road', locationCity: 'Mumbai', locationState: 'Maharashtra', isVerified: true
    });

    const donor2 = await User.create({
      name: 'City Bakery', email: 'donor2@test.com', password: 'password123',
      role: 'donor', organizationName: 'City Bakery', phone: '9876543211',
      locationAddress: '45 Park Street', locationCity: 'Delhi', locationState: 'Delhi', isVerified: true
    });

    // NGOs
    const ngo1 = await User.create({
      name: 'Hope Foundation', email: 'ngo1@test.com', password: 'password123',
      role: 'ngo', organizationName: 'Hope Foundation', phone: '9123456780',
      locationAddress: '7 Charity Lane', locationCity: 'Mumbai', locationState: 'Maharashtra',
      ngoType: 'orphanage', stockLevel: 'critical', isVerified: true
    });

    const ngo2 = await User.create({
      name: 'City Shelter NGO', email: 'ngo2@test.com', password: 'password123',
      role: 'ngo', organizationName: 'City Shelter NGO', phone: '9123456781',
      locationAddress: '22 Relief Road', locationCity: 'Delhi', locationState: 'Delhi',
      ngoType: 'shelter', stockLevel: 'low', isVerified: true
    });

    // Volunteers
    const vol1 = await User.create({
      name: 'Arjun Kumar', email: 'volunteer1@test.com', password: 'password123',
      role: 'volunteer', phone: '9988776655',
      locationCity: 'Mumbai', locationState: 'Maharashtra'
    });

    const vol2 = await User.create({
      name: 'Priya Singh', email: 'volunteer2@test.com', password: 'password123',
      role: 'volunteer', phone: '9988776656',
      locationCity: 'Delhi', locationState: 'Delhi'
    });

    // Sample donations
    const now = new Date();
    const d1 = await Donation.create({
      donorId: donor1.id,
      foodName: 'Chicken Biryani', category: 'Cooked Food',
      description: 'Freshly cooked biryani, prepared today for a cancelled event.',
      quantityAmount: 50, quantityUnit: 'plates',
      locationAddress: '12 MG Road', locationCity: 'Mumbai', locationState: 'Maharashtra',
      expiryTime: new Date(now.getTime() + 4 * 60 * 60 * 1000),
      estimatedMeals: 50,
      safetyFreshlyCooked: true, safetyProperlyStored: true, safetyNoContamination: true,
      foodSafetyStatus: 'safe', foodSafetyScore: 95,
      status: 'available', priority: 'high',
      qrCode: `FOODSHARE-${Date.now()}-001`
    });

    const d2 = await Donation.create({
      donorId: donor2.id,
      foodName: 'Assorted Bread & Pastries', category: 'Bakery Items',
      description: 'Today\'s fresh baked goods — bread, croissants, muffins.',
      quantityAmount: 80, quantityUnit: 'pieces',
      locationAddress: '45 Park Street', locationCity: 'Delhi', locationState: 'Delhi',
      expiryTime: new Date(now.getTime() + 2 * 60 * 60 * 1000),
      estimatedMeals: 40,
      safetyFreshlyCooked: true, safetyProperlyStored: true, safetyNoContamination: true,
      foodSafetyStatus: 'safe', foodSafetyScore: 90,
      status: 'available', priority: 'urgent',
      qrCode: `FOODSHARE-${Date.now()}-002`
    });

    // One delivered donation for impact stats
    const d3 = await Donation.create({
      donorId: donor1.id,
      foodName: 'Mixed Vegetable Curry', category: 'Cooked Food',
      description: 'Healthy vegetable curry with rice.',
      quantityAmount: 30, quantityUnit: 'plates',
      locationAddress: '12 MG Road', locationCity: 'Mumbai', locationState: 'Maharashtra',
      expiryTime: new Date(now.getTime() - 2 * 60 * 60 * 1000),
      estimatedMeals: 30,
      safetyFreshlyCooked: true, safetyProperlyStored: true, safetyNoContamination: true,
      foodSafetyStatus: 'safe', foodSafetyScore: 88,
      status: 'delivered', priority: 'medium',
      assignedNGOId: ngo1.id, assignedVolunteerId: vol1.id,
      acceptedAt: new Date(now.getTime() - 5 * 60 * 60 * 1000),
      deliveredAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
      qrCode: `FOODSHARE-${Date.now()}-003`
    });

    // Delivery for d3
    await Delivery.create({
      donationId: d3.id, volunteerId: vol1.id, ngoId: ngo1.id,
      pickupAddress: '12 MG Road, Mumbai',
      dropAddress: '7 Charity Lane, Mumbai',
      deliveryStatus: 'delivered',
      acceptedAt: new Date(now.getTime() - 5 * 60 * 60 * 1000),
      pickedAt: new Date(now.getTime() - 3 * 60 * 60 * 1000),
      deliveredAt: new Date(now.getTime() - 1 * 60 * 60 * 1000),
      pickupVerificationCode: 'PICKUP01',
      deliveryVerificationCode: 'DELIV01'
    });

    console.log('\n✅ Seeding complete!\n');
    console.log('Test Accounts:');
    console.log('  Admin:      admin@foodshare.com   / admin123');
    console.log('  Donor 1:    donor1@test.com        / password123');
    console.log('  Donor 2:    donor2@test.com        / password123');
    console.log('  NGO 1:      ngo1@test.com          / password123  (Orphanage, Critical stock)');
    console.log('  NGO 2:      ngo2@test.com          / password123  (Shelter, Low stock)');
    console.log('  Volunteer 1: volunteer1@test.com   / password123');
    console.log('  Volunteer 2: volunteer2@test.com   / password123\n');
    process.exit(0);
  } catch (err) {
    console.error('❌ Seeding failed:', err);
    process.exit(1);
  }
};

seed();
