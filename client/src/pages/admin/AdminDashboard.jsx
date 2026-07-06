import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiUsers, FiPackage, FiTruck, FiCheckCircle, FiRefreshCw, FiToggleLeft, FiToggleRight, FiBarChart2 } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { adminAPI } from '../../services/api';
import AppShell from '../../components/AppShell';
import { ImpactStats } from '../../components/ImpactStats';
import toast from 'react-hot-toast';

const NGO_TYPE_LABEL = { orphanage: '🏠 Orphanage', shelter: '🏕️ Shelter', disaster_zone: '🚨 Disaster', general: '🤝 General' };

const ROLE_BADGE = {
  donor:     'badge-blue',
  ngo:       'badge-green',
  volunteer: 'badge-purple',
  admin:     'badge-gray',
};

const STAT_COLORS = [
  'from-blue-500 to-indigo-500',
  'from-emerald-500 to-teal-500',
  'from-purple-500 to-pink-500',
  'from-amber-500 to-orange-500',
];

const ADMIN_NAV = [
  { icon: FiBarChart2, label: 'Overview',  tab: 'overview' },
  { icon: FiUsers,     label: 'Users',     tab: 'users' },
  { icon: FiPackage,   label: 'Donations', tab: 'donations' },
];

export default function AdminDashboard() {
  const { user } = useAuth();
  const [tab, setTab] = useState('overview');
  const [stats, setStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [donations, setDonations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(null);
  const [verifying, setVerifying] = useState(null);
  const [roleFilter, setRoleFilter] = useState('all');
  const [search, setSearch] = useState('');

  const loadStats = useCallback(async () => {
    try {
      const [sRes, uRes, aRes] = await Promise.all([
        adminAPI.getStats(),
        adminAPI.getUsers({ limit: 100 }),
        adminAPI.getAnalytics(),
      ]);
      setStats(sRes.data.data.stats);
      setUsers(uRes.data.data.users);
      setDonations(aRes.data.data.donations || []);
    } catch { toast.error('Failed to load admin data'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { loadStats(); }, [loadStats]);

  const handleToggle = async (u) => {
    setToggling(u._id || u.id);
    try {
      await adminAPI.toggleUserStatus(u._id || u.id);
      toast.success(`User ${u.isActive ? 'deactivated' : 'activated'}`);
      setUsers(prev => prev.map(x => (x._id || x.id) === (u._id || u.id) ? { ...x, isActive: !x.isActive } : x));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setToggling(null); }
  };

  const handleVerify = async (u) => {
    setVerifying(u._id || u.id);
    try {
      await adminAPI.verifyNGO(u._id || u.id);
      toast.success(`NGO ${u.isVerified ? 'unverified' : 'verified'}`);
      setUsers(prev => prev.map(x => (x._id || x.id) === (u._id || u.id) ? { ...x, isVerified: !x.isVerified } : x));
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed');
    } finally { setVerifying(null); }
  };

  const filteredUsers = users.filter(u => {
    const matchRole = roleFilter === 'all' || u.role === roleFilter;
    const matchSearch = !search || u.name?.toLowerCase().includes(search.toLowerCase()) || u.email?.toLowerCase().includes(search.toLowerCase());
    return matchRole && matchSearch;
  });

  // Impact from delivered donations
  const deliveredDonations = donations
    .filter(d => d.status === 'delivered')
    .map(d => ({ status: 'delivered', estimatedMeals: d.estimatedMeals || 0, quantity: { amount: d.quantityAmount, unit: d.quantityUnit } }));

  const overviewStats = stats ? [
    { label: 'Total Users',     value: stats.overview?.totalUsers || 0,     icon: FiUsers,       gradient: STAT_COLORS[0] },
    { label: 'Total Donations', value: stats.overview?.totalDonations || 0,  icon: FiPackage,     gradient: STAT_COLORS[1] },
    { label: 'Total Deliveries',value: stats.overview?.totalDeliveries || 0, icon: FiTruck,       gradient: STAT_COLORS[2] },
    { label: 'Delivered',       value: stats.deliveryStats?.delivered || 0,  icon: FiCheckCircle, gradient: STAT_COLORS[3] },
  ] : [];

  const actions = <button onClick={loadStats} className="btn-ghost p-2" title="Refresh"><FiRefreshCw className="w-4 h-4" /></button>;
  const pageTitles = { overview: 'Overview', users: 'User Management', donations: 'Donations Analytics' };

  return (
    <AppShell activeTab={tab} onTabChange={setTab} pageTitle={pageTitles[tab] || 'Admin'} actions={actions}>
      <AnimatePresence mode="wait">

        {/* Overview */}
        {tab === 'overview' && (
          <motion.div key="overview" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Platform Overview 📊</h2>
              <p className="text-gray-500 text-sm mt-1">Real-time stats across the entire SharePlate platform.</p>
            </div>

            {/* Impact */}
            <ImpactStats donations={deliveredDonations} />

            {/* Stats */}
            {loading ? (
              <div className="flex justify-center py-16"><div className="loading-spinner-lg" /></div>
            ) : (
              <>
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
                  {overviewStats.map((s, i) => (
                    <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                      className={`stat-card bg-gradient-to-br ${s.gradient} text-white`}>
                      <div className="stat-icon bg-white/20"><s.icon className="w-5 h-5 text-white" /></div>
                      <div>
                        <p className="text-2xl font-black text-white">{s.value}</p>
                        <p className="text-xs text-white/80 mt-0.5">{s.label}</p>
                      </div>
                    </motion.div>
                  ))}
                </div>

                {/* Users by role + Donation breakdown */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-4">
                  <div className="card p-5">
                    <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><FiUsers className="w-4 h-4 text-blue-500" /> Users by Role</h3>
                    <div className="space-y-3">
                      {['donor','ngo','volunteer','admin'].map(role => {
                        const count = stats?.usersByRole?.[role] || 0;
                        const max = Math.max(...Object.values(stats?.usersByRole || {}), 1);
                        return (
                          <div key={role}>
                            <div className="flex items-center justify-between mb-1">
                              <span className={`badge ${ROLE_BADGE[role]} capitalize`}>{role}</span>
                              <span className="text-sm font-bold text-gray-900">{count}</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5">
                              <div className="h-1.5 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                                style={{ width: `${(count / max) * 100}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>

                  <div className="card p-5">
                    <h3 className="font-bold text-gray-900 mb-4 flex items-center gap-2"><FiPackage className="w-4 h-4 text-emerald-500" /> Donation Status</h3>
                    <div className="space-y-3">
                      {Object.entries(stats?.donationBreakdown || {}).map(([status, count]) => {
                        const max = Math.max(...Object.values(stats?.donationBreakdown || {}), 1);
                        const colors = { available: 'from-emerald-500 to-teal-500', accepted: 'from-blue-500 to-indigo-500', delivered: 'from-purple-500 to-pink-500', cancelled: 'from-red-400 to-rose-400', expired: 'from-gray-400 to-gray-500' };
                        return (
                          <div key={status}>
                            <div className="flex items-center justify-between mb-1">
                              <span className="text-xs font-semibold text-gray-600 capitalize">{status}</span>
                              <span className="text-sm font-bold text-gray-900">{count}</span>
                            </div>
                            <div className="w-full bg-gray-100 rounded-full h-1.5">
                              <div className={`h-1.5 rounded-full bg-gradient-to-r ${colors[status] || 'from-gray-400 to-gray-500'} transition-all`}
                                style={{ width: `${(count / max) * 100}%` }} />
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* NGO type breakdown */}
                <div className="card p-5">
                  <h3 className="font-bold text-gray-900 mb-4">🏆 NGO Priority Distribution</h3>
                  <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                    {['orphanage','disaster_zone','shelter','general'].map(type => {
                      const count = users.filter(u => u.role === 'ngo' && u.ngoType === type).length;
                      return (
                        <div key={type} className="bg-gray-50 rounded-xl p-3 text-center border border-gray-100">
                          <p className="text-lg mb-1">{NGO_TYPE_LABEL[type]?.split(' ')[0]}</p>
                          <p className="text-2xl font-black text-gray-900">{count}</p>
                          <p className="text-xs text-gray-500 capitalize">{type.replace('_',' ')}</p>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </>
            )}
          </motion.div>
        )}

        {/* Users */}
        {tab === 'users' && (
          <motion.div key="users" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {/* Filters */}
            <div className="flex flex-wrap gap-3 mb-4">
              <input className="input-field max-w-xs" placeholder="Search name or email…" value={search}
                onChange={e => setSearch(e.target.value)} />
              <div className="flex gap-2">
                {['all','donor','ngo','volunteer','admin'].map(r => (
                  <button key={r} onClick={() => setRoleFilter(r)}
                    className={`px-3 py-2 rounded-xl text-xs font-bold border transition-all ${roleFilter === r ? 'bg-emerald-500 text-white border-emerald-500' : 'bg-white text-gray-600 border-gray-200 hover:border-gray-300'}`}>
                    {r === 'all' ? 'All' : r.charAt(0).toUpperCase() + r.slice(1)}
                  </button>
                ))}
              </div>
            </div>

            <div className="card">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">Users ({filteredUsers.length})</h3>
              </div>
              {loading ? (
                <div className="flex justify-center py-10"><div className="loading-spinner-lg" /></div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {filteredUsers.map(u => (
                    <div key={u._id || u.id} className="px-5 py-4 flex items-center gap-4">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center shrink-0 text-white font-bold text-sm
                        ${u.role === 'donor' ? 'bg-blue-500' : u.role === 'ngo' ? 'bg-emerald-500' : u.role === 'volunteer' ? 'bg-purple-500' : 'bg-gray-500'}`}>
                        {u.name?.charAt(0).toUpperCase()}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <p className="font-semibold text-gray-900 text-sm">{u.name}</p>
                          <span className={ROLE_BADGE[u.role]}>{u.role}</span>
                          {u.role === 'ngo' && u.ngoType && (
                            <span className="badge badge-green text-[10px]">{NGO_TYPE_LABEL[u.ngoType]}</span>
                          )}
                          {u.isVerified && <span className="badge badge-blue">✓ Verified</span>}
                          {!u.isActive && <span className="badge badge-red">Inactive</span>}
                        </div>
                        <p className="text-xs text-gray-500 mt-0.5">{u.email} · {u.location?.city || u.locationCity}</p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {u.role === 'ngo' && (
                          <button onClick={() => handleVerify(u)} disabled={verifying === (u._id || u.id)}
                            className={`text-xs font-semibold px-2.5 py-1.5 rounded-lg border transition-all ${u.isVerified ? 'bg-blue-50 text-blue-600 border-blue-200 hover:bg-blue-100' : 'bg-gray-50 text-gray-600 border-gray-200 hover:bg-gray-100'}`}>
                            {verifying === (u._id || u.id) ? '…' : u.isVerified ? '✓ Verified' : 'Verify'}
                          </button>
                        )}
                        <button onClick={() => handleToggle(u)} disabled={toggling === (u._id || u.id)}
                          className={`p-1.5 rounded-lg transition-colors ${u.isActive ? 'text-emerald-500 hover:bg-emerald-50' : 'text-red-400 hover:bg-red-50'}`}
                          title={u.isActive ? 'Deactivate' : 'Activate'}>
                          {toggling === (u._id || u.id)
                            ? <div className="w-5 h-5 border-2 border-gray-300 border-t-gray-600 rounded-full animate-spin" />
                            : u.isActive ? <FiToggleRight className="w-5 h-5" /> : <FiToggleLeft className="w-5 h-5" />
                          }
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {/* Donations analytics */}
        {tab === 'donations' && (
          <motion.div key="donations" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
              {[
                { label: 'Total',     value: donations.length,                                    color: 'bg-blue-50 text-blue-700 border-blue-100' },
                { label: 'Delivered', value: donations.filter(d => d.status === 'delivered').length, color: 'bg-emerald-50 text-emerald-700 border-emerald-100' },
                { label: 'Available', value: donations.filter(d => d.status === 'available').length, color: 'bg-amber-50 text-amber-700 border-amber-100' },
                { label: 'Cancelled', value: donations.filter(d => d.status === 'cancelled').length, color: 'bg-red-50 text-red-700 border-red-100' },
              ].map(s => (
                <div key={s.label} className={`rounded-2xl border p-5 ${s.color}`}>
                  <p className="text-3xl font-black">{s.value}</p>
                  <p className="text-sm font-semibold mt-1">{s.label}</p>
                </div>
              ))}
            </div>

            {/* Category breakdown */}
            <div className="card p-5 mb-4">
              <h3 className="font-bold text-gray-900 mb-4">📦 Donations by Category</h3>
              {(() => {
                const cats = {};
                donations.forEach(d => { cats[d.category] = (cats[d.category] || 0) + 1; });
                const max = Math.max(...Object.values(cats), 1);
                return (
                  <div className="space-y-3">
                    {Object.entries(cats).sort((a,b) => b[1]-a[1]).map(([cat, count]) => (
                      <div key={cat}>
                        <div className="flex items-center justify-between mb-1">
                          <span className="text-sm text-gray-700 font-medium">{cat}</span>
                          <span className="text-sm font-bold text-gray-900">{count}</span>
                        </div>
                        <div className="w-full bg-gray-100 rounded-full h-2">
                          <div className="h-2 rounded-full bg-gradient-to-r from-emerald-500 to-teal-500 transition-all"
                            style={{ width: `${(count / max) * 100}%` }} />
                        </div>
                      </div>
                    ))}
                  </div>
                );
              })()}
            </div>

            {/* Food safety breakdown */}
            <div className="card p-5">
              <h3 className="font-bold text-gray-900 mb-4">🔬 Food Safety Analysis Results</h3>
              <div className="grid grid-cols-3 gap-3">
                {[
                  { status: 'safe',         label: '🟢 Safe',         color: 'bg-emerald-50 border-emerald-200 text-emerald-700' },
                  { status: 'consume_soon', label: '🟡 Consume Soon', color: 'bg-amber-50 border-amber-200 text-amber-700' },
                  { status: 'risky',        label: '🔴 Risky',        color: 'bg-red-50 border-red-200 text-red-700' },
                ].map(s => (
                  <div key={s.status} className={`rounded-xl border p-4 text-center ${s.color}`}>
                    <p className="text-3xl font-black">{donations.filter(d => d.foodSafetyStatus === s.status).length}</p>
                    <p className="text-xs font-bold mt-1">{s.label}</p>
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
