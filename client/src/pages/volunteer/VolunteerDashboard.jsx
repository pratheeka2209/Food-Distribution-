import { useState, useEffect, useCallback, useRef } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiTruck, FiCheckCircle, FiPackage, FiMapPin, FiPhone, FiCamera, FiX } from 'react-icons/fi';
import { useAuth } from '../../context/AuthContext';
import { deliveriesAPI } from '../../services/api';
import AppShell, { useRoleConfig } from '../../components/AppShell';
import { ImpactStats } from '../../components/ImpactStats';
import toast from 'react-hot-toast';

const STEPS = ['pending','accepted','picked','in_transit','delivered'];
const STEP_LABELS = { pending:'Assigned', accepted:'Accepted', picked:'Picked Up', in_transit:'In Transit', delivered:'Delivered' };
const STEP_EMOJI  = { pending:'📋', accepted:'✅', picked:'📦', in_transit:'🚴', delivered:'🎉' };
const NEXT = { pending:'accepted', accepted:'picked', picked:'in_transit', in_transit:'delivered' };
const NEXT_LABEL = { pending:'Accept Delivery', accepted:'Mark Picked Up', picked:'Mark In Transit', in_transit:'Mark Delivered' };
const STATUS_BADGE = {
  pending:'badge-gray', accepted:'badge-blue', picked:'badge-yellow',
  in_transit:'badge-orange', delivered:'badge-green', failed:'badge-red',
};

// Steps that require a proof photo before advancing
const PHOTO_REQUIRED = {
  accepted: { type: 'pickup',   label: 'Pickup Photo',   hint: 'Take a photo of the food at pickup location' },
  in_transit: { type: 'delivery', label: 'Delivery Photo', hint: 'Take a photo confirming food delivered to NGO' },
};

function ProofPhotoUploader({ deliveryId, photoType, label, hint, existingUrl, onUploaded }) {
  const [preview, setPreview] = useState(existingUrl || null);
  const [uploading, setUploading] = useState(false);
  const fileRef = useRef();

  const handleFile = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    setPreview(URL.createObjectURL(file));
    setUploading(true);
    try {
      const res = await deliveriesAPI.uploadProofPhoto(deliveryId, file, photoType);
      onUploaded(res.data.data.url, photoType);
      toast.success(`${label} uploaded!`);
    } catch {
      toast.error('Photo upload failed');
      setPreview(existingUrl || null);
    } finally { setUploading(false); }
  };

  return (
    <div className="space-y-1.5">
      <p className="text-xs font-bold text-gray-600 flex items-center gap-1.5">
        <FiCamera className="w-3.5 h-3.5" /> {label}
        {preview && !uploading && <span className="text-emerald-500 font-semibold">✓ Uploaded</span>}
      </p>
      <input ref={fileRef} type="file" accept="image/*" capture="environment" className="hidden" onChange={handleFile} />
      {preview ? (
        <div className="relative">
          <img src={preview} alt={label} className="w-full h-32 object-cover rounded-xl border border-gray-200" />
          {uploading && (
            <div className="absolute inset-0 bg-white/70 rounded-xl flex items-center justify-center">
              <div className="loading-spinner-lg" />
            </div>
          )}
          {!uploading && (
            <button type="button" onClick={() => { setPreview(null); fileRef.current.value = ''; }}
              className="absolute top-2 right-2 bg-white rounded-full p-1 shadow border border-gray-200">
              <FiX className="w-3 h-3 text-gray-500" />
            </button>
          )}
        </div>
      ) : (
        <button type="button" onClick={() => fileRef.current.click()}
          className="w-full h-24 border-2 border-dashed border-gray-200 rounded-xl flex flex-col items-center justify-center gap-1.5 text-gray-400 hover:border-emerald-400 hover:text-emerald-500 transition-colors">
          <FiCamera className="w-6 h-6" />
          <span className="text-xs font-medium">{hint}</span>
        </button>
      )}
    </div>
  );
}

function DeliveryCard({ d, onUpdate, updating, onPhotoUploaded }) {
  const stepIdx = STEPS.indexOf(d.deliveryStatus);
  const next = NEXT[d.deliveryStatus];
  const photoReq = PHOTO_REQUIRED[d.deliveryStatus];

  // Check if required photo is already uploaded
  const pickupDone  = !!d.pickupPhotoUrl;
  const deliveryDone = !!d.deliveryPhotoUrl;
  const canAdvance = !photoReq || (photoReq.type === 'pickup' ? pickupDone : deliveryDone);

  return (
    <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }}
      className="card-hover p-5 flex flex-col gap-4">

      {/* Header */}
      <div className="flex items-start justify-between gap-2">
        <div>
          <h3 className="font-bold text-gray-900">{d.donationId?.foodName || 'Food Delivery'}</h3>
          <p className="text-xs text-gray-500 mt-0.5">{d.donationId?.quantity?.amount} {d.donationId?.quantity?.unit} · {d.donationId?.category}</p>
        </div>
        <span className={STATUS_BADGE[d.deliveryStatus]}>{STEP_LABELS[d.deliveryStatus]}</span>
      </div>

      {/* Progress */}
      {d.deliveryStatus !== 'failed' && (
        <div>
          <div className="flex gap-1 mb-1.5">
            {STEPS.map((s, i) => (
              <div key={s} className={`progress-step ${i < stepIdx ? 'done' : i === stepIdx ? 'active' : 'todo'}`} />
            ))}
          </div>
          <div className="flex justify-between">
            {STEPS.map((s, i) => (
              <span key={s} className={`text-[10px] font-medium ${i <= stepIdx ? 'text-emerald-600' : 'text-gray-300'}`}>
                {STEP_EMOJI[s]}
              </span>
            ))}
          </div>
        </div>
      )}

      {/* Pickup & Drop */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        <div className="bg-amber-50 border border-amber-100 rounded-xl p-3">
          <p className="text-[10px] font-bold text-amber-700 mb-1.5 flex items-center gap-1"><FiMapPin className="w-3 h-3" /> PICKUP FROM</p>
          <p className="text-sm font-semibold text-gray-800 leading-tight">{d.donationId?.donorId?.organizationName || d.donationId?.donorId?.name}</p>
          <p className="text-xs text-gray-500 mt-0.5 leading-tight">{d.pickupLocation?.address || d.donationId?.location?.address}</p>
          <p className="text-xs text-gray-500">{d.donationId?.location?.city}</p>
          {d.donationId?.donorId?.phone && (
            <a href={`tel:${d.donationId.donorId.phone}`} className="inline-flex items-center gap-1 text-xs text-blue-600 font-medium mt-1.5 hover:underline">
              <FiPhone className="w-3 h-3" /> {d.donationId.donorId.phone}
            </a>
          )}
        </div>
        <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
          <p className="text-[10px] font-bold text-emerald-700 mb-1.5 flex items-center gap-1"><FiMapPin className="w-3 h-3" /> DELIVER TO</p>
          <p className="text-sm font-semibold text-gray-800 leading-tight">{d.ngoId?.organizationName || d.ngoId?.name}</p>
          <p className="text-xs text-gray-500 mt-0.5 leading-tight">{d.dropLocation?.address || d.ngoId?.location?.address || d.ngoId?.location?.city}</p>
          {d.ngoId?.phone && (
            <a href={`tel:${d.ngoId.phone}`} className="inline-flex items-center gap-1 text-xs text-blue-600 font-medium mt-1.5 hover:underline">
              <FiPhone className="w-3 h-3" /> {d.ngoId.phone}
            </a>
          )}
        </div>
      </div>

      {d.donationId?.description && (
        <p className="text-xs text-gray-500 bg-gray-50 rounded-lg p-2.5">📝 {d.donationId.description}</p>
      )}

      {/* Proof photo upload — shown at required steps */}
      {photoReq && (
        <div className="bg-blue-50 border border-blue-100 rounded-xl p-3">
          <p className="text-xs font-bold text-blue-700 mb-2.5 flex items-center gap-1.5">
            📸 Proof Required
            <span className="font-normal text-blue-500">— upload before proceeding</span>
          </p>
          <ProofPhotoUploader
            deliveryId={d._id}
            photoType={photoReq.type}
            label={photoReq.label}
            hint={photoReq.hint}
            existingUrl={photoReq.type === 'pickup' ? d.pickupPhotoUrl : d.deliveryPhotoUrl}
            onUploaded={(url, type) => onPhotoUploaded(d._id, url, type)}
          />
        </div>
      )}

      {/* Proof photos display (completed steps) */}
      {(d.pickupPhotoUrl || d.deliveryPhotoUrl) && !photoReq && (
        <div className="space-y-2">
          <p className="text-xs font-bold text-gray-500 uppercase tracking-wider">📸 Delivery Proof</p>
          <div className="grid grid-cols-2 gap-2">
            {d.pickupPhotoUrl && (
              <div>
                <p className="text-[10px] font-semibold text-amber-600 mb-1">📦 Pickup</p>
                <img src={d.pickupPhotoUrl} alt="Pickup proof" className="w-full h-24 object-cover rounded-xl border border-amber-100" />
              </div>
            )}
            {d.deliveryPhotoUrl && (
              <div>
                <p className="text-[10px] font-semibold text-emerald-600 mb-1">✅ Delivery</p>
                <img src={d.deliveryPhotoUrl} alt="Delivery proof" className="w-full h-24 object-cover rounded-xl border border-emerald-100" />
              </div>
            )}
          </div>
        </div>
      )}

      {/* Action button */}
      {next && (
        <button onClick={() => onUpdate(d, next)} disabled={updating === d._id || !canAdvance}
          className={`btn-primary w-full btn-lg ${!canAdvance ? 'opacity-50 cursor-not-allowed' : ''}`}
          title={!canAdvance ? 'Upload proof photo first' : ''}>
          {updating === d._id
            ? <><div className="loading-spinner" /> Updating…</>
            : !canAdvance
              ? <><FiCamera className="w-4 h-4" /> Upload photo to continue</>
              : <>{STEP_EMOJI[next]} {NEXT_LABEL[d.deliveryStatus]}</>
          }
        </button>
      )}

      {d.deliveryStatus === 'delivered' && (
        <div className="bg-emerald-50 border border-emerald-200 rounded-xl p-3 text-center text-emerald-700 font-semibold text-sm">
          🎉 Delivered! +10 points earned
        </div>
      )}
      {d.deliveryStatus === 'failed' && (
        <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-center text-red-600 font-semibold text-sm">
          ❌ Delivery failed
        </div>
      )}
    </motion.div>
  );
}

export default function VolunteerDashboard() {
  const { user } = useAuth();
  const config = useRoleConfig('volunteer');
  const [tab, setTab] = useState('dashboard');
  const [deliveries, setDeliveries] = useState([]);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(null);

  const loadDeliveries = useCallback(async () => {
    try {
      const res = await deliveriesAPI.getDeliveries();
      setDeliveries(res.data.data.deliveries);
    } catch { toast.error('Failed to load deliveries'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => {
    loadDeliveries();
    const t = setInterval(loadDeliveries, 10000);
    return () => clearInterval(t);
  }, [loadDeliveries]);

  const handleUpdate = async (delivery, nextStatus) => {
    setUpdating(delivery._id);
    try {
      await deliveriesAPI.updateDeliveryStatus(delivery._id, { status: nextStatus });
      setDeliveries(prev => prev.map(d => d._id === delivery._id ? { ...d, deliveryStatus: nextStatus } : d));
      toast.success(`${STEP_EMOJI[nextStatus]} ${STEP_LABELS[nextStatus]}!`);
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update');
    } finally { setUpdating(null); }
  };

  // Update local state when a proof photo is uploaded
  const handlePhotoUploaded = (deliveryId, url, type) => {
    setDeliveries(prev => prev.map(d => {
      if (d._id !== deliveryId) return d;
      return type === 'pickup' ? { ...d, pickupPhotoUrl: url } : { ...d, deliveryPhotoUrl: url };
    }));
  };

  const active    = deliveries.filter(d => !['delivered','failed'].includes(d.deliveryStatus));
  const completed = deliveries.filter(d => ['delivered','failed'].includes(d.deliveryStatus));

  const stats = [
    { label: 'Total',     value: deliveries.length,                                                   gradient: config.statColors[0], icon: FiTruck },
    { label: 'Active',    value: active.length,                                                        gradient: config.statColors[1], icon: FiMapPin },
    { label: 'Completed', value: completed.filter(d => d.deliveryStatus === 'delivered').length,       gradient: config.statColors[2], icon: FiCheckCircle },
    { label: 'Points',    value: completed.filter(d => d.deliveryStatus === 'delivered').length * 10,  gradient: config.statColors[3], icon: FiPackage },
  ];

  const pageTitles = { dashboard: 'Dashboard', active: 'Active Deliveries', completed: 'Completed' };

  const cardProps = { onUpdate: handleUpdate, updating, onPhotoUploaded: handlePhotoUploaded };

  return (
    <AppShell activeTab={tab} onTabChange={setTab} pageTitle={pageTitles[tab] || 'Dashboard'}>
      <AnimatePresence mode="wait">

        {/* Dashboard */}
        {tab === 'dashboard' && (
          <motion.div key="dash" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            <div className="mb-6">
              <h2 className="text-2xl font-bold text-gray-900">Welcome, {user?.name}! 👋</h2>
              <p className="text-gray-500 text-sm mt-1">Your deliveries update every 10 seconds automatically.</p>
            </div>

            <ImpactStats donations={completed
              .filter(d => d.deliveryStatus === 'delivered')
              .map(d => ({ status: 'delivered', estimatedMeals: d.donationId?.estimatedMeals || 0, quantity: d.donationId?.quantity }))
            } />

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
              {stats.map((s, i) => (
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

            {active.length === 0 ? (
              <div className="card flex flex-col items-center py-16 text-gray-400">
                <FiTruck className="w-12 h-12 mb-3 text-gray-200" />
                <p className="font-medium">No active deliveries</p>
                <p className="text-sm mt-1">An NGO will assign a delivery to you. This page auto-refreshes.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {active.map(d => <DeliveryCard key={d._id} d={d} {...cardProps} />)}
              </div>
            )}
          </motion.div>
        )}

        {/* Active */}
        {tab === 'active' && (
          <motion.div key="active" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {loading ? <div className="flex justify-center py-16"><div className="loading-spinner-lg" /></div>
              : active.length === 0
                ? <div className="card flex flex-col items-center py-16 text-gray-400">
                    <FiTruck className="w-12 h-12 mb-3 text-gray-200" />
                    <p>No active deliveries. Waiting for NGO assignment.</p>
                  </div>
                : <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {active.map(d => <DeliveryCard key={d._id} d={d} {...cardProps} />)}
                  </div>
            }
          </motion.div>
        )}

        {/* Completed */}
        {tab === 'completed' && (
          <motion.div key="completed" initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} exit={{ opacity: 0 }}>
            {loading ? <div className="flex justify-center py-16"><div className="loading-spinner-lg" /></div>
              : completed.length === 0
                ? <div className="card flex flex-col items-center py-16 text-gray-400">
                    <FiCheckCircle className="w-12 h-12 mb-3 text-gray-200" />
                    <p>No completed deliveries yet</p>
                  </div>
                : <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                    {completed.map(d => <DeliveryCard key={d._id} d={d} {...cardProps} />)}
                  </div>
            }
          </motion.div>
        )}
      </AnimatePresence>
    </AppShell>
  );
}
