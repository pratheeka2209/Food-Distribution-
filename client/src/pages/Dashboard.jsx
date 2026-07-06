import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { motion } from 'framer-motion';
import Navbar from '../components/Navbar';

const Dashboard = () => {
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    if (user) {
      // Redirect to role-specific dashboard
      switch (user.role) {
        case 'donor':
          navigate('/donor/dashboard');
          break;
        case 'ngo':
          navigate('/ngo/dashboard');
          break;
        case 'volunteer':
          navigate('/volunteer/dashboard');
          break;
        case 'admin':
          navigate('/admin/dashboard');
          break;
        default:
          // Stay on general dashboard
          break;
      }
    }
  }, [user, navigate]);

  if (!user) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="loading-spinner"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      <Navbar />
      
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center"
        >
          <h1 className="text-4xl font-black text-gray-900 mb-4">
            Welcome back, {user.name}!
          </h1>
          <p className="text-xl text-gray-600 mb-8">
            You're logged in as a <span className="capitalize font-semibold text-primary">{user.role}</span>
          </p>
          
          <div className="card p-8 max-w-2xl mx-auto">
            <h2 className="text-2xl font-bold text-gray-900 mb-4">
              Dashboard Coming Soon
            </h2>
            <p className="text-gray-600 mb-6">
              We're building an amazing dashboard experience for {user.role}s. 
              In the meantime, you can explore available donations.
            </p>
            
            <div className="flex flex-col sm:flex-row gap-4 justify-center">
              <button
                onClick={() => navigate('/donations')}
                className="btn-primary"
              >
                Browse Donations
              </button>
              <button
                onClick={() => navigate('/profile')}
                className="btn-secondary"
              >
                Edit Profile
              </button>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;