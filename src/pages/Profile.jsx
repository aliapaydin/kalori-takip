import React, { useState, useContext, useRef, useEffect } from 'react';
import { AppContext } from '../context/AppContext';
import { Settings, CheckCircle, Key, Trash2, XCircle, Target, Zap, Scale } from 'lucide-react';

const ACTIVITY_LEVELS = [
  { value: 'sedentary',   label: 'Hareketsiz',     desc: 'Masa başı iş' },
  { value: 'light',       label: 'Az Hareketli',    desc: 'Haftada 1-3 gün' },
  { value: 'moderate',    label: 'Orta Hareketli',  desc: 'Haftada 3-5 gün' },
  { value: 'active',      label: 'Çok Hareketli',   desc: 'Haftada 6-7 gün' },
  { value: 'very_active', label: 'Aşırı Hareketli', desc: 'Fiziksel iş' },
];

const MULTIPLIERS = { sedentary: 1.2, light: 1.375, moderate: 1.55, active: 1.725, very_active: 1.9 };

const calcBMR = (data) => {
  let bmr = (10 * data.weight) + (6.25 * data.height) - (5 * data.age);
  bmr = data.gender === 'male' ? bmr + 5 : bmr - 161;
  return Math.round(bmr * (MULTIPLIERS[data.activityLevel] || 1.55));
};

const calcBMI = (weight, height) => {
  if (!weight || !height) return null;
  return (weight / ((height / 100) ** 2)).toFixed(1);
};

const bmiStatus = (bmi) => {
  const v = parseFloat(bmi);
  if (v < 18.5) return { label: 'Zayıf',         color: 'var(--warning)' };
  if (v < 25)   return { label: 'Normal',         color: 'var(--success)' };
  if (v < 30)   return { label: 'Fazla Kilolu',   color: 'var(--warning)' };
  return           { label: 'Obez',           color: 'var(--danger)'  };
};

const Profile = () => {
  const { profile, updateProfile, geminiApiKey, updateGeminiApiKey, clearAllData } = useContext(AppContext);
  const [formData, setFormData]       = useState(profile);
  const [apiKeyInput, setApiKeyInput] = useState(geminiApiKey);
  const [saved, setSaved]             = useState(false);
  const [clearCountdown, setClearCountdown] = useState(null);
  const countdownRef = useRef(null);

  const previewBMR = calcBMR(formData);
  const bmi        = calcBMI(formData.weight, formData.height);
  const status     = bmi ? bmiStatus(bmi) : null;

  const weightDiff     = formData.weight - (formData.goalWeight || formData.weight);
  const goalCalories   = weightDiff > 0 ? Math.round(previewBMR - 500) : weightDiff < 0 ? Math.round(previewBMR + 300) : previewBMR;

  const handleSubmit = (e) => {
    e.preventDefault();
    updateProfile({ ...formData, bmr: previewBMR });
    updateGeminiApiKey(apiKeyInput);
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const handleClearDataClick = () => {
    if (clearCountdown !== null) {
      if (clearCountdown === 'Silindi!') return;
      clearInterval(countdownRef.current);
      setClearCountdown(null);
      return;
    }
    setClearCountdown(3);
    countdownRef.current = setInterval(() => {
      setClearCountdown(prev => {
        if (prev <= 1) { clearInterval(countdownRef.current); clearAllData(); return 'Silindi!'; }
        return prev - 1;
      });
    }, 1000);
  };

  useEffect(() => {
    if (clearCountdown === 'Silindi!') {
      const t = setTimeout(() => setClearCountdown(null), 2000);
      return () => clearTimeout(t);
    }
  }, [clearCountdown]);

  useEffect(() => () => clearInterval(countdownRef.current), []);

  const set = (key, val) => setFormData(prev => ({ ...prev, [key]: val }));

  return (
    <div className="animate-fade-in" style={{ padding: '1.25rem 1rem 2rem' }}>
      <header style={{ marginBottom: '1.25rem' }}>
        <h1>Profil & Ayarlar</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Kişisel bilgilerini ve API ayarlarını güncelle.</p>
      </header>

      <form onSubmit={handleSubmit} className="card">
        {/* Age & Gender */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Yaş</label>
            <input type="number" className="form-input" value={formData.age} onChange={e => set('age', Number(e.target.value))} />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Cinsiyet</label>
            <select className="form-select" value={formData.gender} onChange={e => set('gender', e.target.value)}>
              <option value="male">Erkek</option>
              <option value="female">Kadın</option>
            </select>
          </div>
        </div>

        {/* Height & Current Weight */}
        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Boy (cm)</label>
            <input type="number" className="form-input" value={formData.height} onChange={e => set('height', Number(e.target.value))} />
          </div>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Mevcut Kilo (kg)</label>
            <input type="number" step="0.1" className="form-input" value={formData.weight} onChange={e => set('weight', Number(e.target.value))} />
          </div>
        </div>

        {/* Goal Weight */}
        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Target size={12} /> Hedef Kilo (kg)
          </label>
          <input type="number" step="0.1" className="form-input" placeholder="Örn: 70"
            value={formData.goalWeight || ''}
            onChange={e => set('goalWeight', Number(e.target.value))} />
          {formData.goalWeight && formData.weight !== formData.goalWeight && (
            <p style={{ fontSize: '0.72rem', color: weightDiff > 0 ? 'var(--warning)' : 'var(--success)', marginTop: '0.35rem', fontWeight: 500 }}>
              {weightDiff > 0
                ? `${weightDiff.toFixed(1)} kg vermek → ~${goalCalories} kcal/gün hedefle`
                : `${Math.abs(weightDiff).toFixed(1)} kg almak → ~${goalCalories} kcal/gün hedefle`}
            </p>
          )}
        </div>

        {/* Activity Level */}
        <div className="form-group">
          <label className="form-label">Aktivite Seviyesi</label>
          <select className="form-select" value={formData.activityLevel} onChange={e => set('activityLevel', e.target.value)}>
            {ACTIVITY_LEVELS.map(l => (
              <option key={l.value} value={l.value}>{l.label} — {l.desc}</option>
            ))}
          </select>
        </div>

        <div className="divider" />

        {/* API Key */}
        <div className="form-group">
          <label className="form-label" style={{ display: 'flex', alignItems: 'center', gap: '0.3rem' }}>
            <Key size={12} /> Gemini API Anahtarı
          </label>
          <input type="password" className="form-input" placeholder="AI özellikleri için API key"
            value={apiKeyInput} onChange={e => setApiKeyInput(e.target.value)} />
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.35rem' }}>
            <a href="https://aistudio.google.com/app/apikey" target="_blank" rel="noreferrer" style={{ color: 'var(--accent-primary)' }}>
              aistudio.google.com
            </a>
            {' '}adresinden ücretsiz alabilirsin.
          </p>
        </div>

        <button type="submit" className="btn" style={{ background: saved ? 'linear-gradient(135deg, var(--success), #059669)' : undefined }}>
          {saved ? <CheckCircle size={18} /> : <Settings size={18} />}
          {saved ? 'Kaydedildi!' : 'Güncelle & Hesapla'}
        </button>
      </form>

      {/* BMR + BMI Cards */}
      <div style={{ display: 'grid', gridTemplateColumns: bmi ? '1fr 1fr' : '1fr', gap: '0.5rem', marginBottom: '0.875rem' }}>
        {/* BMR Card */}
        <div className="card" style={{ textAlign: 'center', padding: '1.25rem 1rem', marginBottom: 0 }}>
          <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em', marginBottom: '0.5rem' }}>
            Günlük Kalori
          </p>
          <div className="gradient-text" style={{ fontSize: '2.2rem', fontWeight: 800, lineHeight: 1 }}>
            {profile.bmr}
          </div>
          <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.25rem' }}>kcal / gün</p>
          <p style={{ fontSize: '0.68rem', color: 'var(--text-muted)', marginTop: '0.4rem' }}>Kilo koruma (TDEE)</p>

          {profile.goalWeight && profile.weight !== profile.goalWeight && (
            <div style={{ marginTop: '0.625rem', paddingTop: '0.625rem', borderTop: '1px solid var(--border-color)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem' }}>
              <Zap size={13} style={{ color: 'var(--warning)' }} />
              <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--warning)' }}>{goalCalories} kcal/gün</span>
              <span style={{ fontSize: '0.68rem', color: 'var(--text-muted)' }}>hedef</span>
            </div>
          )}
        </div>

        {/* BMI Card */}
        {bmi && status && (
          <div className="card" style={{ textAlign: 'center', padding: '1.25rem 1rem', marginBottom: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.35rem', marginBottom: '0.5rem' }}>
              <Scale size={13} style={{ color: 'var(--text-muted)' }} />
              <p style={{ fontSize: '0.65rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.05em' }}>
                Vücut Kitle İndeksi
              </p>
            </div>
            <div style={{ fontSize: '2.2rem', fontWeight: 800, color: status.color, lineHeight: 1 }}>
              {bmi}
            </div>
            <div style={{ display: 'inline-flex', alignItems: 'center', marginTop: '0.4rem', background: `${status.color}18`, border: `1px solid ${status.color}35`, borderRadius: '9999px', padding: '0.2rem 0.7rem' }}>
              <span style={{ fontSize: '0.72rem', fontWeight: 700, color: status.color }}>{status.label}</span>
            </div>
            <BMIScale bmi={parseFloat(bmi)} />
          </div>
        )}
      </div>

      {/* Clear Data */}
      <div style={{ textAlign: 'center', marginTop: '0.5rem' }}>
        <button
          onClick={handleClearDataClick}
          className="btn"
          style={{
            background: clearCountdown === 'Silindi!' ? 'var(--success)' : clearCountdown !== null ? 'var(--danger)' : 'transparent',
            border: clearCountdown === 'Silindi!' ? '1px solid var(--success)' : '1px solid var(--danger)',
            color: clearCountdown !== null ? '#fff' : 'var(--danger)',
          }}
        >
          {clearCountdown === 'Silindi!' ? <><CheckCircle size={17} /> Silindi!</>
           : clearCountdown !== null    ? <><XCircle size={17} /> İptal ({clearCountdown})</>
           : <><Trash2 size={17} /> Tüm Verileri Temizle</>}
        </button>
        <p style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>
          {clearCountdown !== null && clearCountdown !== 'Silindi!'
            ? 'İptal etmek için tekrar tıkla.'
            : 'Profil ve API anahtarı korunur, sadece yiyecek/egzersiz/kilo verileri silinir.'}
        </p>
      </div>
    </div>
  );
};

/* ─── BMI Scale ────────────────────────────────────────────────────────────── */
const BMIScale = ({ bmi }) => {
  // 15 → 40 range
  const min = 15, max = 40;
  const pct = Math.min(Math.max(((bmi - min) / (max - min)) * 100, 0), 100);

  return (
    <div style={{ marginTop: '0.75rem', position: 'relative' }}>
      <div style={{ height: 6, borderRadius: 6, background: 'linear-gradient(90deg, #3b82f6 0%, #10b981 30%, #f59e0b 60%, #ef4444 100%)', position: 'relative' }}>
        <div style={{ position: 'absolute', top: '50%', left: `${pct}%`, transform: 'translate(-50%, -50%)', width: 10, height: 10, borderRadius: '50%', background: '#fff', border: '2px solid #334155', boxShadow: '0 1px 4px rgba(0,0,0,0.3)' }} />
      </div>
      <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '0.25rem' }}>
        <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>15</span>
        <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>25</span>
        <span style={{ fontSize: '0.55rem', color: 'var(--text-muted)' }}>40</span>
      </div>
    </div>
  );
};

export default Profile;
