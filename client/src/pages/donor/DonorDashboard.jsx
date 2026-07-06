import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiPlus, FiPackage, FiClock, FiCheckCircle, FiTruck, FiX, FiCamera } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { donationsAPI, deliveriesAPI, uploadFoodImage } from '../../services/api';
import AppShell, { useRoleConfig } from '../../components/AppShell';
import { ImpactStats, FoodSafetyBadge } from '../../components/ImpactStats';
import toast from 'react-hot-toast';

const CATS = ['Cooked Food','Raw Ingredients','Packaged Food','Fruits & Vegetables','Dairy Products','Beverages','Bakery Items','Other'];
const UNITS = ['kg','g','liters','pieces','boxes','plates'];

const STATUS_BADGE = {
  available: 'badge-green',
  accepted:  'badge-blue',
  picked:    'badge-yellow',
  in_transit:'badge-orange',
  delivered: 'badge-purple',
  cancelled: 'badge-red',
  expired:   'badge-gray',
};

const STEPS = ['accepted','picked','in_transit','delivered'];
const STEP_LABELS = { accepted:'Accepted', picked:'Picked Up', in_transit:'In Transit', delivered:'Delivered' };

function ProgressTracker({ delivery }) {
  if (!delivery) return (
    <div className="mt-3 pt-3 border-t border-gray-100">
      <p className="text-xs text-gray-400">Waiting for NGO to accept…</p>
    </div>
  );
  const cur = STEPS.indexOf(delivery.deliveryStatus);
  return (
    <div className="mt-3 pt-3 border-t border-gray-100">
      <div className="flex items-center gap-1 mb-2">
        {STEPS.map((s, i) => (
          <div key={s} className={`progress-step ${i < cur ? 'done' : i === cur ? 'active' : 'todo'}`} />
        ))}
      </div>
      <div className="flex justify-between mb-1">
        {STEPS.map((s, i) => (
          <span key={s} className={`text-[10px] font-medium ${i <= cur ? 'text-emerald-600' : 'text-gray-300'}`}>
            {STEP_LABELS[s]}
          </span>
        ))}
      </div>
      {delivery.volunteerId && (
        <p className="text-xs text-gray-500 mt-1">🚴 <span className="font-medium text-gray-700">{delivery.volunteerId.name}</span> is handling this</p>
      )}
    </div>
  );
}

const defaultForm = (user) => ({
  foodName: '', category: 'Cooked Food', description: '',
  quantity: { amount: '', unit: 'kg' },
  location: { address: '', city: user?.location?.city || '' },
  expiryTime: '', estimatedMeals: '',
  safetyChecklist: { freshlyCooked: true, properlyStored: true, noContamination: true },
  foodImageUrl: ''
});

export default function DonorDashboard() {
  const { user } = useAuth();
  const { emitNewDonation } = useSocket();
  const config = useRoleConfig('donor');
  const [tab, setTab] = useState('dashboard');
  const [donations, setDonations] = useState([]);
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showForm, setShowForm] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [form, setForm] = useState(defaultForm(user));
  const [imagePreview, setImagePreview] = useState(null);
  const [uploadingImg, setUploadingImg] = useState(false);
  const [lastSafety, setLastSafety] = useState(null);
  const fileRef = useRef();

  const loadAll = useCallback(async () => {
    try {
      const [dRes, delRes] = await Promise.all([
        donationsAPI.getMyDonations(),
        deliveriesAPI.getDeliveries(),
      ]);
      setDonations(dRes.data.data.donations);
      setDeliveries(delRes.data.data.deliveries);
    } catch { toast.error('Failed to load data'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadAll();
    const t = setInterval(loadAll, 15000);
    return () => clearInterval(t);
  }, [loadAll]);

  const deliveryFor = (id) => deliveries.find(d => (d.donationId?._id || d.donationId) === id);

  const handleImageChange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setImagePreview(URL.createObjectURL(file));
    setUploadingImg(true);
    try {
      const url = await uploadFoodImage(file);
      setForm(p => ({ ...p, foodImageUrl: url }));
      toast.success('Photo uploaded!');
    } catch {
      toast.error('Photo upload failed');
      setImagePreview(null);
    } finally { setUploadingImg(false); }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await donationsAPI.createDonation(form);
      const nd = res.data.data.donation;
      setDonations(p => [nd, ...p]);
      emitNewDonation(nd);
      setLastSafety({ status: nd.foodSafetyStatus, score: nd.foodSafetyScore, notes: nd.foodSafetyNotes });
      toast.success('🎉 Donation posted! NGOs notified.');
      setShowForm(false);
      setForm(defaultForm(user));
      setImagePreview(null);
      setTab('dashboard');
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to post donation');
    } finally { setSubmitting(false); }
  };

  const stats = [
    { label: 'Total Posted',  value: donations.length,                                                                    icon: FiPackage,     gradient: config.statColors[0] },
    { label: 'Available',     value: donations.filter(d => d.status === 'available').length,                              icon: FiClock,       gradient: config.statColors[1] },
    { label: 'In Progress',   value: donations.filter(d => ['accepted','picked','in_transit'].includes(d.status)).length, icon: FiTruck,       gradient: config.statColors[2] },
    { label: 'Delivered',     value: donations.filter(d => d.status === 'delivered').length,                              icon: FiCheckCircle, gradient: config.statColors[3] },
  ];

  const pageTitle = tab === 'dashboard' ? 'Dashboard' : 'My Donations';
  const actions = (
    <button onClick={() => setShowForm(true)} className="btn-primary">
      <FiPlus className="w-4 h-4" /> Post Donation
    </button>
  );

  return (
    <AppShell activeTab={tab} onTabChange={setTab} pageTitle={pageTitle} actions={actions}>
      <AnimatePresence mode="wait">
        {tab === 'dashboard' && (
          <motion.div key="dash" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Good day, {user?.organizationName || user?.name}! 👋</h2>
              <p className="text-gray-500 text-sm mt-1">Here's what's happening with your donations today.</p>
            </div>

            {/* Last food safety result */}
            {lastSafety && (
              <div className="mb-6">
                <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-2">🔬 Last Food Safety Check</p>
                <FoodSafetyBadge status={lastSafety.status} score={lastSafety.score} notes={lastSafety.notes} />
              </div>
            )}

            {/* Impact stats */}
            <ImpactStats donations={donations} />

            {/* Stats */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {stats.map((s, i) => (
                <motion.div key={s.label} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: i * 0.07 }}
                  className={`stat-card bg-gradient-to-br ${s.gradient} text-white`}>
                  <div className="stat-icon bg-white/20">
                    <s.icon className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <p className="text-2xl font-black text-white">{s.value}</p>
                    <p className="text-xs text-white/80 mt-0.5">{s.label}</p>
                  </div>
                </motion.div>
              ))}
            </div>

            {/* Recent donations */}
            <div className="card">
              <div className="flex items-center justify-between px-5 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">Recent Donations</h3>
                <button onClick={() => setTab('donations')} className="text-xs text-emerald-600 font-medium hover:underline">View all</button>
              </div>
              {loading ? (
                <div className="flex justify-center py-10"><div className="loading-spinner-lg" /></div>
              ) : donations.length === 0 ? (
                <div className="flex flex-col items-center py-12 text-gray-400">
                  <FiPackage className="w-10 h-10 mb-3 text-gray-200" />
                  <p className="text-sm">No donations yet</p>
                  <button onClick={() => setShowForm(true)} className="btn-primary mt-4 text-xs">Post your first donation</button>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {donations.slice(0, 5).map(d => {
                    const delivery = deliveryFor(d._id);
                    return (
                      <div key={d._id} className="px-5 py-4">
                        <div className="flex items-start justify-between gap-3">
                          {d.foodImageUrl && (
                            <img src={d.foodImageUrl} alt={d.foodName} className="w-12 h-12 rounded-xl object-cover shrink-0 border border-gray-100" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <p className="font-semibold text-gray-900 text-sm truncate">{d.foodName}</p>
                              <span className={STATUS_BADGE[d.status]}>{d.status}</span>
                              {d.foodSafetyStatus && d.foodSafetyStatus !== 'unchecked' && (
                                <span className={`badge ${d.foodSafetyStatus === 'safe' ? 'badge-green' : d.foodSafetyStatus === 'consume_soon' ? 'badge-yellow' : 'badge-red'}`}>
                                  {d.foodSafetyStatus === 'safe' ? '🟢 Safe' : d.foodSafetyStatus === 'consume_soon' ? '🟡 Soon' : '🔴 Risky'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">{d.quantity.amount} {d.quantity.unit} · {d.location.city} · {d.category}</p>
                            {d.assignedNGO && <p className="text-xs text-blue-600 mt-0.5">🤝 {d.assignedNGO.organizationName || d.assignedNGO.name}</p>}
                          </div>
                          <p className="text-xs text-gray-400 shrink-0">{new Date(d.createdAt).toLocaleDateString()}</p>
                        </div>
                        <ProgressTracker delivery={delivery} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}

        {tab === 'donations' && (
          <motion.div key="donations" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="card">
              <div className="px-5 py-4 border-b border-gray-100">
                <h3 className="font-semibold text-gray-900">All Donations ({donations.length})</h3>
              </div>
              {loading ? (
                <div className="flex justify-center py-10"><div className="loading-spinner-lg" /></div>
              ) : donations.length === 0 ? (
                <div className="flex flex-col items-center py-12 text-gray-400">
                  <FiPackage className="w-10 h-10 mb-3 text-gray-200" />
                  <p className="text-sm">No donations yet</p>
                </div>
              ) : (
                <div className="divide-y divide-gray-50">
                  {donations.map(d => {
                    const delivery = deliveryFor(d._id);
                    return (
                      <div key={d._id} className="px-5 py-4">
                        <div className="flex items-start gap-3">
                          {d.foodImageUrl && (
                            <img src={d.foodImageUrl} alt={d.foodName} className="w-14 h-14 rounded-xl object-cover shrink-0 border border-gray-100" />
                          )}
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-2 mb-1 flex-wrap">
                              <p className="font-semibold text-gray-900 text-sm">{d.foodName}</p>
                              <span className={STATUS_BADGE[d.status]}>{d.status}</span>
                              {d.foodSafetyStatus && d.foodSafetyStatus !== 'unchecked' && (
                                <span className={`badge ${d.foodSafetyStatus === 'safe' ? 'badge-green' : d.foodSafetyStatus === 'consume_soon' ? 'badge-yellow' : 'badge-red'}`}>
                                  {d.foodSafetyStatus === 'safe' ? '🟢 Safe' : d.foodSafetyStatus === 'consume_soon' ? '🟡 Consume Soon' : '🔴 Risky'}
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-gray-500">{d.quantity.amount} {d.quantity.unit} · {d.location.address}, {d.location.city} · {d.category}</p>
                            <p className="text-xs text-gray-400 mt-0.5">Expires: {new Date(d.expiryTime).toLocaleString()}</p>
                            {d.assignedNGO && <p className="text-xs text-blue-600 mt-0.5">🤝 {d.assignedNGO.organizationName || d.assignedNGO.name}</p>}
                            {d.assignedVolunteer && <p className="text-xs text-emerald-600">🚴 {d.assignedVolunteer.name}</p>}
                          </div>
                          <p className="text-xs text-gray-400 shrink-0">{new Date(d.createdAt).toLocaleDateString()}</p>
                        </div>
                        <ProgressTracker delivery={delivery} />
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Post Donation Modal */}
      <AnimatePresence>
        {showForm && (
          <motion.div className="modal-overlay" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
            onClick={e => e.target === e.currentTarget && setShowForm(false)}>
            <motion.div className="modal-box" initial={{ scale: 0.95, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.95, opacity: 0 }}>
              <div className="modal-header">
                <h2 className="font-bold text-gray-900">Post a Donation</h2>
                <button onClick={() => setShowForm(false)} className="btn-ghost p-1"><FiX className="w-5 h-5" /></button>
              </div>
              <form onSubmit={handleSubmit}>
                <div className="modal-body space-y-4">

                  {/* Food photo upload */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Food Photo</label>
                    <input ref={fileRef} type="file" accept="image/*" className="hidden" onChange={handleImageChange} />
                    {imagePreview ? (
                      <div className="relative">
                        <img src={imagePreview} alt="preview" className="w-full h-40 object-cover rounded-xl border border-gray-200" />
                        {uploadingImg && (
                          <div className="absolute inset-0 bg-white/70 rounded-xl flex items-center justify-center">
                            <div className="loading-spinner-lg" />
                          </div>
                        )}
                        <button type="button"
                          onClick={() => { setImagePreview(null); setForm(p => ({ ...p, foodImageUrl: '' })); fileRef.current.value = ''; }}
                          className="absolute top-2 right-2 bg-white rounded-full p-1 shadow border border-gray-200">
                          <FiX className="w-3.5 h-3.5 text-gray-600" />
                        </button>
                        {!uploadingImg && form.foodImageUrl && (
                          <div className="absolute bottom-2 left-2 bg-emerald-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                            ✓ Uploaded
                          </div>
                        )}
                      </div>
                    ) : (
                      <button type="button" onClick={() => fileRef.current.click()}
                        className="w-full h-28 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center gap-2 text-gray-400 hover:border-emerald-400 hover:text-emerald-500 transition-colors">
                        <FiCamera className="w-7 h-7" />
                        <span className="text-xs font-medium">Upload food photo (optional)</span>
                        <span className="text-[10px] text-gray-300">System will analyze freshness & condition</span>
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Food Name *</label>
                      <input className="input-field" required placeholder="e.g. Biryani" value={form.foodName}
                        onChange={e => setForm(p => ({ ...p, foodName: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Category *</label>
                      <select className="input-field" value={form.category} onChange={e => setForm(p => ({ ...p, category: e.target.value }))}>
                        {CATS.map(c => <option key={c}>{c}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Quantity *</label>
                      <input className="input-field" type="number" min="1" required placeholder="Amount" value={form.quantity.amount}
                        onChange={e => setForm(p => ({ ...p, quantity: { ...p.quantity, amount: e.target.value } }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Unit</label>
                      <select className="input-field" value={form.quantity.unit} onChange={e => setForm(p => ({ ...p, quantity: { ...p.quantity, unit: e.target.value } }))}>
                        {UNITS.map(u => <option key={u}>{u}</option>)}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Pickup Address *</label>
                      <input className="input-field" required placeholder="Street address" value={form.location.address}
                        onChange={e => setForm(p => ({ ...p, location: { ...p.location, address: e.target.value } }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">City *</label>
                      <input className="input-field" required placeholder="City" value={form.location.city}
                        onChange={e => setForm(p => ({ ...p, location: { ...p.location, city: e.target.value } }))} />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Expiry Time *</label>
                      <input className="input-field" type="datetime-local" required value={form.expiryTime}
                        min={new Date().toISOString().slice(0, 16)}
                        onChange={e => setForm(p => ({ ...p, expiryTime: e.target.value }))} />
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Est. Meals</label>
                      <input className="input-field" type="number" min="1" placeholder="Number of meals" value={form.estimatedMeals}
                        onChange={e => setForm(p => ({ ...p, estimatedMeals: e.target.value }))} />
                    </div>
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-gray-600 mb-1.5">Description</label>
                    <textarea className="input-field" rows={2} placeholder="Any details about the food..." value={form.description}
                      onChange={e => setForm(p => ({ ...p, description: e.target.value }))} />
                  </div>

                  {/* Safety checklist */}
                  <div className="bg-emerald-50 rounded-xl p-3 border border-emerald-100">
                    <p className="text-xs font-semibold text-emerald-800 mb-2 flex items-center gap-1.5">
                      <FiCheckCircle className="w-3.5 h-3.5" /> Safety Checklist
                      <span className="ml-auto text-[10px] text-emerald-600 font-normal">System will auto-analyze after posting</span>
                    </p>
                    {[['freshlyCooked','Freshly cooked / prepared today'],['properlyStored','Properly stored'],['noContamination','No signs of contamination']].map(([k, l]) => (
                      <label key={k} className="flex items-center gap-2 mb-1.5 cursor-pointer">
                        <input type="checkbox" checked={form.safetyChecklist[k]}
                          onChange={e => setForm(p => ({ ...p, safetyChecklist: { ...p.safetyChecklist, [k]: e.target.checked } }))}
                          className="w-3.5 h-3.5 accent-emerald-600" />
                        <span className="text-xs text-emerald-700">{l}</span>
                      </label>
                    ))}
                  </div>
                </div>
                <div className="modal-footer">
                  <button type="button" onClick={() => setShowForm(false)} className="btn-secondary flex-1">Cancel</button>
                  <button type="submit" disabled={submitting || uploadingImg} className="btn-primary flex-1">
                    {submitting ? <><div className="loading-spinner" /> Posting…</> : '🔬 Post & Analyze'}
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
