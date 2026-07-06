import mongoose from 'mongoose';

const reviewSchema = new mongoose.Schema({
  reviewerId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  revieweeId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: true
  },
  donationId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Donation'
  },
  deliveryId: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Delivery'
  },
  rating: {
    type: Number,
    required: [true, 'Rating is required'],
    min: [1, 'Rating must be at least 1'],
    max: [5, 'Rating cannot exceed 5']
  },
  comment: {
    type: String,
    maxlength: [500, 'Comment cannot exceed 500 characters']
  },
  reviewType: {
    type: String,
    enum: ['donor_to_ngo', 'donor_to_volunteer', 'ngo_to_donor', 'ngo_to_volunteer', 'volunteer_to_donor', 'volunteer_to_ngo'],
    required: true
  },
  isAnonymous: {
    type: Boolean,
    default: false
  },
  
  // Review categories for detailed feedback
  categories: {
    communication: { type: Number, min: 1, max: 5 },
    punctuality: { type: Number, min: 1, max: 5 },
    foodQuality: { type: Number, min: 1, max: 5 },
    professionalism: { type: Number, min: 1, max: 5 },
    reliability: { type: Number, min: 1, max: 5 }
  },
  
  // Helpful votes
  helpfulVotes: {
    type: Number,
    default: 0
  },
  votedBy: [{
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  }],
  
  // Admin moderation
  isModerated: {
    type: Boolean,
    default: false
  },
  moderatedBy: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User'
  },
  moderatedAt: Date,
  moderationReason: String
}, {
  timestamps: true
});

// Prevent duplicate reviews for same donation/delivery
reviewSchema.index({ reviewerId: 1, revieweeId: 1, donationId: 1 }, { unique: true });

// Calculate average rating for categories
reviewSchema.virtual('averageCategoryRating').get(function() {
  const categories = this.categories;
  const ratings = Object.values(categories).filter(rating => rating > 0);
  if (ratings.length === 0) return 0;
  return ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length;
});

export default mongoose.model('Review', reviewSchema);