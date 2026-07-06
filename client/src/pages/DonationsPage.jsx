import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { FiSearch, FiFilter, FiMapPin, FiGrid, FiList } from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import { donationsAPI } from '../services/api';
import Navbar from '../components/Navbar';
import DonationCard from '../components/DonationCard';
import toast from 'react-hot-toast';

const DonationsPage = () => {
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filters, setFilters] = useState({
    search: '',
    category: 'all',
    city: '',
    sortBy: 'priority'
  });
  const [viewMode, setViewMode] = useState('grid');
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);

  const { user } = useAuth();
  const { emitDonationAccepted } = useSocket();

  // Load donations
  const loadDonations = async (resetPage = false) => {
    try {
      setLoading(true);
      const currentPage = resetPage ? 1 : page;
      
      const response = await donationsAPI.getDonations({
        ...filters,
        page: currentPage,
        limit: 12
      });

      const newDonations = response.data.data.donations;
      
      if (resetPage) {
        setDonations(newDonations);
        setPage(1);
      } else {
        setDonations(prev => [...prev, ...newDonations]);
      }
      
      setHasMore(response.data.data.pagination.hasNext);
    } catch (error) {
      console.error('Load donations error:', error);
      toast.error('Failed to load donations');
    } finally {
      setLoading(false);
    }
  };

  // Load donations on component mount and filter changes
  useEffect(() => {
    loadDonations(true);
  }, [filters]);

  // Handle filter changes
  const handleFilterChange = (key, value) => {
    setFilters(prev => ({ ...prev, [key]: value }));
  };

  // Handle donation acceptance
  const handleAcceptDonation = async (donation) => {
    if (user.role !== 'ngo') {
      toast.error('Only NGOs can accept donations');
      return;
    }

    try {
      await donationsAPI.acceptDonation(donation._id);
      
      // Update local state
      setDonations(prev => 
        prev.map(d => 
          d._id === donation._id 
            ? { ...d, status: 'accepted', assignedNGO: user }
            : d
        )
      );

      // Emit socket event
      emitDonationAccepted(donation, user._id);
      
      toast.success('Donation accepted successfully!');
    } catch (error) {
      console.error('Accept donation error:', error);
      toast.error(error.response?.data?.message || 'Failed to accept donation');
    }
  };

  // Handle view details
  const handleViewDetails = (donation) => {
    // TODO: Open donation details modal or navigate to details page
    console.log('View details:', donation);
    toast.success('Donation details coming soon!');
  };

  // Load more donations
  const loadMore = () => {
    if (!loading && hasMore) {
      setPage(prev => prev + 1);
      loadDonations();
    }
  };

  const categories = [
    'all',
    'Cooked Food',
    'Raw Ingredients',
    'Packaged Food',
    'Fruits & Vegetables',
    'Dairy Products',
    'Beverages',
    'Bakery Items',
    'Other'
  ];

  const sortOptions = [
    { value: 'priority', label: 'Priority (Expiry)' },
    { value: 'newest', label: 'Newest First' },
    { value: 'quantity', label: 'Quantity' },
    { value: 'expiry', label: 'Expiry Time' }
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Header */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="mb-8"
        >
          <h1 className="text-4xl font-black text-gray-900 mb-2">
            Available <span className="text-gradient">Donations</span>
          </h1>
          <p className="text-xl text-gray-600">
            Discover surplus food ready for redistribution in your area
          </p>
        </motion.div>

        {/* Filters */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.1 }}
          className="card p-6 mb-8"
        >
          <div className="flex flex-col lg:flex-row gap-4 items-center">
            {/* Search */}
            <div className="flex-1 relative">
              <FiSearch className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="Search donations..."
                value={filters.search}
                onChange={(e) => handleFilterChange('search', e.target.value)}
                className="input-field pl-12"
              />
            </div>

            {/* Category Filter */}
            <select
              value={filters.category}
              onChange={(e) => handleFilterChange('category', e.target.value)}
              className="input-field min-w-[200px]"
            >
              {categories.map(category => (
                <option key={category} value={category}>
                  {category === 'all' ? 'All Categories' : category}
                </option>
              ))}
            </select>

            {/* City Filter */}
            <div className="relative">
              <FiMapPin className="absolute left-4 top-1/2 transform -translate-y-1/2 text-gray-400 w-5 h-5" />
              <input
                type="text"
                placeholder="City"
                value={filters.city}
                onChange={(e) => handleFilterChange('city', e.target.value)}
                className="input-field pl-12 min-w-[150px]"
              />
            </div>

            {/* Sort */}
            <select
              value={filters.sortBy}
              onChange={(e) => handleFilterChange('sortBy', e.target.value)}
              className="input-field min-w-[180px]"
            >
              {sortOptions.map(option => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>

            {/* View Mode Toggle */}
            <div className="flex bg-gray-100 rounded-xl p-1">
              <button
                onClick={() => setViewMode('grid')}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  viewMode === 'grid' 
                    ? 'bg-white text-primary shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <FiGrid className="w-5 h-5" />
              </button>
              <button
                onClick={() => setViewMode('list')}
                className={`p-2 rounded-lg transition-all duration-200 ${
                  viewMode === 'list' 
                    ? 'bg-white text-primary shadow-sm' 
                    : 'text-gray-500 hover:text-gray-700'
                }`}
              >
                <FiList className="w-5 h-5" />
              </button>
            </div>
          </div>
        </motion.div>

        {/* Donations Grid */}
        {loading && donations.length === 0 ? (
          <div className="flex items-center justify-center py-12">
            <div className="loading-spinner"></div>
          </div>
        ) : donations.length === 0 ? (
          <motion.div
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center py-12"
          >
            <div className="w-24 h-24 bg-gray-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <FiSearch className="w-12 h-12 text-gray-400" />
            </div>
            <h3 className="text-xl font-semibold text-gray-900 mb-2">No donations found</h3>
            <p className="text-gray-600">Try adjusting your search filters or check back later.</p>
          </motion.div>
        ) : (
          <>
            <div className={`
              ${viewMode === 'grid' 
                ? 'grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8' 
                : 'space-y-6'
              }
            `}>
              {donations.map((donation, index) => (
                <motion.div
                  key={donation._id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.6, delay: index * 0.1 }}
                >
                  <DonationCard
                    donation={donation}
                    onAccept={handleAcceptDonation}
                    onViewDetails={handleViewDetails}
                    userRole={user?.role}
                    showActions={true}
                  />
                </motion.div>
              ))}
            </div>

            {/* Load More Button */}
            {hasMore && (
              <div className="text-center mt-12">
                <button
                  onClick={loadMore}
                  disabled={loading}
                  className="btn-primary"
                >
                  {loading ? (
                    <>
                      <div className="loading-spinner"></div>
                      Loading...
                    </>
                  ) : (
                    'Load More Donations'
                  )}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
};

export default DonationsPage;