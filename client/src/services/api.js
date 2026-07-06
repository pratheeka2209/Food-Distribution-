import axios from 'axios';

// Create axios instance
export const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:5000/api',
  timeout: 10000,
  headers: {
    'Content-Type': 'application/json'
  }
});

// Request interceptor
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor
api.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      window.location.href = '/login';
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  login: (credentials) => api.post('/auth/login', credentials),
  register: (userData) => api.post('/auth/register', userData),
  getProfile: () => api.get('/auth/profile'),
  updateProfile: (userData) => api.put('/auth/profile', userData),
  changePassword: (passwordData) => api.put('/auth/change-password', passwordData)
};

// Donations API
export const donationsAPI = {
  // Get all donations with filters
  getDonations: (params = {}) => api.get('/donations', { params }),
  
  // Get single donation
  getDonation: (id) => api.get(`/donations/${id}`),
  
  // Get my donations (for donors)
  getMyDonations: (params = {}) => api.get('/donations/my', { params }),

  // Get donations accepted by this NGO
  getMyAcceptedDonations: () => api.get('/donations/my-accepted'),
  
  // Create new donation
  createDonation: (donationData) => api.post('/donations', donationData),
  
  // Update donation
  updateDonation: (id, donationData) => api.put(`/donations/${id}`, donationData),
  
  // Cancel donation
  cancelDonation: (id, reason) => api.delete(`/donations/${id}`, { data: { reason } }),
  
  // Accept donation (NGO)
  acceptDonation: (id) => api.post(`/donations/${id}/accept`),

  // Smart claim donation (NGO) — with urgency scoring
  claimDonation: (id) => api.post(`/donations/${id}/claim`),

  // Re-analyze food safety
  analyzeSafety: (id) => api.post(`/donations/${id}/analyze-safety`),
  
  // Get donation statistics
  getDonationStats: () => api.get('/donations/stats')
};

// Deliveries API
export const deliveriesAPI = {
  // Get deliveries
  getDeliveries: (params = {}) => api.get('/deliveries', { params }),
  
  // Get single delivery
  getDelivery: (id) => api.get(`/deliveries/${id}`),
  
  // Create delivery (NGO)
  createDelivery: (deliveryData) => api.post('/deliveries', deliveryData),
  
  // Accept delivery (Volunteer)
  acceptDelivery: (id) => api.post(`/deliveries/${id}/accept`),
  
  // Update delivery status
  updateDeliveryStatus: (id, statusData) => api.put(`/deliveries/${id}/status`, statusData),

  // Upload proof photo
  uploadProofPhoto: async (id, file, type) => {
    const formData = new FormData();
    formData.append('photo', file);
    formData.append('type', type);
    return api.post(`/deliveries/${id}/proof`, formData, {
      headers: { 'Content-Type': 'multipart/form-data' }
    });
  },
  
  // Rate delivery participants
  rateDelivery: (id, ratingData) => api.post(`/deliveries/${id}/rate`, ratingData),
  
  // Get delivery statistics (Volunteer)
  getDeliveryStats: () => api.get('/deliveries/stats')
};

// Admin API
export const adminAPI = {
  // Get admin dashboard statistics
  getStats: () => api.get('/admin/stats'),
  
  // Get all users
  getUsers: (params = {}) => api.get('/admin/users', { params }),
  
  // Toggle user status
  toggleUserStatus: (id) => api.put(`/admin/users/${id}/toggle`),
  
  // Verify NGO
  verifyNGO: (id) => api.put(`/admin/users/${id}/verify`),
  
  // Get analytics
  getAnalytics: (params = {}) => api.get('/admin/analytics', { params })
};

// Utility functions
export const uploadFoodImage = async (file) => {
  const formData = new FormData();
  formData.append('image', file);
  const response = await api.post('/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  });
  return response.data.data.url;
};

export const uploadImage = uploadFoodImage;

export default api;