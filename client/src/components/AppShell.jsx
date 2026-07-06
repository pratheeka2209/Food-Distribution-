import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
  FiHome, FiPackage, FiTruck, FiBell, FiLogOut,
  FiX, FiZap, FiUser, FiChevronDown
} from 'react-icons/fi';

const ROLE_CONFIG = {
  donor: {
    gradient: 'from-blue-500 to-indigo-500',
    light: 'bg-blue-50 text-blue-600',
    activeTab: 'bg-blue-500',
    ring: 'ring-blue-200',
    label: 'Donor',
    emoji: '🍱',
    color: '#3b82f6',
    statColors: [
      'from-blue-500 to-indigo-500',
      'from-emerald-500 to-teal-500',
      'from-amber-500 to-orange-500',
      'from-purple-500 to-pink-500',
    ],
    nav: [
      { icon: FiHome,    label: 'Dashboard',   tab: 'dashboard' },
      { icon: FiPackage, label: 'Donations',   tab: 'donations' },
    ],
  },
  ngo: {
    gradient: 'from-emerald-500 to-teal-500',
    light: 'bg-emerald-50 text-emerald-600',
    activeTab: 'bg-emerald-500',
    ring: 'ring-emerald-200',
    label: 'NGO',
    emoji: '🤝',
    color: '#10b981',
    statColors: [
      'from-emerald-500 to-teal-500',
      'from-blue-500 to-indigo-500',
      'from-purple-500 to-pink-500',
      'from-amber-500 to-orange-500',
    ],
    nav: [
      { icon: FiHome,    label: 'Dashboard',  tab: 'dashboard' },
      { icon: FiPackage, label: 'Available',  tab: 'available' },
      { icon: FiZap,     label: 'Accepted',   tab: 'accepted' },
      { icon: FiTruck,   label: 'Deliveries', tab: 'deliveries' },
    ],
  },
  volunteer: {
    gradient: 'from-purple-500 to-pink-500',
    light: 'bg-purple-50 text-purple-600',
    activeTab: 'bg-purple-500',
    ring: 'ring-purple-200',
    label: 'Volunteer',
    emoji: '🚴',
    color: '#a855f7',
    statColors: [
      'from-blue-500 to-indigo-500',
      'from-amber-500 to-orange-500',
      'from-emerald-500 to-teal-500',
      'from-purple-500 to-pink-500',
    ],
    nav: [
      { icon: FiHome,    label: 'Dashboard', tab: 'dashboard' },
      { icon: FiTruck,   label: 'Active',    tab: 'active' },
      { icon: FiPackage, label: 'Completed', tab: 'completed' },
    ],
  },
  admin: {
    gradient: 'from-rose-500 to-pink-500',
    light: 'bg-rose-50 text-rose-600',
    activeTab: 'bg-rose-500',
    ring: 'ring-rose-200',
    label: 'Admin',
    emoji: '⚙️',
    color: '#f43f5e',
    statColors: [
      'from-blue-500 to-indigo-500',
      'from-emerald-500 to-teal-500',
      'from-purple-500 to-pink-500',
      'from-amber-500 to-orange-500',
    ],
    nav: [
      { icon: FiHome,    label: 'Overview',  tab: 'overview' },
      { icon: FiZap,     label: 'Users',     tab: 'users' },
      { icon: FiPackage, label: 'Donations', tab: 'donations' },
    ],
  },
};

export const useRoleConfig = (role) => ROLE_CONFIG[role] || ROLE_CONFIG.donor;

export default function AppShell({ children, activeTab, onTabChange, pageTitle, actions }) {
  const { user, logout } = useAuth();
  const { notifications, unreadCount } = useSocket();
  const navigate = useNavigate();
  const [showNotifs, setShowNotifs] = useState(false);
  const [showUser, setShowUser] = useState(false);

  const config = ROLE_CONFIG[user?.role] || ROLE_CONFIG.donor;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col">

      {/* ── Top Navbar ── */}
      <header className="sticky top-0 z-40 bg-white border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between gap-4">

          {/* Logo */}
          <div className="flex items-center gap-2.5 shrink-0">
            <div className={`w-8 h-8 bg-gradient-to-br ${config.gradient} rounded-xl flex items-center justify-center shadow-md`}>
              <span className="text-white font-black text-sm">{config.emoji}</span>
            </div>
            <div className="hidden sm:block">
              <span className="font-black text-gray-900 text-base leading-none">
                Share<span className={`bg-gradient-to-r ${config.gradient} bg-clip-text text-transparent`}>Plate</span>
              </span>
            </div>
          </div>

          {/* Page title — center */}
          <h1 className="text-sm font-bold text-gray-700 truncate">{pageTitle}</h1>

          {/* Right actions */}
          <div className="flex items-center gap-2 shrink-0">
            {actions}

            {/* Notifications */}
            <div className="relative">
              <button onClick={() => { setShowNotifs(p => !p); setShowUser(false); }}
                className="relative w-9 h-9 flex items-center justify-center rounded-xl bg-gray-50 border border-gray-200 hover:bg-gray-100 transition-all">
                <FiBell className="w-4 h-4 text-gray-600" />
                {unreadCount > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 bg-red-500 text-white text-[9px] font-bold rounded-full flex items-center justify-center">
                    {unreadCount > 9 ? '9+' : unreadCount}
                  </span>
                )}
              </button>

              <AnimatePresence>
                {showNotifs && (
                  <motion.div initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }} transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100 flex items-center justify-between">
                      <p className="font-bold text-gray-900 text-sm">Notifications</p>
                      <button onClick={() => setShowNotifs(false)} className="text-gray-400 hover:text-gray-600 w-6 h-6 flex items-center justify-center rounded-lg hover:bg-gray-100 transition-colors">
                        <FiX className="w-3.5 h-3.5" />
                      </button>
                    </div>
                    <div className="max-h-72 overflow-y-auto">
                      {notifications.length === 0 ? (
                        <div className="px-4 py-10 text-center">
                          <FiBell className="w-8 h-8 text-gray-200 mx-auto mb-2" />
                          <p className="text-gray-400 text-sm">No notifications yet</p>
                        </div>
                      ) : notifications.slice().reverse().map(n => (
                        <div key={n.id} className={`px-4 py-3 border-b border-gray-50 hover:bg-gray-50 transition-colors ${!n.read ? 'bg-emerald-50/50' : ''}`}>
                          {!n.read && <div className="w-1.5 h-1.5 bg-emerald-500 rounded-full float-right mt-1.5 ml-2" />}
                          <p className="text-sm text-gray-800 font-medium">{n.message}</p>
                          <p className="text-xs text-gray-400 mt-0.5">{new Date(n.timestamp).toLocaleTimeString()}</p>
                        </div>
                      ))}
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* User avatar + dropdown */}
            <div className="relative">
              <button onClick={() => { setShowUser(p => !p); setShowNotifs(false); }}
                className={`flex items-center gap-2 pl-1 pr-2.5 py-1 rounded-xl border transition-all hover:bg-gray-50 ${showUser ? 'border-gray-300 bg-gray-50' : 'border-gray-200'}`}>
                <div className={`w-7 h-7 bg-gradient-to-br ${config.gradient} rounded-lg flex items-center justify-center shrink-0`}>
                  <span className="text-white text-xs font-bold">{user?.name?.charAt(0).toUpperCase()}</span>
                </div>
                <span className="text-xs font-semibold text-gray-700 hidden sm:block max-w-[80px] truncate">
                  {user?.organizationName || user?.name}
                </span>
                <FiChevronDown className={`w-3 h-3 text-gray-400 transition-transform ${showUser ? 'rotate-180' : ''}`} />
              </button>

              <AnimatePresence>
                {showUser && (
                  <motion.div initial={{ opacity: 0, y: 8, scale: 0.95 }} animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: 8, scale: 0.95 }} transition={{ duration: 0.15 }}
                    className="absolute right-0 top-full mt-2 w-56 bg-white rounded-2xl shadow-2xl border border-gray-100 z-50 overflow-hidden">
                    <div className="px-4 py-3 border-b border-gray-100">
                      <p className="font-bold text-gray-900 text-sm truncate">{user?.organizationName || user?.name}</p>
                      <p className="text-xs text-gray-400 truncate mt-0.5">{user?.email}</p>
                      <span className={`inline-flex items-center gap-1 text-[10px] font-bold px-2 py-0.5 rounded-full mt-1.5 ${config.light}`}>
                        {config.emoji} {config.label}
                      </span>
                    </div>
                    <button onClick={() => { logout(); navigate('/login'); }}
                      className="w-full flex items-center gap-2.5 px-4 py-3 text-sm text-red-500 hover:bg-red-50 transition-colors font-medium">
                      <FiLogOut className="w-4 h-4" /> Sign out
                    </button>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>
          </div>
        </div>
      </header>

      {/* ── Page content ── */}
      <main className="flex-1 max-w-5xl w-full mx-auto px-4 py-6 pb-28">
        {children}
      </main>

      {/* ── Floating Bottom Tab Bar ── */}
      <div className="fixed bottom-4 left-1/2 -translate-x-1/2 z-40">
        <motion.div
          initial={{ y: 80, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ type: 'spring', damping: 20, stiffness: 200, delay: 0.1 }}
          className="flex items-center gap-1 bg-white/90 backdrop-blur-xl border border-gray-200 rounded-2xl shadow-2xl shadow-black/10 px-2 py-2"
        >
          {config.nav.map(item => {
            const isActive = activeTab === item.tab;
            return (
              <button key={item.tab} onClick={() => onTabChange(item.tab)}
                className="relative flex flex-col items-center justify-center transition-all duration-200 rounded-xl px-4 py-2 min-w-[64px]">

                {/* Active pill background */}
                {isActive && (
                  <motion.div layoutId="tab-pill"
                    className={`absolute inset-0 bg-gradient-to-br ${config.gradient} rounded-xl`}
                    transition={{ type: 'spring', damping: 20, stiffness: 300 }}
                  />
                )}

                <span className={`relative z-10 transition-all duration-200 ${isActive ? 'text-white' : 'text-gray-400'}`}>
                  <item.icon className="w-5 h-5" />
                </span>
                <span className={`relative z-10 text-[10px] font-bold mt-0.5 transition-all duration-200 ${isActive ? 'text-white' : 'text-gray-400'}`}>
                  {item.label}
                </span>
              </button>
            );
          })}
        </motion.div>
      </div>

      {/* Close dropdowns on outside click */}
      {(showNotifs || showUser) && (
        <div className="fixed inset-0 z-30" onClick={() => { setShowNotifs(false); setShowUser(false); }} />
      )}
    </div>
  );
}
