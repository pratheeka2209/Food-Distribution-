import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import { Toaster } from 'react-hot-toast';
import { AuthProvider, useAuth } from './context/AuthContext';
import { SocketProvider } from './context/SocketContext';

// Pages
import Landing from './pages/Landing';
import Login from './pages/Login';
import Register from './pages/Register';
import Dashboard from './pages/Dashboard';
import DonationsPage from './pages/DonationsPage';
import RoleSelection from './pages/RoleSelection';
import DonorDashboard from './pages/donor/DonorDashboard';
import NGODashboard from './pages/ngo/NGODashboard';
import VolunteerDashboard from './pages/volunteer/VolunteerDashboard';
import AdminDashboard from './pages/admin/AdminDashboard';

// Protected Route Component
const ProtectedRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="loading-spinner"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }
  
  return user ? children : <Navigate to="/login" replace />;
};

// Public Route Component (redirect if logged in)
const PublicRoute = ({ children }) => {
  const { user, loading } = useAuth();
  
  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <div className="loading-spinner"></div>
          <p className="text-gray-600 font-medium">Loading...</p>
        </div>
      </div>
    );
  }
  
  return user ? <Navigate to="/dashboard" replace /> : children;
};

// Role-based Route Component
const RoleRoute = ({ children, allowedRoles }) => {
  const { user, loading } = useAuth();
  
  if (loading) return null;
  if (!user) return <Navigate to="/login" replace />;
  if (!allowedRoles.includes(user.role)) {
    return <Navigate to="/dashboard" replace />;
  }
  
  return children;
};

function App() {
  return (
    <AuthProvider>
      <Router>
        <div className="App">
          <Routes>
            {/* Public Routes */}
            <Route path="/" element={<Landing />} />
            <Route path="/login" element={<PublicRoute><Login /></PublicRoute>} />
            <Route path="/register" element={<PublicRoute><Register /></PublicRoute>} />
            <Route path="/role-selection" element={<PublicRoute><RoleSelection /></PublicRoute>} />

            {/* Protected Routes */}
            <Route path="/dashboard" element={
              <ProtectedRoute>
                <SocketProvider>
                  <Dashboard />
                </SocketProvider>
              </ProtectedRoute>
            } />
            
            <Route path="/donations" element={
              <ProtectedRoute>
                <SocketProvider>
                  <DonationsPage />
                </SocketProvider>
              </ProtectedRoute>
            } />

            {/* Role-specific Routes */}
            <Route path="/donor/dashboard" element={
              <RoleRoute allowedRoles={['donor']}>
                <SocketProvider>
                  <DonorDashboard />
                </SocketProvider>
              </RoleRoute>
            } />

            <Route path="/ngo/dashboard" element={
              <RoleRoute allowedRoles={['ngo']}>
                <SocketProvider>
                  <NGODashboard />
                </SocketProvider>
              </RoleRoute>
            } />

            <Route path="/volunteer/dashboard" element={
              <RoleRoute allowedRoles={['volunteer']}>
                <SocketProvider>
                  <VolunteerDashboard />
                </SocketProvider>
              </RoleRoute>
            } />

            <Route path="/admin/*" element={
              <RoleRoute allowedRoles={['admin']}>
                <SocketProvider>
                  <AdminDashboard />
                </SocketProvider>
              </RoleRoute>
            } />

            {/* Catch all route */}
            <Route path="*" element={<Navigate to="/" replace />} />
          </Routes>

          {/* Toast Notifications */}
          <Toaster
            position="top-right"
            toastOptions={{
              duration: 4000,
              style: {
                borderRadius: '12px',
                fontSize: '14px',
                fontWeight: '500',
                fontFamily: 'Inter, sans-serif',
                maxWidth: '400px'
              },
              success: {
                iconTheme: {
                  primary: '#00b894',
                  secondary: 'white'
                },
                style: {
                  background: '#00b894',
                  color: 'white'
                }
              },
              error: {
                iconTheme: {
                  primary: '#e17055',
                  secondary: 'white'
                },
                style: {
                  background: '#e17055',
                  color: 'white'
                }
              }
            }}
          />
        </div>
      </Router>
    </AuthProvider>
  );
}

export default App;