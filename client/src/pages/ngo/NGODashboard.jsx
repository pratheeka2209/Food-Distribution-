import { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPackage, FiCheckCircle, FiTruck, FiX, FiRefreshCw, FiAlertCircle, FiZap } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { donationsAPI, deliveriesAPI, api } from '../../services/api';
import AppShell, { useRoleConfig } from '../../components/AppShell';
import { ImpactStats, FoodSafetyBadge } from '../../components/ImpactStats';
import toast from 'react-hot-toast';

const STEPS = ['accepted','picked','in_transit','delivered'];
const STEP_LABELS = { accepted:'Accepted', picked:'Picked Up', in_transit:'In Transit', delivered:'Delivered' };
const STATUS_BADGE = {
  available:'badge-green', accepted:'badge-blue', picked:'badge-yellow',
  in_transit:'badge-orange', delivered:'badge-purple', cancelled:'badge-red',
};
const DEL_BADGE = {
  pending:'badge-gray', accepted:'badge-blue', picked:'badge-yellow',
  in_transit:'badge-orange', delivered:'badge-green', failed:'badge-red',
};

// Urgency score color
const urgencyColor = (score) => {
  if (score >= 80) return 'text-red-600 bg-red-50 border-red-200';
  if (score >= 50) return 'text-amber-600 bg-amber-50 border-amber-200';
  return 'text-emerald-600 bg-emerald-50 border-emerald-200';
};

const NGO_TYPE_LABEL = { orphanage: '🏠 Orphanage', shelter: '🏕️ Shelter', disaster_zone: '🚨 Disaster Zone', general: '🤝 General' };
const STOCK_LABEL    = { critical: '🔴 Critical', low: '🟡 Low', medium: '🟢 Medium', high: '🔵 High' };

function ProgressBar({ status }) {
  const cur = STEPS.indexOf(status);
  if (cur < 0) return null;
  return (
    <div className="mt-3">
      <div className="flex gap-1 mb-1">
        {STEPS.map((s, i) => (
          <div key={s} className={`progress-step ${i < cur ? 'done' : i === cur ? 'active' : 'todo'}`} />
        ))}
      </div>
      <div className="flex justify-between">
        {STEPS.map((s, i) => (
          <span key={s} className={`text-[10px] font-medium ${i <= cur ? 'text-emerald-600' : 'text-gray-300'}`}>{STEP_LABELS[s]}</span>
        ))}
      </div>
    </div>
  );
}

export default function NGODashboard() {
  const { user } = useAuth();
  const config = useRoleConfig('ngo');
  const [tab, setTab] = useState('dashboard');
  const [available, setAvailable] = useState([]);
  const [myDonations, setMyDonations] = useState([]);
  const [myDeliveries, setMyDeliveries] = useState([]);
  const [volunteers, setVolunteers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(null);
  const [selectedVol, setSelectedVol] = useState('');
  const [assigning, setAssigning] = useState(false);
  const [accepting, setAccepting] = useState(null);

  const loadAll = useCallback(async () => {
    try {
      const [avRes, myRes, delRes, volRes] = await Promise.all([
        donationsAPI.getDonations({ status: 'available', limit: 50, sortBy: 'urgency' }),
        donationsAPI.getMyAcceptedDonations(),
        deliveriesAPI.getDeliveries(),
        api.get('/auth/volunteers'),
      ]);
      setAvailable(avRes.data.data.donations);
      setMyDonations(myRes.data.data.donations);
      setMyDeliveries(delRes.data.data.deliveries);
      setVolunteers(volRes.data.data.volunteers || []);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadAll();
    const t = setInterval(loadAll, 15000);
    return () => clearInterval(t);
  }, [loadAll]);

  const deliveryMap = {};
  myDeliveries.forEach(d => { const k = d.donationId?._id || d.donationId; if (k) deliveryMap[k] = d; });

  const handleAccept = async (donation) => {
    setAccepting(donation._id);
    try {
      await donationsAPI.claimDonation(donation._id);
      toast.success(`✅ Claimed! Urgency score calculated.`);
      loadAll();
      setTab('accepted');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to claim');
    } finally { setAccepting(null); }
  };

  const handleAssign = async (e) => {
    e.preventDefault();
    if (!selectedVol) { toast.error('Select a volunteer'); return; }
    setAssigning(true);
    try {
      await deliveriesAPI.createDelivery({ donationId: showModal._id, volunteerId: selectedVol, specialInstructions: '' });
      toast.success('Volunteer assigned!');
      setShowModal(null); setSelectedVol('');
      loadAll(); setTab('deliveries');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to assign');
    } finally { setAssigning(false); }
  };

  const stats = [
    { label: 'Available',  value: available.length,   gradient: config.statColors[0], icon: FiPackage },
    { label: 'Accepted',   value: myDonations.length,  gradient: config.statColors[1], icon: FiCheckCircle },
    { label: 'Deliveries', value: myDeliveries.length, gradient: config.statColors[2], icon: FiTruck },
    { label: 'Delivered',  value: myDeliveries.filter(d => d.deliveryStatus === 'delivered').length, gradient: config.statColors[3], icon: FiCheckCircle },
  ];

  const pageTitles = { dashboard: 'Dashboard', available: 'Available Donations', accepted: 'Accepted Donations', deliveries: 'Deliveries' };
  const actions = <button onClick={loadAll} className="btn-ghost p-2" title="Refresh"><FiRefreshCw className="w-4 h-4" /></button>;

  return (
    <AppShell activeTab={tab} onTabChange={setTab} pageTitle={pageTitles[tab] || 'Dashboard'} actions={actions}>
      <AnimatePresence mode="wait">

        {/* Dashboard overview */}
        {tab === 'dashboard' && (
          <motion.div key="dash" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-4">
              <h2 className="text-2xl font-bold text-gray-900">Welcome, {user?.organizationName || user?.name}! 👋</h2>
              <div className="flex items-center gap-3 mt-1">
                <p className="text-gray-500 text-sm">Accept donations and coordinate deliveries.</p>
                {user?.ngoType && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-700">{NGO_TYPE_LABEL[user.ngoType]}</span>}
                {user?.stockLevel && <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-gray-100 text-gray-600">{STOCK_LABEL[user.stockLevel]}</span>}
              </div>
            </div>

            {/* Impact stats */}
            <ImpactStats donations={myDonations} />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {stats.map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                  className={`stat-card bg-gradient-to-br ${s.gradient} text-white cursor-pointer hover:scale-105 transition-transform`}
                  onClick={() => setTab(['available','accepted','deliveries','deliveries'][i])}>
                  <div className="stat-icon bg-white/20"><s.icon className="w-5 h-5 text-white" /></div>
                  <div>
                    <p className="text-2xl font-black text-white">{s.value}</p>
                    <p className="text-xs text-white/80 mt-0.5">{s.label}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Quick: available donations sorted by urgency */}
            <div className="card mb-4">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">🔥 Urgent Donations</h3>
                <button onClick={() => setTab('available')} className="text-xs text-emerald-600 font-medium hover:underline">View all</button>
              </div>
              {loading ? <div className="flex justify-center py-8"><div className="loading-spinner-lg" /></div>
                : available.length === 0
                  ? <p className="text-center text-gray-400 text-sm py-8">No available donations right now</p>
                  : <div className="divide-y divide-gray-50">
                    {available.slice(0, 3).map(d => (
                      <div key={d._id} className="flex items-center justify-between px-5 py-3 gap-3">
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap">
                            <p className="font-medium text-gray-900 text-sm truncate">{d.foodName}</p>
                            {d.urgencyScore > 0 && (
                              <span className={`text-[10px] font-bold px-1.5 py-0.5 rounded-full border ${urgencyColor(d.urgencyScore)}`}>
                                ⚡ {d.urgencyScore}pts
                              </span>
                            )}
                            {d.foodSafetyStatus && d.foodSafetyStatus !== 'unchecked' && (
                              <span className={`badge ${d.foodSafetyStatus === 'safe' ? 'badge-green' : d.foodSafetyStatus === 'consume_soon' ? 'badge-yellow' : 'badge-red'}`}>
                                {d.foodSafetyStatus === 'safe' ? '🟢' : d.foodSafetyStatus === 'consume_soon' ? '🟡' : '🔴'}
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-gray-500">{d.quantity.amount} {d.quantity.unit} · {d.location.city}</p>
                        </div>
                        <button onClick={() => handleAccept(d)} disabled={accepting === d._id} className="btn-primary text-xs py-1.5 px-3 shrink-0">
                          {accepting === d._id ? <div className="loading-spinner w-3 h-3" /> : 'Claim'}
                        </button>
                      </div>
                    ))}
                  </div>
              }
            </div>

            {/* Quick: active deliveries */}
            <div className="card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">Active Deliveries</h3>
                <button onClick={() => setTab('deliveries')} className="text-xs text-emerald-600 font-medium hover:underline">View all</button>
              </div>
              {myDeliveries.filter(d => d.deliveryStatus !== 'delivered').length === 0
                ? <p className="text-center text-gray-400 text-sm py-8">No active deliveries</p>
                : <div className="divide-y divide-gray-50">
                  {myDeliveries.filter(d => d.deliveryStatus !== 'delivered').slice(0, 3).map(d => (
                    <div key={d._id} className="px-5 py-3">
                      <div className="flex items-center justify-between mb-1">
                        <p className="font-medium text-gray-900 text-sm">{d.donationId?.foodName}</p>
                        <span className={DEL_BADGE[d.deliveryStatus]}>{d.deliveryStatus?.replace('_',' ')}</span>
                      </div>
                      <p className="text-xs text-gray-500">🚴 {d.volunteerId?.name || '—'}</p>
                      <ProgressBar status={d.deliveryStatus} />
                    </div>
                  ))}
                </div>
              }
            </div>
          </motion.div>
        )}

        {/* Available donations — smart auction view */}
        {tab === 'available' && (
          <motion.div key="available" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-4 bg-gradient-to-r from-emerald-50 to-teal-50 border border-emerald-100 rounded-2xl p-4">
              <p className="text-sm font-bold text-emerald-800 flex items-center gap-2">
                <FiZap className="w-4 h-4" /> Smart Auction Mode
              </p>
              <p className="text-xs text-emerald-600 mt-0.5">Donations sorted by urgency score. Higher score = more critical need. Your NGO type ({NGO_TYPE_LABEL[user?.ngoType] || 'General'}) affects your priority.</p>
            </div>
            {loading ? <div className="flex justify-center py-16"><div className="loading-spinner-lg" /></div>
              : available.length === 0
                ? <div className="card flex flex-col items-center py-16 text-gray-400">
                    <FiPackage className="w-12 h-12 mb-3 text-gray-200" />
                    <p>No available donations right now</p>
                  </div>
                : <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                  {available.map((d, idx) => (
                    <motion.div key={d._id} initial={{ opacity: 0, scale: 0.97 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: idx * 0.04 }}
                      className="card-hover p-5 flex flex-col gap-3">
                      {/* Food image */}
                      {d.foodImageUrl && (
                        <img src={d.foodImageUrl} alt={d.foodName} className="w-full h-32 object-cover rounded-xl border border-gray-100" />
                      )}
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="font-bold text-gray-900">{d.foodName}</h3>
                        <div className="flex flex-col items-end gap-1 shrink-0">
                          <span className="badge-green">Available</span>
                          {d.urgencyScore > 0 && (
                            <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full border ${urgencyColor(d.urgencyScore)}`}>
                              ⚡ Score: {d.urgencyScore}
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Food safety */}
                      {d.foodSafetyStatus && d.foodSafetyStatus !== 'unchecked' && (
                        <FoodSafetyBadge status={d.foodSafetyStatus} score={d.foodSafetyScore} notes={d.foodSafetyNotes} />
                      )}

                      <div className="space-y-1 text-sm text-gray-500">
                        <p>📦 {d.quantity.amount} {d.quantity.unit} · {d.category}</p>
                        <p>📍 {d.location.address}, {d.location.city}</p>
                        <p>🏢 {d.donorId?.organizationName || d.donorId?.name}</p>
                        <p className="text-orange-600 font-medium">⏰ {new Date(d.expiryTime).toLocaleString()}</p>
                        {d.estimatedMeals > 0 && <p className="text-emerald-600 font-medium">🍛 ~{d.estimatedMeals} meals</p>}
                      </div>
                      {d.description && <p className="text-xs text-gray-400 line-clamp-2 bg-gray-50 rounded-lg p-2">{d.description}</p>}
                      <button onClick={() => handleAccept(d)} disabled={accepting === d._id} className="btn-primary w-full mt-auto">
                        {accepting === d._id
                          ? <><div className="loading-spinner" /> Claiming…</>
                          : <><FiZap className="w-4 h-4" /> Claim Donation</>
                        }
                      </button>
                    </motion.div>
                  ))}
                </div>
            }
          </motion.div>
        )}

        {/* Accepted donations */}
        {tab === 'accepted' && (
          <motion.div key="accepted" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="card">
              {loading ? <div className="flex justify-center py-10"><div className="loading-spinner-lg" /></div>
                : myDonations.length === 0
                  ? <div className="flex flex-col items-center py-16 text-gray-400">
                      <FiCheckCircle className="w-12 h-12 mb-3 text-gray-200" />
                      <p className="text-sm">No accepted donations yet</p>
                    </div>
                  : <div className="divide-y divide-gray-50">
                    {myDonations.map(d => {
                      const delivery = deliveryMap[d._id];
                      return (
                        <div key={d._id} className="px-5 py-4">
                          <div className="flex items-start justify-between gap-3">
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center gap-2 mb-1 flex-wrap">
                                <p className="font-semibold text-gray-900 text-sm">{d.foodName}</p>
                                <span className={STATUS_BADGE[d.status] || 'badge-gray'}>{d.status}</span>
                                {d.foodSafetyStatus && d.foodSafetyStatus !== 'unchecked' && (
                                  <span className={`badge ${d.foodSafetyStatus === 'safe' ? 'badge-green' : d.foodSafetyStatus === 'consume_soon' ? 'badge-yellow' : 'badge-red'}`}>
                                    {d.foodSafetyStatus === 'safe' ? '🟢 Safe' : d.foodSafetyStatus === 'consume_soon' ? '🟡 Soon' : '🔴 Risky'}
                                  </span>
                                )}
                              </div>
                              <p className="text-xs text-gray-500">{d.quantity.amount} {d.quantity.unit} · {d.location.city}</p>
                              <p className="text-xs text-gray-500">🏢 {d.donorId?.organizationName || d.donorId?.name} · 📞 {d.donorId?.phone}</p>
                              {delivery
                                ? <p className="text-xs text-emerald-600 mt-1">🚴 {delivery.volunteerId?.name}</p>
                                : <p className="text-xs text-orange-500 mt-1 flex items-center gap-1"><FiAlertCircle className="w-3 h-3" /> No volunteer assigned</p>
                              }
                              {delivery && <ProgressBar status={delivery.deliveryStatus} />}
                            </div>
                            {!delivery && d.status === 'accepted' && (
                              <button onClick={() => setShowModal(d)} className="btn-primary text-xs py-1.5 px-3 shrink-0">
                                <FiTruck className="w-3.5 h-3.5" /> Assign
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
              }
            </div>
          </motion.div>
        )}

        {/* Deliveries */}
        {tab === 'deliveries' && (
          <motion.div key="deliveries" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="card">
              {loading ? <div className="flex justify-center py-10"><div className="loading-spinner-lg" /></div>
                : myDeliveries.length === 0
                  ? <div className="flex flex-col items-center py-16 text-gray-400">
                      <FiTruck className="w-12 h-12 mb-3 text-gray-200" />
                      <p className="text-sm">No deliveries yet</p>
                    </div>
                  : <div className="divide-y divide-gray-50">
                    {myDeliveries.map(d => (
                      <div key={d._id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3 mb-2">
                          <div>
                            <p className="font-semibold text-gray-900 text-sm">{d.donationId?.foodName}</p>
                            <p className="text-xs text-gray-500">{d.donationId?.quantity?.amount} {d.donationId?.quantity?.unit}</p>
                          </div>
                          <span className={DEL_BADGE[d.deliveryStatus] || 'badge-gray'}>{d.deliveryStatus?.replace('_',' ')}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs text-gray-500 mb-2">
                          <div className="bg-amber-50 rounded-lg p-2">
                            <p className="font-semibold text-amber-700 mb-0.5">PICKUP</p>
                            <p>{d.pickupLocation?.address}</p>
                            <p>{d.donationId?.donorId?.organizationName || d.donationId?.donorId?.name}</p>
                          </div>
                          <div className="bg-emerald-50 rounded-lg p-2">
                            <p className="font-semibold text-emerald-700 mb-0.5">VOLUNTEER</p>
                            <p className="font-medium text-gray-700">{d.volunteerId?.name || '—'}</p>
                            <p>{d.volunteerId?.phone || ''}</p>
                          </div>
                        </div>
                        <ProgressBar status={d.deliveryStatus} />
                      </div>
                    ))}
                  </div>
              }
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Assign Volunteer Modal */}
      <AnimatePresence>
        {showModal && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={e => e.target === e.currentTarget && setShowModal(null)}>
            <motion.div className="modal-box" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}>
              <div className="modal-header">
                <h2 className="font-bold text-gray-900">Assign Volunteer</h2>
                <button onClick={() => setShowModal(null)} className="btn-ghost p-1"><FiX className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleAssign}>
                <div className="modal-body space-y-4">
                  <div className="bg-gray-50 rounded-xl p-3 text-sm">
                    <p className="font-semibold text-gray-900">{showModal.foodName}</p>
                    <p className="text-gray-500 text-xs mt-0.5">{showModal.quantity.amount} {showModal.quantity.unit} · {showModal.location.address}, {showModal.location.city}</p>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Select Volunteer *</label>
                    {volunteers.length === 0
                      ? <div className="bg-orange-50 border border-orange-200 rounded-xl p-3 text-sm text-orange-700 flex items-center gap-2">
                          <FiAlertCircle className="w-4 h-4 shrink-0" />
                          No volunteers registered yet.
                        </div>
                      : <select className="input-field" value={selectedVol} onChange={e => setSelectedVol(e.target.value)} required>
                          <option value="">— Choose a volunteer —</option>
                          {volunteers.map(v => (
                            <option key={v._id} value={v._id}>{v.name} · {v.location?.city || 'Unknown'} · {v.phone}</option>
                          ))}
                        </select>
                    }
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" onClick={() => setShowModal(null)} className="btn-secondary flex-1">Cancel</button>
                  <button type="submit" disabled={assigning || volunteers.length === 0} className="btn-primary flex-1">
                    {assigning ? <><div className="loading-spinner" /> Assigning…</> : <><FiTruck className="w-4 h-4" /> Assign & Notify</>}
                  </button>
                </div>
              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
