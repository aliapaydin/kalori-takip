import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { PlusCircle, Heart, Sparkles, AlertCircle, CheckCircle } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getGeminiModel, extractJSON } from '../utils/ai';

const MEAL_OPTIONS = [
  { value: 'sabah', label: 'Kahvaltı' },
  { value: 'öğle',  label: 'Öğle Yemeği' },
  { value: 'akşam', label: 'Akşam Yemeği' },
  { value: 'ara',   label: 'Ara Öğün' },
];

const AddFood = () => {
  const { addFood, geminiApiKey } = useContext(AppContext);
  const navigate = useNavigate();

  const [name, setName]                   = useState('');
  const [calories, setCalories]           = useState('');
  const [mealType, setMealType]           = useState('sabah');
  const [isHeartFriendly, setIsHeartFriendly] = useState(false);
  const [loadingAI, setLoadingAI]         = useState(false);
  const [aiError, setAiError]             = useState('');
  const [aiFilled, setAiFilled]           = useState(false);
  const [success, setSuccess]             = useState(false);

  const handleAIFetch = async () => {
    if (!name.trim()) { setAiError('Lütfen önce bir yemek adı girin.'); return; }
    if (!geminiApiKey) { setAiError('Lütfen Profil sayfasından API anahtarınızı girin.'); return; }

    setLoadingAI(true);
    setAiError('');
    setAiFilled(false);

    try {
      const model = getGeminiModel(geminiApiKey);

      const prompt = `
        Kullanıcı şu yemeği yedi: "${name}".
        Bu yemeğin tahmini kalorisini ve genel olarak kalp dostu (sağlıklı yağlar, düşük sodyum vs.) olup olmadığını belirle.
        Sadece geçerli bir JSON döndür. Format:
        {"calories": number, "isHeartFriendly": boolean}
        Açıklama veya markdown ekleme.
      `;

      const result = await model.generateContent(prompt);
      const data = extractJSON(result.response.text());

      if (data.calories !== undefined) setCalories(data.calories.toString());
      if (data.isHeartFriendly !== undefined) setIsHeartFriendly(data.isHeartFriendly);
      setAiFilled(true);
    } catch (err) {
      console.error('AI Error:', err);
      const msg = err?.message || '';
      if (msg.includes('API key not valid') || msg.includes('403')) {
        setAiError('API anahtarı geçersiz. Profil ekranından kontrol edin.');
      } else {
        setAiError('Yapay zeka hatası: ' + msg);
      }
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !calories) return;

    addFood({ name, calories: Number(calories), mealType, isHeartFriendly });
    setSuccess(true);
    setTimeout(() => navigate('/'), 600);
  };

  return (
    <div className="animate-fade-in" style={{ padding: '1.25rem 1rem 2rem' }}>
      <header style={{ marginBottom: '1.25rem' }}>
        <h1>Yemek Ekle</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Bugün ne yedin?</p>
      </header>

      {aiError && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem', marginBottom: '1rem', color: 'var(--danger)', fontSize: '0.85rem' }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          {aiError}
        </div>
      )}

      {aiFilled && !aiError && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem', marginBottom: '1rem', color: 'var(--success)', fontSize: '0.85rem' }}>
          <CheckCircle size={15} style={{ flexShrink: 0 }} />
          AI kalori ve sağlık bilgisini doldurdu. İstersen düzenleyebilirsin.
        </div>
      )}

      <form onSubmit={handleSubmit} className="card">
        <div className="form-group">
          <label className="form-label">Yemek Adı & Miktar</label>
          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <input
              type="text"
              className="form-input"
              style={{ flex: 1 }}
              placeholder="Örn: 1.5 porsiyon iskender"
              value={name}
              onChange={e => { setName(e.target.value); setAiFilled(false); setAiError(''); }}
              required
            />
            <button
              type="button"
              onClick={handleAIFetch}
              disabled={loadingAI}
              title="AI ile kalori tahmin et"
              style={{
                width: 46, height: 46, borderRadius: 'var(--radius-sm)', border: '1px solid var(--accent-secondary)',
                background: 'rgba(139,92,246,0.1)', color: 'var(--accent-secondary)', cursor: 'pointer',
                display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0, transition: 'all 0.2s'
              }}
            >
              <Sparkles size={18} className={loadingAI ? 'animate-spin' : ''} />
            </button>
          </div>
        </div>

        <div className="form-group">
          <label className="form-label">Kalori (kcal)</label>
          <input
            type="number"
            className="form-input"
            placeholder="Örn: 500"
            value={calories}
            onChange={e => setCalories(e.target.value)}
            required
          />
        </div>

        <div className="form-group">
          <label className="form-label">Öğün</label>
          <select className="form-select" value={mealType} onChange={e => setMealType(e.target.value)}>
            {MEAL_OPTIONS.map(o => <option key={o.value} value={o.value}>{o.label}</option>)}
          </select>
        </div>

        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', padding: '0.75rem', background: 'rgba(139,92,246,0.07)', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(139,92,246,0.15)', marginBottom: '1rem', cursor: 'pointer' }}
          onClick={() => setIsHeartFriendly(v => !v)}>
          <div style={{ width: 20, height: 20, borderRadius: '4px', border: `2px solid ${isHeartFriendly ? 'var(--accent-secondary)' : 'var(--border-light)'}`, background: isHeartFriendly ? 'var(--accent-secondary)' : 'transparent', display: 'flex', alignItems: 'center', justifyContent: 'center', transition: 'all 0.2s', flexShrink: 0 }}>
            {isHeartFriendly && <CheckCircle size={13} color="#fff" />}
          </div>
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem' }}>
            <Heart size={15} style={{ color: 'var(--accent-secondary)' }} />
            <span style={{ fontSize: '0.875rem', color: 'var(--text-soft)' }}>Kalp Dostu</span>
          </div>
          <span style={{ marginLeft: 'auto', fontSize: '0.75rem', color: 'var(--text-muted)' }}>Sağlıklı yağ, düşük tuz</span>
        </div>

        <button type="submit" className="btn" style={{ background: success ? 'linear-gradient(135deg, var(--success), #059669)' : undefined }}>
          {success ? <CheckCircle size={20} /> : <PlusCircle size={20} />}
          {success ? 'Eklendi!' : 'Ekle'}
        </button>
      </form>
    </div>
  );
};

export default AddFood;
