import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { motion, AnimatePresence } from 'framer-motion';
import { useAuth } from '../context/AuthContext';
import toast from 'react-hot-toast';

const ROLES = [
  { value: 'donor',     label: 'Donor',     emoji: '🍱', desc: 'Restaurant or individual with surplus food' },
  { value: 'ngo',       label: 'NGO',        emoji: '🤝', desc: 'Non-profit serving communities' },
  { value: 'volunteer', label: 'Volunteer',  emoji: '🚴', desc: 'Help with food pickup & delivery' },
];

const ROLE_COLORS = {
  donor:     { border: 'border-blue-400',    bg: 'bg-blue-50',    ring: 'ring-blue-300',    text: 'text-blue-700' },
  ngo:       { border: 'border-emerald-400', bg: 'bg-emerald-50', ring: 'ring-emerald-300', text: 'text-emerald-700' },
  volunteer: { border: 'border-purple-400',  bg: 'bg-purple-50',  ring: 'ring-purple-300',  text: 'text-purple-700' },
};

const NGO_TYPES = [
  { value: 'orphanage',    label: '🏠 Orphanage',    desc: 'Highest priority' },
  { value: 'disaster_zone',label: '🚨 Disaster Zone', desc: 'Highest priority' },
  { value: 'shelter',      label: '🏕️ Shelter',       desc: 'High priority' },
  { value: 'general',      label: '🤝 General NGO',   desc: 'Standard priority' },
];

const STOCK_LEVELS = [
  { value: 'critical', label: '🔴 Critical — Need food urgently' },
  { value: 'low',      label: '🟡 Low — Running short' },
  { value: 'medium',   label: '🟢 Medium — Adequate stock' },
  { value: 'high',     label: '🔵 High — Well stocked' },
];

export default function Register() {
  const [searchParams] = useSearchParams();
  const [role, setRole] = useState(searchParams.get('role') || '');
  const [form, setForm] = useState({
    name: '', email: '', password: '', confirmPassword: '',
    organizationName: '', phone: '',
    location: { city: '', state: '' },
    ngoType: 'general',
    stockLevel: 'medium',
  });
  const [loading, setLoading] = useState(false);
  const { register } = useAuth();
  const navigate = useNavigate();

  const set = (k, v) => setForm(p => ({ ...p, [k]: v }));
  const setLoc = (k, v) => setForm(p => ({ ...p, location: { ...p.location, [k]: v } }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!role) { toast.error('Please select a role'); return; }
    if (form.password !== form.confirmPassword) { toast.error('Passwords do not match'); return; }
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return; }
    setLoading(true);
    try {
      const payload = { ...form, role };
      delete payload.confirmPassword;
      if (!payload.organizationName) delete payload.organizationName;
      if (role !== 'ngo') { delete payload.ngoType; delete payload.stockLevel; }
      await register(payload);
      toast.success('Account created!');
      navigate('/dashboard');
    } catch (err) {
      toast.error(err.message);
    } finally { setLoading(false); }
  };

  const needsOrg = role === 'donor' || role === 'ngo';
  const rc = role ? ROLE_COLORS[role] : null;

  return (
    <div className="min-h-screen bg-slate-50 flex items-start justify-center py-10 px-4">
      <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.4 }}
        className="w-full max-w-md">
        <div className="flex items-center gap-2 mb-8">
          <div className="w-8 h-8 bg-emerald-500 rounded-lg flex items-center justify-center">
            <span className="text-white font-black text-xs">F</span>
          </div>
          <span className="font-black text-gray-900">SharePlate</span>
        </div>

        <h1 className="text-2xl font-black text-gray-900 mb-1">Create account</h1>
        <p className="text-gray-500 text-sm mb-6">Join the community fighting food waste.</p>

        {/* Role picker */}
        <div className="mb-6">
          <p className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">I am joining as</p>
          <div className="grid grid-cols-3 gap-2">
            {ROLES.map(r => {
              const c = ROLE_COLORS[r.value];
              const active = role === r.value;
              return (
                <button key={r.value} type="button" onClick={() => setRole(r.value)}
                  className={`border-2 rounded-xl p-3 text-left transition-all duration-150 ${active ? `${c.border} ${c.bg} ring-2 ${c.ring}` : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                  <div className="text-2xl mb-1">{r.emoji}</div>
                  <div className={`text-sm font-bold ${active ? c.text : 'text-gray-900'}`}>{r.label}</div>
                  <div className="text-xs text-gray-400 mt-0.5 leading-tight">{r.desc}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="bg-white border border-gray-200 rounded-2xl p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Full name *</label>
              <input className="input-field" required placeholder="Your name" value={form.name} onChange={e => set('name', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Phone *</label>
              <input className="input-field" required placeholder="Phone number" value={form.phone} onChange={e => set('phone', e.target.value)} />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-gray-600 mb-1.5">Email *</label>
            <input type="email" className="input-field" required placeholder="you@example.com" value={form.email} onChange={e => set('email', e.target.value)} />
          </div>

          <AnimatePresence>
            {needsOrg && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}>
                <label className="block text-xs font-semibold text-gray-600 mb-1.5">
                  {role === 'donor' ? 'Restaurant / Business name *' : 'Organisation name *'}
                </label>
                <input className="input-field" required={needsOrg} placeholder="Organisation name"
                  value={form.organizationName} onChange={e => set('organizationName', e.target.value)} />
              </motion.div>
            )}
          </AnimatePresence>

          {/* NGO-specific fields */}
          <AnimatePresence>
            {role === 'ngo' && (
              <motion.div initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: 'auto' }} exit={{ opacity: 0, height: 0 }}
                className="space-y-4">
                <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                  <p className="text-xs font-bold text-emerald-800 mb-2 flex items-center gap-1.5">
                    ⚡ Smart Auction Priority Settings
                    <span className="font-normal text-emerald-600">— affects donation priority</span>
                  </p>
                  <div className="space-y-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">NGO Type *</label>
                      <div className="grid grid-cols-2 gap-2">
                        {NGO_TYPES.map(t => (
                          <button key={t.value} type="button" onClick={() => set('ngoType', t.value)}
                            className={`text-left p-2.5 rounded-xl border-2 transition-all text-xs ${form.ngoType === t.value ? 'border-emerald-400 bg-emerald-50' : 'border-gray-200 bg-white hover:border-gray-300'}`}>
                            <p className="font-semibold text-gray-900">{t.label}</p>
                            <p className="text-gray-400 text-[10px]">{t.desc}</p>
                          </button>
                        ))}
                      </div>
                    </div>
                    <div>
                      <label className="block text-xs font-semibold text-gray-600 mb-1.5">Current Stock Level *</label>
                      <select className="input-field" value={form.stockLevel} onChange={e => set('stockLevel', e.target.value)}>
                        {STOCK_LEVELS.map(s => <option key={s.value} value={s.value}>{s.label}</option>)}
                      </select>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">City *</label>
              <input className="input-field" required placeholder="City" value={form.location.city} onChange={e => setLoc('city', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">State</label>
              <input className="input-field" placeholder="State" value={form.location.state} onChange={e => setLoc('state', e.target.value)} />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Password *</label>
              <input type="password" className="input-field" required placeholder="Min. 6 chars" value={form.password} onChange={e => set('password', e.target.value)} />
            </div>
            <div>
              <label className="block text-xs font-semibold text-gray-600 mb-1.5">Confirm *</label>
              <input type="password" className="input-field" required placeholder="Repeat" value={form.confirmPassword} onChange={e => set('confirmPassword', e.target.value)} />
            </div>
          </div>

          <button type="button" onClick={handleSubmit} disabled={loading || !role}
            className="btn-primary w-full btn-lg mt-1">
            {loading ? <><div className="loading-spinner" /> Creating…</> : 'Create account'}
          </button>
        </div>

        <p className="text-center text-sm text-gray-500 mt-5">
          Already have an account?{' '}
          <Link to="/login" className="text-emerald-600 font-semibold hover:text-emerald-700">Sign in</Link>
        </p>
      </motion.div>
    </div>
  );
}
