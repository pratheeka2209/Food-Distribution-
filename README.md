# FoodShare – Smart Food Distribution System

A full-stack MERN application that connects restaurants/events (donors), NGOs, and volunteers to redistribute surplus food efficiently and reduce food waste.

## 🚀 Features

### Core Features
- **Smart Food Distribution**: Connect surplus food with those in need
- **Real-time Notifications**: Socket.io powered live updates
- **Role-based Dashboards**: Separate interfaces for Donors, NGOs, Volunteers, and Admins
- **Smart Matching**: AI-powered NGO matching based on location and food type
- **Food Safety**: Built-in safety checklist and expiry monitoring
- **Impact Analytics**: Track meals saved and environmental impact

### User Roles
1. **Donor** (Restaurants/Events)
   - Post surplus food donations
   - Schedule recurring donations
   - Track donation impact
   - Food safety verification

2. **NGO** (Non-profit Organizations)
   - Browse available donations
   - Accept food donations
   - Request emergency supplies
   - Manage beneficiaries

3. **Volunteer** (Community Members)
   - Accept delivery tasks
   - Real-time navigation
   - Photo verification
   - Earn volunteer points

4. **Admin** (Platform Managers)
   - Monitor platform activity
   - Verify organizations
   - Generate reports
   - System analytics

## 🛠️ Tech Stack

### Frontend
- **React.js** (Vite) - Modern React development
- **Tailwind CSS** - Utility-first CSS framework
- **Framer Motion** - Smooth animations and transitions
- **React Router** - Client-side routing
- **Axios** - HTTP client for API calls
- **Socket.io Client** - Real-time communication
- **React Icons** - Beautiful icon library
- **React Hot Toast** - Toast notifications
- **Recharts** - Data visualization
- **CountUp.js** - Animated counters

### Backend
- **Node.js** - JavaScript runtime
- **Express.js** - Web application framework
- **MongoDB** - NoSQL database
- **Mongoose** - MongoDB object modeling
- **JWT** - JSON Web Token authentication
- **Socket.io** - Real-time bidirectional communication
- **bcryptjs** - Password hashing
- **Express Validator** - Input validation
- **CORS** - Cross-origin resource sharing

## 📁 Project Structure

```
foodshare-app/
├── client/                 # React frontend
│   ├── public/
│   ├── src/
│   │   ├── components/     # Reusable UI components
│   │   ├── pages/          # Page components
│   │   ├── context/        # React context providers
│   │   ├── services/       # API services
│   │   ├── hooks/          # Custom React hooks
│   │   ├── utils/          # Utility functions
│   │   └── assets/         # Static assets
│   ├── package.json
│   └── vite.config.js
└── server/                 # Node.js backend
    ├── config/             # Database configuration
    ├── controllers/        # Route controllers
    ├── models/             # Mongoose models
    ├── routes/             # API routes
    ├── middleware/         # Custom middleware
    ├── utils/              # Utility functions
    ├── uploads/            # File uploads
    ├── package.json
    ├── server.js           # Main server file
    └── seed.js             # Database seeding
```

## 🚀 Quick Start

### Prerequisites
- **Node.js** (v16 or higher)
- **MongoDB** (running locally or MongoDB Atlas)
- **npm** or **yarn**

### 1. Clone the Repository
```bash
git clone <repository-url>
cd foodshare-app
```

### 2. Backend Setup
```bash
cd server
npm install
```

Create a `.env` file in the server directory:
```env
PORT=5000
MONGO_URI=mongodb://localhost:27017/foodshare
JWT_SECRET=foodshare_jwt_secret_key_2024_super_secure
CLIENT_URL=http://localhost:5173
NODE_ENV=development

# Optional: Cloudinary for image uploads
CLOUDINARY_CLOUD_NAME=your_cloud_name
CLOUDINARY_API_KEY=your_api_key
CLOUDINARY_API_SECRET=your_api_secret
```

Seed the database with sample data:
```bash
npm run seed
```

Start the backend server:
```bash
npm run dev
```
Server will run on: http://localhost:5000

### 3. Frontend Setup
```bash
cd ../client
npm install
```

Start the frontend development server:
```bash
npm run dev
```
Client will run on: http://localhost:5173

## 🧪 Test Accounts

After seeding the database, you can use these test accounts:

| Role      | Email                 | Password    |
|-----------|-----------------------|-------------|
| Admin     | admin@foodshare.com   | admin123    |
| Donor     | donor1@test.com       | password123 |
| NGO       | ngo1@test.com         | password123 |
| Volunteer | volunteer1@test.com   | password123 |

## 🎨 Design Features

### Modern UI/UX
- **Glassmorphism Design**: Beautiful glass-like effects
- **Smooth Animations**: Framer Motion powered transitions
- **Responsive Layout**: Mobile-first design approach
- **Dark/Light Themes**: Adaptive color schemes
- **Interactive Elements**: Hover effects and micro-interactions

### Smart Components
- **DonationCard**: Dynamic priority-based styling
- **Real-time Counters**: Animated statistics
- **Smart Notifications**: Context-aware alerts
- **Loading States**: Skeleton loaders and spinners

## 🔧 API Endpoints

### Authentication
- `POST /api/auth/register` - Register new user
- `POST /api/auth/login` - User login
- `GET /api/auth/profile` - Get user profile
- `PUT /api/auth/profile` - Update profile

### Donations
- `GET /api/donations` - Get all donations (with filters)
- `POST /api/donations` - Create new donation
- `GET /api/donations/:id` - Get single donation
- `PUT /api/donations/:id` - Update donation
- `DELETE /api/donations/:id` - Cancel donation
- `POST /api/donations/:id/accept` - Accept donation (NGO)

### Deliveries
- `GET /api/deliveries` - Get deliveries
- `POST /api/deliveries` - Create delivery
- `PUT /api/deliveries/:id/status` - Update delivery status
- `POST /api/deliveries/:id/rate` - Rate delivery

### Admin
- `GET /api/admin/stats` - Platform statistics
- `GET /api/admin/users` - User management
- `GET /api/admin/analytics` - Analytics data

## 🌟 Key Features Implementation

### Smart Donation Matching
- Location-based NGO suggestions
- Food category matching
- Urgency-based prioritization

### Real-time Updates
- Socket.io integration
- Live donation notifications
- Delivery status updates

### Food Safety System
- Expiry time monitoring
- Safety checklist verification
- Priority-based alerts

### Impact Tracking
- Meals saved counter
- Carbon footprint reduction
- Community impact metrics

## 🚀 Deployment

### Backend Deployment
1. Set up MongoDB Atlas or cloud database
2. Configure environment variables
3. Deploy to platforms like Heroku, Railway, or DigitalOcean

### Frontend Deployment
1. Build the production bundle: `npm run build`
2. Deploy to Vercel, Netlify, or similar platforms
3. Configure API base URL for production

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch: `git checkout -b feature/amazing-feature`
3. Commit changes: `git commit -m 'Add amazing feature'`
4. Push to branch: `git push origin feature/amazing-feature`
5. Open a Pull Request

## 📝 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **MongoDB** for the flexible database solution
- **React Team** for the amazing frontend library
- **Tailwind CSS** for the utility-first CSS framework
- **Framer Motion** for smooth animations
- **Socket.io** for real-time communication

## 📞 Support

For support, email support@foodshare.com or join our Slack channel.

---

**Made with ❤️ for a better world** 🌍