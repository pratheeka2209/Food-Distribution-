import User from './User.js';
import Donation from './Donation.js';
import Delivery from './Delivery.js';

// Donation associations
Donation.belongsTo(User, { as: 'donor',     foreignKey: 'donorId' });
Donation.belongsTo(User, { as: 'assignedNGO',       foreignKey: 'assignedNGOId' });
Donation.belongsTo(User, { as: 'assignedVolunteer', foreignKey: 'assignedVolunteerId' });

// Delivery associations
Delivery.belongsTo(Donation, { as: 'donation',  foreignKey: 'donationId' });
Delivery.belongsTo(User,     { as: 'volunteer', foreignKey: 'volunteerId' });
Delivery.belongsTo(User,     { as: 'ngo',       foreignKey: 'ngoId' });

export { User, Donation, Delivery };
