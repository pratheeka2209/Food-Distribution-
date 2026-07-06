import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import CountUp from 'react-countup';
import { FiArrowRight } from 'react-icons/fi';

const STATS = [
  { value: 2340, suffix: ' kg', label: 'food redistributed' },
  { value: 1250, suffix: '+',   label: 'meals served' },
  { value: 89,   suffix: '',    label: 'deliveries completed' },
  { value: 45,   suffix: '+',   label: 'partner organisations' },
];

const STEPS = [
  { n: '01', emoji: '🍱', title: 'Donor posts food',   desc: 'A restaurant lists surplus food with quantity, location and expiry time.', gradient: 'from-blue-500 to-indigo-500', bg: 'bg-blue-50 border-blue-200' },
  { n: '02', emoji: '🤝', title: 'NGO accepts it',     desc: 'Nearby NGOs get notified instantly and claim the donation for their community.', gradient: 'from-emerald-500 to-teal-500', bg: 'bg-emerald-50 border-emerald-200' },
  { n: '03', emoji: '🚴', title: 'Volunteer delivers', desc: 'A volunteer picks up and delivers the food, tracked step by step.', gradient: 'from-purple-500 to-pink-500', bg: 'bg-purple-50 border-purple-200' },
];

const ROLES = [
  { role: 'donor',     emoji: '🍱', label: 'Donor',     desc: 'I have surplus food', gradient: 'from-blue-500 to-indigo-600',    shadow: 'shadow-blue-200' },
  { role: 'ngo',       emoji: '🤝', label: 'NGO',        desc: 'We serve communities', gradient: 'from-emerald-500 to-teal-600', shadow: 'shadow-emerald-200' },
  { role: 'volunteer', emoji: '🚴', label: 'Volunteer',  desc: 'I can help deliver', gradient: 'from-purple-500 to-pink-600',   shadow: 'shadow-purple-200' },
];

function StatItem({ value, suffix, label }) {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.3 });
  return (
    <div ref={ref} className="text-center">
      <p className="text-4xl md:text-5xl font-black text-gray-900">
        {inView ? <CountUp end={value} duration={2} suffix={suffix} /> : `0${suffix}`}
      </p>
      <p className="text-sm text-gray-500 mt-1">{label}</p>
    </div>
  );
}

export default function Landing() {
  return (
    <div className="min-h-screen bg-white text-gray-900 overflow-x-hidden">

      {/* Nav */}
      <nav className="sticky top-0 z-50 bg-white/90 backdrop-blur-md border-b border-gray-100 shadow-sm">
        <div className="max-w-5xl mx-auto px-5 h-14 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-xl flex items-center justify-center shadow-md shadow-emerald-200">
              <span className="text-white font-black text-sm">F</span>
            </div>
            <span className="font-black text-gray-900 text-lg">Share<span className="bg-gradient-to-r from-emerald-500 to-teal-500 bg-clip-text text-transparent">Plate</span></span>
          </div>
          <div className="flex items-center gap-3">
            <Link to="/login" className="text-sm text-gray-600 hover:text-gray-900 font-medium transition-colors">Sign in</Link>
            <Link to="/register" className="btn-primary text-sm">Get started <FiArrowRight className="w-3.5 h-3.5" /></Link>
          </div>
        </div>
      </nav>

      {/* Hero */}
      <section className="relative overflow-hidden bg-gradient-to-br from-slate-900 via-gray-900 to-slate-800 text-white">
        {/* Background blobs */}
        <div className="absolute top-0 left-1/4 w-96 h-96 bg-emerald-500/10 rounded-full blur-3xl" />
        <div className="absolute bottom-0 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-3xl" />

        <div className="relative max-w-5xl mx-auto px-5 pt-20 pb-24">
          <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.6 }}>
            <div className="inline-flex items-center gap-2 bg-emerald-500/20 border border-emerald-500/30 text-emerald-400 text-xs font-semibold px-3 py-1.5 rounded-full mb-6">
              <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" />
              Live in your city
            </div>
            <h1 className="text-5xl md:text-7xl font-black leading-[1.05] tracking-tight mb-5 max-w-3xl">
              Surplus food,<br />
              <span className="bg-gradient-to-r from-emerald-400 to-teal-400 bg-clip-text text-transparent">zero waste.</span>
            </h1>
            <p className="text-lg text-gray-400 max-w-lg mb-10 leading-relaxed">
              SharePlate connects restaurants and events that have surplus food with NGOs and volunteers who get it to people who need it — fast.
            </p>

            {/* Role cards */}
            <div className="flex flex-wrap gap-3 mb-12">
              {ROLES.map(r => (
                <Link key={r.role} to={`/register?role=${r.role}`}
                  className={`group flex items-center gap-3 bg-white/10 hover:bg-white/15 border border-white/20 hover:border-white/30 rounded-2xl px-5 py-3.5 transition-all duration-200 hover:-translate-y-0.5`}>
                  <span className="text-2xl">{r.emoji}</span>
                  <div>
                    <p className="text-sm font-bold text-white">{r.label}</p>
                    <p className="text-xs text-gray-400">{r.desc}</p>
                  </div>
                  <FiArrowRight className="w-4 h-4 text-gray-500 group-hover:text-white group-hover:translate-x-0.5 transition-all ml-1" />
                </Link>
              ))}
            </div>

            {/* Live preview card */}
            <motion.div initial={{ opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3, duration: 0.6 }}
              className="bg-white/5 border border-white/10 rounded-2xl p-5 max-w-lg backdrop-blur-sm">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-2 h-2 bg-red-400 rounded-full" />
                <div className="w-2 h-2 bg-yellow-400 rounded-full" />
                <div className="w-2 h-2 bg-green-400 rounded-full" />
                <span className="text-xs text-gray-500 ml-1 font-medium">Live donations feed</span>
                <span className="ml-auto flex items-center gap-1 text-xs text-emerald-400 font-semibold">
                  <span className="w-1.5 h-1.5 bg-emerald-400 rounded-full animate-pulse" /> Live
                </span>
              </div>
              <div className="space-y-2">
                {[
                  { food: '🍛 Chicken Biryani — 50 plates', org: 'Spice Garden Restaurant', badge: '2h left', color: 'bg-red-500/20 text-red-300 border border-red-500/30' },
                  { food: '🥗 Mixed Salad — 30 portions',   org: 'Green Leaf Cafe',          badge: '5h left', color: 'bg-amber-500/20 text-amber-300 border border-amber-500/30' },
                  { food: '🍞 Bread & Pastries — 80 pcs',   org: 'City Bakery',              badge: '1h left', color: 'bg-red-500/20 text-red-300 border border-red-500/30' },
                ].map((item, i) => (
                  <motion.div key={i} initial={{ opacity: 0, x: -8 }} animate={{ opacity: 1, x: 0 }} transition={{ delay: 0.6 + i * 0.12 }}
                    className="flex items-center justify-between bg-white/5 border border-white/10 rounded-xl px-4 py-3">
                    <div>
                      <p className="text-sm font-medium text-white">{item.food}</p>
                      <p className="text-xs text-gray-500 mt-0.5">{item.org}</p>
                    </div>
                    <span className={`text-xs font-semibold px-2.5 py-0.5 rounded-full ${item.color}`}>{item.badge}</span>
                  </motion.div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        </div>
      </section>

      {/* Stats */}
      <section className="py-16 bg-gradient-to-r from-emerald-50 to-teal-50 border-y border-emerald-100">
        <div className="max-w-5xl mx-auto px-5">
          <div className="grid grid-cols-2 md:grid-cols-4 gap-8">
            {STATS.map((s, i) => (
              <motion.div key={i} initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true }} transition={{ delay: i * 0.1 }}>
                <StatItem {...s} />
              </motion.div>
            ))}
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="max-w-5xl mx-auto px-5 py-20">
        <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }} className="mb-12">
          <h2 className="text-3xl md:text-4xl font-black mb-2">How it works</h2>
          <p className="text-gray-500">Three steps. From surplus to served in hours.</p>
        </motion.div>
        <div className="grid md:grid-cols-3 gap-5">
          {STEPS.map((s, i) => (
            <motion.div key={i} initial={{ opacity: 0, y: 16 }} whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }} transition={{ delay: i * 0.12 }}
              className={`border-2 rounded-2xl p-6 ${s.bg} hover:-translate-y-1 transition-transform duration-200`}>
              <div className={`w-12 h-12 bg-gradient-to-br ${s.gradient} rounded-2xl flex items-center justify-center text-2xl mb-4 shadow-md`}>
                {s.emoji}
              </div>
              <span className="text-xs font-black tracking-widest text-gray-400">STEP {s.n}</span>
              <h3 className="text-lg font-bold text-gray-900 mt-1 mb-2">{s.title}</h3>
              <p className="text-sm text-gray-600 leading-relaxed">{s.desc}</p>
            </motion.div>
          ))}
        </div>
      </section>

      {/* CTA */}
      <section className="relative overflow-hidden bg-gradient-to-br from-emerald-600 via-teal-600 to-cyan-600 py-20">
        <div className="absolute inset-0 bg-black/10" />
        <div className="absolute top-0 right-0 w-64 h-64 bg-white/5 rounded-full blur-3xl" />
        <div className="relative max-w-5xl mx-auto px-5 text-center">
          <motion.div initial={{ opacity: 0, y: 12 }} whileInView={{ opacity: 1, y: 0 }} viewport={{ once: true }}>
            <h2 className="text-3xl md:text-4xl font-black text-white mb-4">Ready to make a difference?</h2>
            <p className="text-emerald-100 mb-8 max-w-md mx-auto">Join donors, NGOs, and volunteers already using SharePlate to fight food waste.</p>
            <div className="flex flex-col sm:flex-row gap-3 justify-center">
              <Link to="/register" className="inline-flex items-center justify-center gap-2 bg-white text-emerald-700 font-bold px-6 py-3 rounded-xl hover:bg-emerald-50 transition-all hover:-translate-y-0.5 shadow-lg text-sm">
                Create your account <FiArrowRight className="w-4 h-4" />
              </Link>
              <Link to="/login" className="inline-flex items-center justify-center gap-2 bg-white/20 text-white border border-white/30 font-bold px-6 py-3 rounded-xl hover:bg-white/30 transition-all text-sm">
                Sign in
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      <footer className="border-t border-gray-100 py-6 bg-white">
        <div className="max-w-5xl mx-auto px-5 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-6 h-6 bg-gradient-to-br from-emerald-500 to-teal-500 rounded-md flex items-center justify-center">
              <span className="text-white font-black text-[10px]">F</span>
            </div>
            <span className="font-bold text-gray-900 text-sm">SharePlate</span>
          </div>
          <p className="text-xs text-gray-400">© 2024 SharePlate. Made with care for communities.</p>
        </div>
      </footer>
    </div>
  );
}
