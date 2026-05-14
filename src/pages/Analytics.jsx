import React, { useContext, useState, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import {
  BarChart, Bar, LineChart, Line, ComposedChart,
  XAxis, YAxis, Tooltip, ResponsiveContainer, ReferenceLine,
} from 'recharts';
import {
  Flame, Activity, Target, Heart, TrendingDown, TrendingUp,
  Minus, Save, Trash2, Calendar,
} from 'lucide-react';

/* ─── Helpers ─────────────────────────────────────────────────────────────── */
const DAY_NAMES = ['Paz', 'Pzt', 'Sal', 'Çar', 'Per', 'Cum', 'Cmt'];

const last7Days = () =>
  Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - (6 - i));
    return d.toISOString().split('T')[0];
  });

const MEAL_COLORS = {
  sabah: '#f59e0b',
  öğle:  '#3b82f6',
  akşam: '#8b5cf6',
  ara:   '#10b981',
};
const MEAL_LABELS = { sabah: 'Kahvaltı', öğle: 'Öğle', akşam: 'Akşam', ara: 'Ara Öğün' };

/* ─── Tooltip components ────────────────────────────────────────────────────── */
const ChartTooltip = ({ active, payload, label, suffix = 'kcal', color = 'var(--accent-primary)' }) => {
  if (!active || !payload?.length) return null;
  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '0.625rem', padding: '0.5rem 0.875rem', boxShadow: 'var(--shadow)' }}>
      <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: '0.2rem' }}>{label}</p>
      {payload.map((p, i) => (
        <p key={i} style={{ fontSize: '0.85rem', fontWeight: 700, color: p.color || color }}>
          {p.name}: {p.value} {suffix}
        </p>
      ))}
    </div>
  );
};

/* ─── Main Component ─────────────────────────────────────────────────────── */
const Analytics = () => {
  const { profile, foods, exercises, weightHistory, addWeightRecord, deleteWeightRecord } = useContext(AppContext);
  const [weightInput, setWeightInput] = useState('');

  const bmr        = profile.bmr || 1700;
  const goalWeight = profile.goalWeight;
  const today      = new Date().toISOString().split('T')[0];
  const days       = useMemo(last7Days, []);

  /* ── Weekly chart data ─────────────────────────────────────────────────── */
  const weeklyData = useMemo(() => days.map(date => {
    const dayFoods     = foods.filter(f => f.date === date);
    const dayExercises = exercises.filter(e => e.date === date);
    const consumed     = dayFoods.reduce((a, f) => a + Number(f.calories), 0);
    const burned       = dayExercises.reduce((a, e) => a + Number(e.caloriesBurned), 0);
    return {
      date,
      label:    DAY_NAMES[new Date(date + 'T12:00:00').getDay()],
      consumed,
      burned,
      net:      consumed - burned,
      hasData:  dayFoods.length > 0,
    };
  }), [days, foods, exercises]);

  /* ── Stats ─────────────────────────────────────────────────────────────── */
  const stats = useMemo(() => {
    // Streak
    let streak = 0;
    const d = new Date();
    if (!foods.some(f => f.date === d.toISOString().split('T')[0])) {
      d.setDate(d.getDate() - 1);
    }
    while (streak < 365) {
      const ds = d.toISOString().split('T')[0];
      if (foods.some(f => f.date === ds)) { streak++; d.setDate(d.getDate() - 1); }
      else break;
    }

    const daysWithData  = weeklyData.filter(d => d.hasData);
    const avgCalories   = daysWithData.length
      ? Math.round(daysWithData.reduce((a, d) => a + d.consumed, 0) / daysWithData.length)
      : 0;
    const daysOnGoal    = weeklyData.filter(d => d.hasData && d.net <= bmr).length;
    const weekFoods     = foods.filter(f => days.includes(f.date));
    const heartFriendly = weekFoods.length
      ? Math.round((weekFoods.filter(f => f.isHeartFriendly).length / weekFoods.length) * 100)
      : 0;
    const totalConsumed = weeklyData.reduce((a, d) => a + d.consumed, 0);
    const totalBurned   = weeklyData.reduce((a, d) => a + d.burned, 0);

    return { streak, avgCalories, daysOnGoal, heartFriendly, totalConsumed, totalBurned };
  }, [foods, exercises, weeklyData, days, bmr]);

  /* ── Meal distribution ─────────────────────────────────────────────────── */
  const mealDist = useMemo(() => {
    const totals = { sabah: 0, öğle: 0, akşam: 0, ara: 0 };
    foods.filter(f => days.includes(f.date)).forEach(f => {
      totals[f.mealType] = (totals[f.mealType] || 0) + Number(f.calories);
    });
    const total = Object.values(totals).reduce((a, b) => a + b, 0);
    return Object.entries(totals).map(([type, cal]) => ({
      type, cal, label: MEAL_LABELS[type],
      pct: total > 0 ? Math.round((cal / total) * 100) : 0,
    }));
  }, [foods, days]);

  /* ── Weight ────────────────────────────────────────────────────────────── */
  const currentWeight  = weightHistory.length ? weightHistory[weightHistory.length - 1].weight : null;
  const weightTrend    = useMemo(() => {
    if (weightHistory.length < 2) return null;
    const recent = weightHistory.slice(-7);
    const diff   = recent[recent.length - 1].weight - recent[0].weight;
    return { diff: Math.abs(diff).toFixed(1), isDown: diff < 0, isFlat: Math.abs(diff) < 0.1 };
  }, [weightHistory]);

  const handleAddWeight = (e) => {
    e.preventDefault();
    if (!weightInput) return;
    addWeightRecord(weightInput);
    setWeightInput('');
  };

  /* ── Weekly summary numbers ─────────────────────────────────────────────── */
  const netWeek  = stats.totalConsumed - stats.totalBurned;
  const goalWeek = bmr * 7;

  return (
    <div className="animate-fade-in" style={{ padding: '1.25rem 1rem 2rem' }}>
      <header style={{ marginBottom: '1.25rem' }}>
        <h1>Analiz</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Son 7 günün özeti</p>
      </header>

      {/* ── Stat Cards ────────────────────────────────────────────────────── */}
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '0.5rem', marginBottom: '0.875rem' }}>
        <StatCard icon={<Flame size={18} />} label="Günlük Seri"      value={`${stats.streak} gün`}      iconColor="#ef4444" bg="rgba(239,68,68,0.1)" />
        <StatCard icon={<Activity size={18} />} label="Ort. Kalori"   value={`${stats.avgCalories} kcal`} iconColor="#3b82f6" bg="rgba(59,130,246,0.1)" />
        <StatCard icon={<Target size={18} />} label="Hedefe Ulaşılan" value={`${stats.daysOnGoal}/7 gün`} iconColor="#10b981" bg="rgba(16,185,129,0.1)" />
        <StatCard icon={<Heart size={18} />} label="Kalp Dostu"       value={`${stats.heartFriendly}%`}   iconColor="#8b5cf6" bg="rgba(139,92,246,0.1)" />
      </div>

      {/* ── Weekly summary ────────────────────────────────────────────────── */}
      <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '0.875rem' }}>
        <p style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.75rem', display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
          <Calendar size={13} /> Haftalık Özet
        </p>
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr 1fr', gap: '0' }}>
          <SummaryCell label="Alınan" value={`${stats.totalConsumed.toLocaleString()}`} unit="kcal" color="var(--warning)" />
          <SummaryCell label="Yakılan" value={`${stats.totalBurned.toLocaleString()}`} unit="kcal" color="var(--danger)" />
          <SummaryCell
            label={netWeek > goalWeek ? 'Fazla' : 'Açık'}
            value={`${Math.abs(netWeek - goalWeek).toLocaleString()}`}
            unit="kcal"
            color={netWeek > goalWeek ? 'var(--danger)' : 'var(--success)'}
          />
        </div>
      </div>

      {/* ── Calorie chart ─────────────────────────────────────────────────── */}
      <div className="card">
        <h2 style={{ fontSize: '0.9rem', marginBottom: '0.875rem' }}>Kalori Alımı (7 Gün)</h2>
        <ChartContainer height={190}>
          <ComposedChart data={weeklyData} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip color="#3b82f6" />} />
            <ReferenceLine y={bmr} stroke="rgba(239,68,68,0.5)" strokeDasharray="5 3" strokeWidth={1.5} />
            <Bar dataKey="consumed" name="Alınan" fill="#3b82f6" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
          </ComposedChart>
        </ChartContainer>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginTop: '0.4rem' }}>
          <div style={{ width: 14, height: 2, background: 'rgba(239,68,68,0.5)', borderRadius: 2 }} />
          <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>Günlük hedef ({bmr} kcal)</span>
        </div>
      </div>

      {/* ── Exercise chart ────────────────────────────────────────────────── */}
      <div className="card">
        <h2 style={{ fontSize: '0.9rem', marginBottom: '0.875rem' }}>Egzersiz Kalori (7 Gün)</h2>
        <ChartContainer height={170}>
          <BarChart data={weeklyData} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip color="#10b981" />} />
            <Bar dataKey="burned" name="Yakılan" fill="#10b981" fillOpacity={0.85} radius={[4, 4, 0, 0]} />
          </BarChart>
        </ChartContainer>
      </div>

      {/* ── Net calorie trend ────────────────────────────────────────────── */}
      <div className="card">
        <h2 style={{ fontSize: '0.9rem', marginBottom: '0.875rem' }}>Net Kalori Trendi</h2>
        <ChartContainer height={160}>
          <LineChart data={weeklyData} margin={{ top: 4, right: 4, left: -22, bottom: 0 }}>
            <XAxis dataKey="label" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
            <Tooltip content={<ChartTooltip color="#8b5cf6" />} />
            <ReferenceLine y={bmr} stroke="rgba(239,68,68,0.4)" strokeDasharray="5 3" strokeWidth={1.5} />
            <Line
              type="monotone" dataKey="net" name="Net"
              stroke="url(#netGrad)" strokeWidth={2.5}
              dot={{ fill: '#8b5cf6', r: 3.5, strokeWidth: 0 }} activeDot={{ r: 5 }}
            />
            <defs>
              <linearGradient id="netGrad" x1="0" y1="0" x2="1" y2="0">
                <stop offset="0%" stopColor="#3b82f6" />
                <stop offset="100%" stopColor="#8b5cf6" />
              </linearGradient>
            </defs>
          </LineChart>
        </ChartContainer>
      </div>

      {/* ── Meal distribution ────────────────────────────────────────────── */}
      <div className="card">
        <h2 style={{ fontSize: '0.9rem', marginBottom: '0.875rem' }}>Öğün Dağılımı (7 Gün)</h2>
        {mealDist.every(m => m.cal === 0) ? (
          <div className="empty-state" style={{ padding: '1rem 0' }}>
            <p style={{ fontSize: '0.85rem' }}>Bu hafta veri bulunamadı.</p>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.7rem' }}>
            {mealDist.map(m => (
              <div key={m.type}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: '0.25rem' }}>
                  <span style={{ fontSize: '0.8rem', fontWeight: 600, color: 'var(--text-soft)' }}>{m.label}</span>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {m.cal.toLocaleString()} kcal · {m.pct}%
                  </span>
                </div>
                <div className="progress-bar" style={{ height: 6, borderRadius: 6 }}>
                  <div className="progress-bar-fill" style={{ width: `${m.pct}%`, background: MEAL_COLORS[m.type], borderRadius: 6 }} />
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* ── Weight Tracking ──────────────────────────────────────────────── */}
      <div style={{ marginTop: '0.25rem' }}>
        <h2 style={{ fontSize: '1rem', fontWeight: 700, marginBottom: '0.625rem' }}>Kilo Takibi</h2>

        {/* Current vs Goal */}
        {(currentWeight || goalWeight) && (
          <div className="card" style={{ padding: '1rem 1.25rem', marginBottom: '0.5rem' }}>
            <div style={{ display: 'flex', justifyContent: 'space-around', alignItems: 'center' }}>
              <WeightDisplay label="Güncel" value={currentWeight || '—'} unit="kg" color="var(--text-main)" />
              {goalWeight && currentWeight !== goalWeight && (
                <>
                  <div>
                    <span style={{ fontSize: '1.2rem', color: 'var(--text-muted)' }}>→</span>
                    {currentWeight && (
                      <p style={{ fontSize: '0.7rem', color: currentWeight > goalWeight ? 'var(--warning)' : 'var(--success)', textAlign: 'center', marginTop: '0.15rem', fontWeight: 600 }}>
                        {Math.abs(currentWeight - goalWeight).toFixed(1)} kg {currentWeight > goalWeight ? 'fazla' : 'eksik'}
                      </p>
                    )}
                  </div>
                  <WeightDisplay label="Hedef" value={goalWeight} unit="kg" color="var(--accent-secondary)" />
                </>
              )}
            </div>
          </div>
        )}

        {/* Add weight */}
        <form onSubmit={handleAddWeight} className="card" style={{ display: 'flex', gap: '0.625rem', alignItems: 'flex-end', padding: '0.875rem 1rem' }}>
          <div className="form-group" style={{ flex: 1, marginBottom: 0 }}>
            <label className="form-label">Bugünkü Kilonu Gir</label>
            <input type="number" step="0.1" className="form-input" placeholder="kg" value={weightInput} onChange={e => setWeightInput(e.target.value)} />
          </div>
          <button type="submit" style={{ width: 44, height: 44, borderRadius: 'var(--radius-sm)', border: 'none', background: 'linear-gradient(135deg, var(--accent-primary), var(--accent-secondary))', color: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', flexShrink: 0 }}>
            <Save size={17} />
          </button>
        </form>

        {/* Weight Chart */}
        <div className="card" style={{ padding: '1rem' }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.75rem' }}>
            <h2 style={{ fontSize: '0.875rem', margin: 0 }}>Kilo Grafiği</h2>
            {weightTrend && (
              <TrendBadge trend={weightTrend} />
            )}
          </div>
          <ChartContainer height={190}>
            {weightHistory.length > 0 ? (
              <LineChart
                data={weightHistory.map(w => ({ ...w, date: w.date.split('-').slice(1).join('/') }))}
                margin={{ top: 4, right: 4, left: -22, bottom: 0 }}
              >
                <XAxis dataKey="date" tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: 'var(--text-muted)', fontSize: 11 }} axisLine={false} tickLine={false} domain={['dataMin - 2', 'dataMax + 2']} />
                <Tooltip
                  contentStyle={{ backgroundColor: 'var(--bg-card)', border: '1px solid var(--border-light)', borderRadius: '0.625rem', boxShadow: 'var(--shadow)' }}
                  itemStyle={{ color: 'var(--accent-secondary)', fontWeight: 700 }}
                  labelStyle={{ color: 'var(--text-muted)', fontSize: '0.72rem' }}
                />
                {goalWeight && (
                  <ReferenceLine y={goalWeight} stroke="var(--accent-secondary)" strokeDasharray="5 3" strokeWidth={1.5}
                    label={{ value: `${goalWeight} kg`, fill: 'var(--accent-secondary)', fontSize: 10, position: 'insideTopRight' }} />
                )}
                <Line type="monotone" dataKey="weight" stroke="url(#wGrad)" strokeWidth={2.5}
                  dot={{ fill: 'var(--accent-secondary)', r: 3.5, strokeWidth: 0 }} activeDot={{ r: 5 }} />
                <defs>
                  <linearGradient id="wGrad" x1="0" y1="0" x2="1" y2="0">
                    <stop offset="0%" stopColor="var(--accent-primary)" />
                    <stop offset="100%" stopColor="var(--accent-secondary)" />
                  </linearGradient>
                </defs>
              </LineChart>
            ) : (
              <div style={{ height: '100%', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '0.4rem' }}>
                <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)' }}>Henüz kilo verisi yok</p>
                <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Yukarıdan ekle</p>
              </div>
            )}
          </ChartContainer>
        </div>

        {/* Weight Records */}
        {weightHistory.length > 0 && (
          <div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', fontWeight: 600, marginBottom: '0.4rem', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
              Kayıtlar
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem' }}>
              {[...weightHistory].reverse().slice(0, 10).map(w => (
                <div key={w.date} className="card" style={{ padding: '0.55rem 1rem', marginBottom: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
                    <span style={{ fontWeight: 700, fontSize: '0.925rem' }}>{w.weight} kg</span>
                    <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{w.date}</span>
                  </div>
                  <button
                    onClick={() => deleteWeightRecord(w.date)}
                    style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.3rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', borderRadius: '6px', transition: 'color 0.2s' }}
                    onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                    onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

/* ─── Sub-components ─────────────────────────────────────────────────────── */
const StatCard = ({ icon, label, value, iconColor, bg }) => (
  <div className="card" style={{ padding: '0.875rem', marginBottom: 0, display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
    <div style={{ width: 38, height: 38, borderRadius: '10px', background: bg, color: iconColor, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
      {icon}
    </div>
    <div>
      <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.15rem' }}>{label}</p>
      <p style={{ fontSize: '1rem', fontWeight: 800, color: iconColor, lineHeight: 1 }}>{value}</p>
    </div>
  </div>
);

const SummaryCell = ({ label, value, unit, color }) => (
  <div style={{ textAlign: 'center', padding: '0 0.5rem' }}>
    <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em', marginBottom: '0.2rem' }}>{label}</p>
    <p style={{ fontSize: '1.1rem', fontWeight: 800, color, lineHeight: 1 }}>{value}</p>
    <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)' }}>{unit}</p>
  </div>
);

const WeightDisplay = ({ label, value, unit, color }) => (
  <div style={{ textAlign: 'center' }}>
    <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.2rem' }}>{label}</p>
    <p style={{ fontSize: '1.75rem', fontWeight: 800, lineHeight: 1, color }}>{value}</p>
    <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>{unit}</p>
  </div>
);

const TrendBadge = ({ trend }) => {
  const isFlat  = trend.isFlat;
  const isDown  = trend.isDown;
  const color   = isFlat ? 'var(--text-muted)' : isDown ? 'var(--success)' : 'var(--danger)';
  const Icon    = isFlat ? Minus : isDown ? TrendingDown : TrendingUp;
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', fontSize: '0.78rem', fontWeight: 600, color }}>
      <Icon size={14} />
      {isFlat ? 'Sabit' : `${isDown ? '−' : '+'}${trend.diff} kg`}
    </div>
  );
};

const ChartContainer = ({ height, children }) => (
  <div style={{ height, width: '100%' }}>
    <ResponsiveContainer width="100%" height="100%">
      {children}
    </ResponsiveContainer>
  </div>
);

export default Analytics;
