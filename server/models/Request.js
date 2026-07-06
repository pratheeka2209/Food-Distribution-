import mongoose from 'mongoose';

const requestSchema = new mongoose.Schema({
  ngoId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  title: {
    type: String,
    required: [true, 'Request title is required'],
    trim: true,
    maxlength: [100, 'Title cannot exceed 100 characters']
  },
  description: {
    type: String,
    required: [true, 'Description is required'],
    maxlength: [500, 'Description cannot exceed 500 characters']
  },
  foodType: {
    type: String,
    required: [true, 'Food type is required'],
    enum: ['Cooked Food', 'Raw Ingredients', 'Packaged Food', 'Fruits & Vegetables', 'Dairy Products', 'Beverages', 'Any']
  },
  quantityNeeded: {
    amount: {
      type: Number,
      required: [true, 'Quantity amount is required'],
      min: [1, 'Quantity must be at least 1']
    },
    unit: {
      type: String,
      required: [true, 'Quantity unit is required'],
      enum: ['kg', 'plates', 'packets', 'boxes', 'liters', 'people']
    }
  },
  urgencyLevel: {
    type: String,
    enum: ['low', 'medium', 'high', 'critical'],
    required: [true, 'Urgency level is required']
  },
  location: {
    address: {
      type: String,
      required: [true, 'Address is required']
    },
    city: {
      type: String,
      required: [true, 'City is required']
    },
    state: String,
    pincode: String,
    coordinates: {
      lat: Number,
      lng: Number
    }
  },
  requiredBy: {
    type: Date,
    required: [true, 'Required by date is required'],
    validate: {
      validator: function(value) {
        return value > new Date();
      },
      message: 'Required by date must be in the future'
    }
  },
  status: {
    type: String,
    enum: ['active', 'partially_fulfilled', 'fulfilled', 'expired', 'cancelled'],
    default: 'active'
  },
  beneficiaries: {
    type: Number,
    required: [true, 'Number of beneficiaries is required'],
    min: [1, 'Must serve at least 1 person']
  },
  
  // Matching donations
  matchedDonations: [{
    donationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Donation'
    },
    quantity: {
      amount: Number,
      unit: String
    },
    matchedAt: {
      type: Date,
      default: Date.now
    }
  }],
  
  // Contact information
  contactPerson: {
    name: String,
    phone: String,
    email: String
  },
  
  // Additional details
  specialRequirements: String,
  images: [String],
  
  // Fulfillment tracking
  fulfilledQuantity: {
    amount: { type: Number, default: 0 },
    unit: String
  },
  fulfilledAt: Date,
  cancelledAt: Date,
  cancellationReason: String
}, {
  timestamps: true
});

// Auto-expire requests
requestSchema.index({ requiredBy: 1 }, { expireAfterSeconds: 0 });

// Geospatial index for location-based queries
requestSchema.index({ 'location.coordinates': '2dsphere' });

// Calculate fulfillment percentage
requestSchema.virtual('fulfillmentPercentage').get(function() {
  if (this.quantityNeeded.amount === 0) return 0;
  return Math.round((this.fulfilledQuantity.amount / this.quantityNeeded.amount) * 100);
});

// Update status based on fulfillment
requestSchema.pre('save', function(next) {
  const fulfillmentPercentage = (this.fulfilledQuantity.amount / this.quantityNeeded.amount) * 100;
  
  if (fulfillmentPercentage >= 100) {
    this.status = 'fulfilled';
    this.fulfilledAt = new Date();
  } else if (fulfillmentPercentage > 0) {
    this.status = 'partially_fulfilled';
  }
  
  next();
});

export default mongoose.model('Request', requestSchema);