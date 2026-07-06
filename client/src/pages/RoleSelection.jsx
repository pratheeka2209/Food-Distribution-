import { motion } from 'framer-motion';
import { Link } from 'react-router-dom';
import { FiUser, FiHeart, FiTruck, FiShield, FiArrowRight } from 'react-icons/fi';

const RoleCard = ({ icon: Icon, title, description, features, color, delay = 0 }) => {
  return (
    <motion.div
      initial={{ opacity: 0, y: 30 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.6, delay }}
      whileHover={{ y: -10, scale: 1.02 }}
      className="card p-8 text-center group cursor-pointer relative overflow-hidden"
    >
      <div className={`w-20 h-20 bg-gradient-to-br ${color} rounded-3xl flex items-center justify-center mx-auto mb-6 group-hover:scale-110 transition-transform duration-300 shadow-lg`}>
        <Icon className="w-10 h-10 text-white" />
      </div>
      
      <h3 className="text-2xl font-bold text-gray-900 mb-4">{title}</h3>
      <p className="text-gray-600 mb-6 leading-relaxed">{description}</p>
      
      <ul className="text-left space-y-2 mb-8">
        {features.map((feature, index) => (
          <li key={index} className="flex items-center gap-3 text-sm text-gray-600">
            <div className="w-2 h-2 bg-primary rounded-full flex-shrink-0"></div>
            {feature}
          </li>
        ))}
      </ul>
      
      <Link
        to={`/register?role=${title.toLowerCase()}`}
        className="btn-primary w-full group-hover:shadow-lg"
      >
        Join as {title}
        <FiArrowRight className="w-4 h-4" />
      </Link>
    </motion.div>
  );
};

const RoleSelection = () => {
  const roles = [
    {
      icon: FiUser,
      title: 'Donor',
      description: 'Restaurants, hotels, and individuals with surplus food to share.',
      features: [
        'Post surplus food donations',
        'Schedule recurring donations',
        'Track donation impact',
        'Connect with local NGOs',
        'Food safety verification'
      ],
      color: 'from-blue-500 to-blue-600'
    },
    {
      icon: FiHeart,
      title: 'NGO',
      description: 'Non-profit organizations serving communities in need.',
      features: [
        'Browse available donations',
        'Accept food donations',
        'Request emergency supplies',
        'Manage beneficiaries',
        'Track received donations'
      ],
      color: 'from-green-500 to-green-600'
    },
    {
      icon: FiTruck,
      title: 'Volunteer',
      description: 'Community members helping with food pickup and delivery.',
      features: [
        'Accept delivery tasks',
        'Real-time navigation',
        'Photo verification',
        'Earn volunteer points',
        'Flexible scheduling'
      ],
      color: 'from-purple-500 to-purple-600'
    },
    {
      icon: FiShield,
      title: 'Admin',
      description: 'Platform administrators managing the SharePlate ecosystem.',
      features: [
        'Monitor platform activity',
        'Verify organizations',
        'Generate reports',
        'Manage users',
        'System analytics'
      ],
      color: 'from-orange-500 to-orange-600'
    }
  ];

  return (
    <div className="min-h-screen bg-gradient-to-br from-gray-50 to-white">
      {/* Header */}
      <div className="bg-white shadow-sm border-b border-gray-100">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4">
          <Link to="/" className="flex items-center gap-3">
            <div className="w-10 h-10 bg-gradient-to-br from-primary to-green-600 rounded-2xl flex items-center justify-center shadow-lg">
              <span className="text-white font-black text-lg">F</span>
            </div>
            <span className="text-xl font-black text-gray-900">
              Share<span className="text-primary">Plate</span>
            </span>
          </Link>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8 }}
          className="text-center mb-16"
        >
          <h1 className="text-5xl md:text-6xl font-black text-gray-900 mb-6">
            Choose Your <span className="text-gradient">Role</span>
          </h1>
          <p className="text-xl text-gray-600 max-w-3xl mx-auto leading-relaxed">
            Join the SharePlate community and help reduce food waste while feeding those in need. 
            Select the role that best describes how you'd like to contribute.
          </p>
        </motion.div>

        {/* Role Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">
          {roles.map((role, index) => (
            <RoleCard
              key={role.title}
              {...role}
              delay={index * 0.1}
            />
          ))}
        </div>

        {/* Bottom CTA */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, delay: 0.6 }}
          className="text-center mt-16"
        >
          <p className="text-gray-600 mb-6">
            Already have an account?{' '}
            <Link to="/login" className="text-primary hover:text-green-600 font-semibold transition-colors">
              Sign in here
            </Link>
          </p>
          
          <div className="flex flex-col sm:flex-row gap-4 justify-center items-center">
            <Link to="/" className="btn-secondary">
              Back to Home
            </Link>
            <Link to="/about" className="text-gray-600 hover:text-primary transition-colors">
              Learn more about SharePlate
            </Link>
          </div>
        </motion.div>
      </div>

      {/* Background Pattern */}
      <div className="fixed inset-0 -z-10 opacity-5">
        <div className="absolute inset-0 bg-grid"></div>
      </div>
    </div>
  );
};

export default RoleSelection;