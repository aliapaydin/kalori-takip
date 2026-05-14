import React, { useContext, useState, useEffect, useMemo } from 'react';
import { AppContext } from '../context/AppContext';
import { Flame, Apple, Activity, Heart, ChevronDown, Sparkles, Sunrise, Sun, Moon, Cookie, Trash2, Plus, Droplets } from 'lucide-react';
import { getGeminiModel, extractJSON } from '../utils/ai';
import { useNavigate } from 'react-router-dom';

const MEAL_META = {
  sabah: { label: 'Kahvaltı',  Icon: Sunrise, color: '#f59e0b', bg: 'rgba(245,158,11,0.1)' },
  öğle:  { label: 'Öğle',      Icon: Sun,     color: '#3b82f6', bg: 'rgba(59,130,246,0.1)'  },
  akşam: { label: 'Akşam',     Icon: Moon,    color: '#8b5cf6', bg: 'rgba(139,92,246,0.1)'  },
  ara:   { label: 'Ara Öğün',  Icon: Cookie,  color: '#10b981', bg: 'rgba(16,185,129,0.1)'  },
};

const getGreeting = () => {
  const h = new Date().getHours();
  if (h < 12) return 'Günaydın';
  if (h < 18) return 'İyi öğlenler';
  return 'İyi akşamlar';
};

const getTurkishDate = () => {
  const months = ['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
  const days   = ['Pazar','Pazartesi','Salı','Çarşamba','Perşembe','Cuma','Cumartesi'];
  const now = new Date();
  return `${days[now.getDay()]}, ${now.getDate()} ${months[now.getMonth()]}`;
};

const Dashboard = () => {
  const {
    profile, foods, exercises, geminiApiKey,
    aiInsight, setAiInsight,
    todayWater, updateTodayWater,
  } = useContext(AppContext);
  const [loadingInsight, setLoadingInsight] = useState(false);
  const navigate = useNavigate();

  const today = new Date().toISOString().split('T')[0];
  const todaysFoods     = foods.filter(f => f.date === today);
  const todaysExercises = exercises.filter(e => e.date === today);

  const totalConsumed = todaysFoods.reduce((a, f) => a + Number(f.calories), 0);
  const totalBurned   = todaysExercises.reduce((a, e) => a + Number(e.caloriesBurned), 0);
  const bmr           = profile.bmr || 1700;
  const remaining     = Math.max(bmr - totalConsumed + totalBurned, 0);
  const overBudget    = totalConsumed - totalBurned > bmr;

  // Ring
  const radius        = 64;
  const circumference = 2 * Math.PI * radius;
  const progress      = Math.min(totalConsumed / bmr, 1);
  const strokeDashoffset = circumference - progress * circumference;
  const ringColor     = overBudget ? '#ef4444' : 'url(#ringGradient)';

  // Streak
  const streak = useMemo(() => {
    let count = 0;
    const d = new Date();
    if (!foods.some(f => f.date === d.toISOString().split('T')[0])) {
      d.setDate(d.getDate() - 1);
    }
    while (true) {
      const ds = d.toISOString().split('T')[0];
      if (foods.some(f => f.date === ds)) { count++; d.setDate(d.getDate() - 1); }
      else break;
      if (count > 365) break;
    }
    return count;
  }, [foods]);

  const getMealFoods = (mealType) => todaysFoods.filter(f => f.mealType === mealType);

  // AI daily insight
  useEffect(() => {
    const fetch = async () => {
      if (!geminiApiKey || todaysFoods.length === 0) return;
      if (aiInsight.date === today && aiInsight.foodCount === todaysFoods.length) return;

      setLoadingInsight(true);
      try {
        const model = getGeminiModel(geminiApiKey);
        const foodList = todaysFoods.map(f => `${f.name} (${f.calories} kcal, ${f.mealType})`).join(', ');
        const prompt = `
          Kullanıcının günlük kalori hedefi: ${bmr} kcal.
          Bugün alınan kalori: ${totalConsumed} kcal. Yakılan: ${totalBurned} kcal.
          Yedikleri: ${foodList}

          Sen samimi, motive edici bir beslenme uzmanısın.
          Bu verilere bakarak 2-3 cümlelik değerlendirme yaz.
          Son olarak yarın için 1 cümlelik spesifik öneri ver.
          "Sen" diliyle hitap et. Sadece düz metin, markdown kullanma.
        `;
        const result = await model.generateContent(prompt);
        setAiInsight({ text: result.response.text().trim(), foodCount: todaysFoods.length, date: today });
      } catch (err) {
        console.error('Insight error:', err);
      } finally {
        setLoadingInsight(false);
      }
    };
    fetch();
  }, [todaysFoods.length, today, geminiApiKey]);

  const insightText = () => {
    if (todaysFoods.length === 0) return 'Bugün henüz bir şey girmedin. Güne sağlıklı bir öğünle başla!';
    if (loadingInsight) return 'Yapay zeka gününü analiz ediyor...';
    if (aiInsight.date === today && aiInsight.text) return aiInsight.text;
    if (!geminiApiKey) return 'AI yorumu için Profil ekranından Gemini API anahtarını gir.';
    return 'Analiz hazırlanıyor...';
  };

  return (
    <div className="animate-fade-in" style={{ padding: '1.25rem 1rem 2rem' }}>

      {/* Header */}
      <header style={{ marginBottom: '1.25rem' }}>
        <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.06em', marginBottom: '0.15rem' }}>
          {getTurkishDate()}
        </p>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <h1 className="gradient-text" style={{ fontSize: '1.55rem', marginBottom: 0 }}>
            {getGreeting()} 👋
          </h1>
          {streak > 0 && (
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.3rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.2)', borderRadius: '9999px', padding: '0.3rem 0.7rem' }}>
              <Flame size={13} style={{ color: '#ef4444' }} />
              <span style={{ fontSize: '0.75rem', fontWeight: 700, color: '#ef4444' }}>{streak} gün</span>
            </div>
          )}
        </div>
      </header>

      {/* Calorie Ring */}
      <div className="card" style={{ padding: '1.25rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '1.25rem' }}>
          <div style={{ position: 'relative', flexShrink: 0 }}>
            <svg width="148" height="148">
              <defs>
                <linearGradient id="ringGradient" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#3b82f6" />
                  <stop offset="100%" stopColor="#8b5cf6" />
                </linearGradient>
              </defs>
              <circle cx="74" cy="74" r={radius} fill="transparent" stroke="var(--progress-track)" strokeWidth="12" />
              <circle
                className="progress-ring__circle"
                cx="74" cy="74" r={radius}
                fill="transparent"
                stroke={ringColor}
                strokeWidth="12"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                strokeLinecap="round"
              />
            </svg>
            <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
              <div style={{ fontSize: '1.4rem', fontWeight: 800, color: overBudget ? 'var(--danger)' : 'var(--text-main)', lineHeight: 1 }}>
                {totalConsumed}
              </div>
              <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginTop: '2px' }}>/ {bmr} kcal</div>
              <div style={{ fontSize: '0.6rem', fontWeight: 700, color: overBudget ? 'var(--danger)' : 'var(--accent-primary)', marginTop: '2px' }}>
                {Math.round(progress * 100)}%
              </div>
            </div>
          </div>

          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: '0.55rem' }}>
            <StatRow icon={<Apple size={14} />} label="Alınan"  value={`${totalConsumed} kcal`} color="#f59e0b" />
            <StatRow icon={<Flame size={14} />} label="Yakılan" value={`${totalBurned} kcal`}   color="#ef4444" />
            <StatRow icon={<Activity size={14} />} label="Kalan" value={`${remaining} kcal`}    color="#10b981" />
          </div>
        </div>

        <div style={{ marginTop: '0.875rem' }}>
          <div className="progress-bar">
            <div className="progress-bar-fill" style={{
              width: `${progress * 100}%`,
              background: overBudget ? 'var(--danger)' : 'linear-gradient(90deg, var(--accent-primary), var(--accent-secondary))',
            }} />
          </div>
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.3rem' }}>
            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>0</span>
            <span style={{ fontSize: '0.6rem', fontWeight: 600, color: overBudget ? 'var(--danger)' : 'var(--text-muted)' }}>
              {overBudget ? `${totalConsumed - totalBurned - bmr} kcal fazla` : `${remaining} kcal kaldı`}
            </span>
            <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)' }}>{bmr}</span>
          </div>
        </div>
      </div>

      {/* Water Tracker */}
      <WaterTracker todayWater={todayWater} updateTodayWater={updateTodayWater} />

      {/* AI Insight */}
      <div className="card" style={{ borderLeft: '3px solid var(--accent-secondary)', padding: '1rem 1.25rem', marginBottom: '0.875rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <Sparkles size={15} style={{ color: 'var(--accent-secondary)', flexShrink: 0 }} className={loadingInsight ? 'animate-pulse' : ''} />
          <span style={{ fontSize: '0.72rem', fontWeight: 700, color: 'var(--accent-secondary)', textTransform: 'uppercase', letterSpacing: '0.06em' }}>AI Yorumu</span>
        </div>
        <p style={{ fontSize: '0.855rem', color: 'var(--text-soft)', lineHeight: 1.65 }}>{insightText()}</p>
      </div>

      {/* Meals */}
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', margin: '0.25rem 0 0.625rem' }}>
        <h2 style={{ margin: 0, fontSize: '0.95rem', fontWeight: 700 }}>Öğünler</h2>
        <button onClick={() => navigate('/add-food')} style={{ background: 'none', border: 'none', color: 'var(--accent-primary)', cursor: 'pointer', fontSize: '0.78rem', fontWeight: 600, display: 'flex', alignItems: 'center', gap: '0.2rem', padding: '0.25rem 0' }}>
          <Plus size={13} /> Yemek Ekle
        </button>
      </div>

      <div style={{ display: 'flex', flexDirection: 'column', gap: '0.45rem' }}>
        {['sabah', 'öğle', 'akşam', 'ara'].map(meal => (
          <MealCard key={meal} meal={meal} foods={getMealFoods(meal)} today={today} bmr={bmr} />
        ))}
      </div>
    </div>
  );
};

/* ─── Water Tracker ───────────────────────────────────────────────────────── */
const WaterTracker = ({ todayWater, updateTodayWater }) => {
  const TARGET = 8;
  const pct = Math.min(todayWater / TARGET, 1) * 100;

  return (
    <div className="card" style={{ padding: '0.875rem 1.25rem', marginBottom: '0.875rem' }}>
      <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '0.6rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
          <Droplets size={16} style={{ color: '#3b82f6' }} />
          <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>Su Takibi</span>
        </div>
        <span style={{ fontSize: '0.78rem', color: todayWater >= TARGET ? 'var(--success)' : 'var(--text-muted)', fontWeight: 600 }}>
          {todayWater} / {TARGET} bardak {todayWater >= TARGET ? '✓' : ''}
        </span>
      </div>

      {/* Drop icons */}
      <div style={{ display: 'flex', gap: '0.25rem', justifyContent: 'center', marginBottom: '0.7rem' }}>
        {Array.from({ length: TARGET }, (_, i) => (
          <Droplets
            key={i}
            size={24}
            className="water-drop"
            onClick={() => updateTodayWater(todayWater === i + 1 ? i : i + 1)}
            style={{
              color: i < todayWater ? '#3b82f6' : 'var(--border-light)',
              fill: i < todayWater ? 'rgba(59,130,246,0.25)' : 'transparent',
              transition: 'all 0.2s',
            }}
          />
        ))}
      </div>

      <div style={{ display: 'flex', alignItems: 'center', gap: '0.625rem' }}>
        <button
          onClick={() => updateTodayWater(todayWater - 1)}
          disabled={todayWater === 0}
          style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid var(--border-light)', background: 'var(--input-bg)', color: todayWater === 0 ? 'var(--border-light)' : 'var(--text-soft)', cursor: todayWater === 0 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', fontWeight: 700, transition: 'all 0.2s', flexShrink: 0 }}
        >−</button>
        <div className="progress-bar" style={{ flex: 1, height: 6, borderRadius: 6 }}>
          <div className="progress-bar-fill" style={{ width: `${pct}%`, background: todayWater >= TARGET ? 'var(--success)' : '#3b82f6', borderRadius: 6 }} />
        </div>
        <button
          onClick={() => updateTodayWater(todayWater + 1)}
          disabled={todayWater >= 12}
          style={{ width: 32, height: 32, borderRadius: '50%', border: '1px solid #3b82f6', background: 'rgba(59,130,246,0.1)', color: '#3b82f6', cursor: todayWater >= 12 ? 'not-allowed' : 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.1rem', fontWeight: 700, transition: 'all 0.2s', flexShrink: 0 }}
        >+</button>
      </div>
    </div>
  );
};

/* ─── Stat Row ───────────────────────────────────────────────────────────── */
const StatRow = ({ icon, label, value, color }) => (
  <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
    <div style={{ width: 26, height: 26, borderRadius: '7px', background: `${color}20`, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, color }}>
      {icon}
    </div>
    <div style={{ flex: 1 }}>
      <div style={{ fontSize: '0.65rem', color: 'var(--text-muted)', marginBottom: '1px' }}>{label}</div>
      <div style={{ fontSize: '0.85rem', fontWeight: 700 }}>{value}</div>
    </div>
  </div>
);

/* ─── Meal Card ──────────────────────────────────────────────────────────── */
const MealCard = ({ meal, foods, today, bmr }) => {
  const { geminiApiKey, mealInsights, setMealInsights, deleteFood } = useContext(AppContext);
  const [expanded, setExpanded] = useState(false);
  const [loading, setLoading]   = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const meta          = MEAL_META[meal];
  const totalCalories = foods.reduce((a, f) => a + Number(f.calories), 0);
  const cacheKey      = `${today}_${meal}`;
  const insight       = mealInsights[cacheKey];
  const mealRatio     = bmr > 0 ? Math.min(totalCalories / bmr, 1) : 0;

  const toggleExpand = async () => {
    const next = !expanded;
    setExpanded(next);
    if (next && foods.length > 0 && geminiApiKey) {
      if (!insight || insight.foodCount !== foods.length) fetchMealInsight();
    }
  };

  const fetchMealInsight = async () => {
    setLoading(true);
    setErrorMsg('');
    try {
      const model = getGeminiModel(geminiApiKey);
      const foodList = foods.map(f => `${f.name} (${f.calories} kcal)`).join(', ');
      const prompt = `
        Kullanıcı ${meta.label} öğününde şunları yedi: ${foodList}
        Bu öğünü kalp dostluğu, besin değeri dengesi ve genel sağlık açısından 100 üzerinden puanla.
        1 cümlelik samimi ve motive edici yorum yap. ("sen" diliyle)
        Sadece geçerli JSON döndür: {"score": number, "comment": "string"}
        Başka hiçbir şey yazma.
      `;
      const result = await model.generateContent(prompt);
      const data = extractJSON(result.response.text());
      setMealInsights(prev => ({ ...prev, [cacheKey]: { score: data.score, comment: data.comment, foodCount: foods.length } }));
    } catch (err) {
      console.error('Meal insight error:', err);
      setErrorMsg(err.message || 'Puan alınamadı.');
    } finally {
      setLoading(false);
    }
  };

  const scoreColor = (s) => s >= 80 ? 'var(--success)' : s >= 50 ? 'var(--warning)' : 'var(--danger)';

  return (
    <div className="card" style={{ padding: '0.875rem 1rem', marginBottom: 0, cursor: 'pointer' }} onClick={toggleExpand}>
      <div style={{ display: 'flex', alignItems: 'center', gap: '0.7rem' }}>
        <div style={{ width: 36, height: 36, borderRadius: '10px', background: meta.bg, display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
          <meta.Icon size={17} color={meta.color} />
        </div>
        <div style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
            <span style={{ fontWeight: 600, fontSize: '0.875rem' }}>{meta.label}</span>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
              {foods.length > 0 && <span style={{ fontSize: '0.78rem', fontWeight: 700, color: meta.color }}>{totalCalories} kcal</span>}
              <div style={{ transform: expanded ? 'rotate(180deg)' : 'rotate(0)', transition: 'transform 0.25s ease' }}>
                <ChevronDown size={15} color="var(--text-muted)" />
              </div>
            </div>
          </div>
          {foods.length > 0 ? (
            <div className="progress-bar" style={{ marginTop: '0.3rem', height: 3 }}>
              <div className="progress-bar-fill" style={{ width: `${mealRatio * 100}%`, background: meta.color }} />
            </div>
          ) : (
            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>Boş</span>
          )}
        </div>
      </div>

      {expanded && (
        <div className="animate-slide-down" style={{ marginTop: '0.75rem', paddingTop: '0.75rem', borderTop: '1px solid var(--border-color)' }} onClick={e => e.stopPropagation()}>
          {foods.length === 0 ? (
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', margin: 0 }}>Bu öğünde henüz yemek yok.</p>
          ) : (
            <>
              <ul style={{ listStyle: 'none', padding: 0, margin: '0 0 0.625rem', display: 'flex', flexDirection: 'column', gap: '0.3rem' }}>
                {foods.map(f => (
                  <li key={f.id} style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.35rem', flex: 1, minWidth: 0 }}>
                      {f.isHeartFriendly && <Heart size={10} style={{ color: 'var(--accent-secondary)', flexShrink: 0 }} fill="currentColor" />}
                      <span style={{ fontSize: '0.825rem', color: 'var(--text-soft)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{f.name}</span>
                    </div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', flexShrink: 0, marginLeft: '0.5rem' }}>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>{f.calories} kcal</span>
                      <button
                        onClick={() => deleteFood(f.id)}
                        style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.2rem', color: 'var(--text-muted)', borderRadius: '4px', display: 'flex', alignItems: 'center', transition: 'color 0.2s' }}
                        onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                        onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                      >
                        <Trash2 size={12} />
                      </button>
                    </div>
                  </li>
                ))}
              </ul>

              <div style={{ background: 'var(--subtle-bg)', padding: '0.625rem 0.75rem', borderRadius: '0.625rem' }}>
                {loading ? (
                  <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', fontSize: '0.78rem', color: 'var(--accent-secondary)' }}>
                    <Sparkles size={13} className="animate-pulse" /> Yapay zeka puanlıyor...
                  </div>
                ) : insight ? (
                  <div>
                    <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', marginBottom: '0.3rem' }}>
                      <span style={{ background: scoreColor(insight.score), color: '#fff', padding: '2px 7px', borderRadius: '10px', fontSize: '0.68rem', fontWeight: 700 }}>
                        {insight.score}/100
                      </span>
                      <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', fontWeight: 600 }}>AI Değerlendirmesi</span>
                    </div>
                    <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', margin: 0, lineHeight: 1.5 }}>{insight.comment}</p>
                  </div>
                ) : (
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-muted)', margin: 0 }}>
                    {geminiApiKey ? (errorMsg || 'Analiz için karta tıkla.') : 'API anahtarı girilmemiş.'}
                  </p>
                )}
              </div>
            </>
          )}
        </div>
      )}
    </div>
  );
};

export default Dashboard;
