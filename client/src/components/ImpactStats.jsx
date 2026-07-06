import { useInView } from 'react-intersection-observer';
import CountUp from 'react-countup';

// Impact calculations based on meals saved
// 1 meal ≈ 0.5 kg CO₂ saved, 500L water saved, 1 family = 4 meals
const calcImpact = (donations) => {
  const meals = donations.reduce((s, d) => s + (d.estimatedMeals || (d.quantity?.amount ? Math.floor(d.quantity.amount * 4) : 0)), 0);
  return {
    meals,
    co2: parseFloat((meals * 0.5).toFixed(1)),
    water: meals * 500,
    families: Math.floor(meals / 4),
  };
};

const SAFETY_CONFIG = {
  safe:         { label: '🟢 Safe',         bg: 'bg-emerald-50 border-emerald-200', text: 'text-emerald-700', bar: 'bg-emerald-500' },
  consume_soon: { label: '🟡 Consume Soon', bg: 'bg-amber-50 border-amber-200',    text: 'text-amber-700',   bar: 'bg-amber-400'   },
  risky:        { label: '🔴 Risky',        bg: 'bg-red-50 border-red-200',        text: 'text-red-700',     bar: 'bg-red-500'     },
  unchecked:    { label: '⚪ Unchecked',    bg: 'bg-gray-50 border-gray-200',      text: 'text-gray-600',    bar: 'bg-gray-300'    },
};

function ImpactItem({ emoji, value, suffix, label, delay }) {
  const { ref, inView } = useInView({ triggerOnce: true, threshold: 0.3 });
  return (
    <div ref={ref} className="flex flex-col items-center text-center p-4 bg-white rounded-2xl border border-gray-100 shadow-sm">
      <span className="text-2xl mb-1">{emoji}</span>
      <p className="text-2xl font-black text-gray-900">
        {inView ? <CountUp end={value} duration={1.8} separator="," suffix={suffix} /> : `0${suffix}`}
      </p>
      <p className="text-xs text-gray-500 mt-0.5 font-medium">{label}</p>
    </div>
  );
}

export function ImpactStats({ donations = [] }) {
  const { meals, co2, water, families } = calcImpact(donations.filter(d => d.status === 'delivered'));
  if (meals === 0) return null;
  return (
    <div className="mb-6">
      <p className="text-xs font-black text-gray-400 uppercase tracking-widest mb-3">🌍 Your Impact</p>
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <ImpactItem emoji="🍛" value={meals}    suffix=" meals"  label="Meals Saved"      delay={0}    />
        <ImpactItem emoji="🌍" value={co2}      suffix=" kg"     label="CO₂ Reduced"      delay={0.1}  />
        <ImpactItem emoji="💧" value={water}    suffix="L"       label="Water Saved"      delay={0.2}  />
        <ImpactItem emoji="👨‍👩‍👧" value={families} suffix=""        label="Families Helped"  delay={0.3}  />
      </div>
    </div>
  );
}

export function FoodSafetyBadge({ status, score, notes }) {
  const cfg = SAFETY_CONFIG[status] || SAFETY_CONFIG.unchecked;
  return (
    <div className={`rounded-xl border p-3 ${cfg.bg}`}>
      <div className="flex items-center justify-between mb-2">
        <span className={`text-sm font-bold ${cfg.text}`}>{cfg.label}</span>
        {score > 0 && <span className={`text-xs font-bold ${cfg.text}`}>{score}/100</span>}
      </div>
      {score > 0 && (
        <div className="w-full bg-white/60 rounded-full h-1.5 mb-2">
          <div className={`h-1.5 rounded-full transition-all ${cfg.bar}`} style={{ width: `${score}%` }} />
        </div>
      )}
      {notes && notes.length > 0 && (
        <ul className={`text-xs ${cfg.text} space-y-0.5`}>
          {(Array.isArray(notes) ? notes : notes.split('; ')).map((n, i) => (
            <li key={i}>• {n}</li>
          ))}
        </ul>
      )}
    </div>
  );
}
