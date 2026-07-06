import { motion } from 'framer-motion';
import { FiClock, FiMapPin, FiUser, FiPackage } from 'react-icons/fi';
import { useState, useEffect } from 'react';

const DonationCard = ({ 
  donation, 
  onAccept, 
  onViewDetails, 
  showActions = true,
  userRole = 'ngo'
}) => {
  const [timeRemaining, setTimeRemaining] = useState('');
  const [priority, setPriority] = useState('medium');

  // Calculate time remaining and priority
  useEffect(() => {
    const calculateTimeRemaining = () => {
      const now = new Date();
      const expiry = new Date(donation.expiryTime);
      const diff = expiry - now;

      if (diff <= 0) {
        setTimeRemaining('Expired');
        setPriority('expired');
        return;
      }

      const hours = Math.floor(diff / (1000 * 60 * 60));
      const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));

      if (hours < 1) {
        setTimeRemaining(`${minutes}m left`);
        setPriority('urgent');
      } else if (hours < 3) {
        setTimeRemaining(`${hours}h ${minutes}m left`);
        setPriority('high');
      } else if (hours < 12) {
        setTimeRemaining(`${hours}h left`);
        setPriority('medium');
      } else {
        const days = Math.floor(hours / 24);
        if (days > 0) {
          setTimeRemaining(`${days}d ${hours % 24}h left`);
        } else {
          setTimeRemaining(`${hours}h left`);
        }
        setPriority('low');
      }
    };

    calculateTimeRemaining();
    const interval = setInterval(calculateTimeRemaining, 60000); // Update every minute

    return () => clearInterval(interval);
  }, [donation.expiryTime]);

  // Get priority styles
  const getPriorityStyles = () => {
    switch (priority) {
      case 'urgent':
        return {
          border: 'border-red-200',
          shadow: 'shadow-red-100',
          badge: 'badge-urgent',
          glow: 'shadow-red-200'
        };
      case 'high':
        return {
          border: 'border-orange-200',
          shadow: 'shadow-orange-100',
          badge: 'badge-high',
          glow: 'shadow-orange-200'
        };
      case 'medium':
        return {
          border: 'border-yellow-200',
          shadow: 'shadow-yellow-100',
          badge: 'badge-medium',
          glow: 'shadow-yellow-200'
        };
      case 'low':
        return {
          border: 'border-green-200',
          shadow: 'shadow-green-100',
          badge: 'badge-low',
          glow: 'shadow-green-200'
        };
      case 'expired':
        return {
          border: 'border-gray-200',
          shadow: 'shadow-gray-100',
          badge: 'badge-expired',
          glow: 'shadow-gray-200'
        };
      default:
        return {
          border: 'border-gray-200',
          shadow: 'shadow-gray-100',
          badge: 'badge-medium',
          glow: 'shadow-gray-200'
        };
    }
  };

  const styles = getPriorityStyles();

  // Get status badge
  const getStatusBadge = () => {
    switch (donation.status) {
      case 'available':
        return <span className="badge-available">Available</span>;
      case 'accepted':
        return <span className="badge-accepted">Accepted</span>;
      case 'picked':
        return <span className="badge-picked">Picked Up</span>;
      case 'delivered':
        return <span className="badge-delivered">Delivered</span>;
      case 'cancelled':
        return <span className="badge-cancelled">Cancelled</span>;
      case 'expired':
        return <span className="badge-expired">Expired</span>;
      default:
        return <span className="badge-available">Available</span>;
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      whileHover={{ 
        y: -8, 
        boxShadow: priority === 'urgent' ? '0 20px 40px rgba(239, 68, 68, 0.2)' : '0 20px 40px rgba(0, 0, 0, 0.1)' 
      }}
      transition={{ duration: 0.3 }}
      className={`
        bg-white rounded-3xl border ${styles.border} ${styles.shadow} 
        hover:${styles.glow} transition-all duration-500 overflow-hidden
        ${priority === 'urgent' ? 'animate-pulse' : ''}
      `}
    >
      {/* Image Section */}
      <div className="relative h-48 bg-gradient-to-br from-gray-100 to-gray-200">
        {donation.images && donation.images.length > 0 ? (
          <img
            src={donation.images[0].url}
            alt={donation.foodName}
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center">
            <FiPackage className="w-16 h-16 text-gray-400" />
          </div>
        )}
        
        {/* Category Badge */}
        <div className="absolute top-4 left-4">
          <span className="px-3 py-1 bg-white/90 backdrop-blur-sm rounded-full text-xs font-semibold text-gray-700">
            {donation.category}
          </span>
        </div>
        
        {/* Priority Badge */}
        <div className="absolute top-4 right-4">
          <span className={styles.badge}>
            {priority.charAt(0).toUpperCase() + priority.slice(1)}
          </span>
        </div>
        
        {/* Status Badge */}
        <div className="absolute bottom-4 left-4">
          {getStatusBadge()}
        </div>
      </div>

      {/* Content Section */}
      <div className="p-6">
        {/* Food Name */}
        <h3 className="text-xl font-bold text-gray-900 mb-2 line-clamp-1">
          {donation.foodName}
        </h3>

        {/* Quantity */}
        <div className="flex items-center gap-2 mb-3">
          <FiPackage className="w-4 h-4 text-gray-500" />
          <span className="text-gray-600 font-medium">
            {donation.quantity.amount} {donation.quantity.unit}
          </span>
          {donation.estimatedMeals && (
            <span className="text-sm text-gray-500">
              (~{donation.estimatedMeals} meals)
            </span>
          )}
        </div>

        {/* Location */}
        <div className="flex items-center gap-2 mb-3">
          <FiMapPin className="w-4 h-4 text-gray-500" />
          <span className="text-gray-600 text-sm line-clamp-1">
            {donation.location.address}, {donation.location.city}
          </span>
        </div>

        {/* Donor Info */}
        <div className="flex items-center gap-2 mb-4">
          <FiUser className="w-4 h-4 text-gray-500" />
          <span className="text-gray-600 text-sm">
            {donation.donorId?.organizationName || donation.donorId?.name}
          </span>
          {donation.donorId?.rating?.average > 0 && (
            <div className="flex items-center gap-1">
              <span className="text-yellow-500">★</span>
              <span className="text-xs text-gray-500">
                {donation.donorId.rating.average.toFixed(1)}
              </span>
            </div>
          )}
        </div>

        {/* Expiry Timer */}
        <div className="flex items-center gap-2 mb-6">
          <FiClock className={`w-4 h-4 ${priority === 'urgent' ? 'text-red-500' : 'text-gray-500'}`} />
          <span className={`text-sm font-medium ${
            priority === 'urgent' ? 'text-red-600' : 
            priority === 'high' ? 'text-orange-600' : 
            'text-gray-600'
          }`}>
            ⏳ {timeRemaining}
          </span>
        </div>

        {/* Description */}
        {donation.description && (
          <p className="text-gray-600 text-sm mb-4 line-clamp-2">
            {donation.description}
          </p>
        )}

        {/* Actions */}
        {showActions && donation.status === 'available' && priority !== 'expired' && (
          <div className="flex gap-3">
            {userRole === 'ngo' && (
              <motion.button
                whileHover={{ scale: 1.02 }}
                whileTap={{ scale: 0.98 }}
                onClick={() => onAccept?.(donation)}
                className="flex-1 btn-primary"
                disabled={priority === 'expired'}
              >
                Accept Donation
              </motion.button>
            )}
            
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
              onClick={() => onViewDetails?.(donation)}
              className="btn-secondary"
            >
              View Details
            </motion.button>
          </div>
        )}

        {/* Expired State */}
        {priority === 'expired' && (
          <div className="text-center py-2">
            <span className="text-red-500 font-medium">This donation has expired</span>
          </div>
        )}

        {/* Non-available Status */}
        {donation.status !== 'available' && (
          <div className="text-center py-2">
            <span className="text-gray-500 font-medium">
              {donation.status === 'accepted' && 'Accepted by NGO'}
              {donation.status === 'picked' && 'Picked up by volunteer'}
              {donation.status === 'delivered' && 'Successfully delivered'}
              {donation.status === 'cancelled' && 'Cancelled by donor'}
            </span>
          </div>
        )}
      </div>
    </motion.div>
  );
};

export default DonationCard;