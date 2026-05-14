import React, { useState, useContext } from 'react';
import { AppContext } from '../context/AppContext';
import { Activity, PlusCircle, Sparkles, AlertCircle, CheckCircle, Trash2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import { getGeminiModel, extractJSON } from '../utils/ai';

const EXERCISE_SUGGESTIONS = ['Koşu', 'Yürüyüş', 'Bisiklet', 'Yüzme', 'Pilates', 'Yoga', 'HIIT', 'Ağırlık'];

const AddExercise = () => {
  const { addExercise, exercises, deleteExercise, geminiApiKey } = useContext(AppContext);
  const navigate = useNavigate();

  const [name, setName]                   = useState('');
  const [duration, setDuration]           = useState('');
  const [caloriesBurned, setCaloriesBurned] = useState('');
  const [loadingAI, setLoadingAI]         = useState(false);
  const [aiError, setAiError]             = useState('');
  const [aiFilled, setAiFilled]           = useState(false);
  const [success, setSuccess]             = useState(false);

  const today = new Date().toISOString().split('T')[0];
  const todaysExercises = exercises.filter(e => e.date === today);

  const handleAIFetch = async () => {
    if (!name.trim()) { setAiError('Lütfen önce egzersiz adını girin.'); return; }
    if (!geminiApiKey) { setAiError('Lütfen Profil sayfasından API anahtarınızı girin.'); return; }

    setLoadingAI(true);
    setAiError('');
    setAiFilled(false);

    try {
      const model = await getGeminiModel(geminiApiKey);
      const dur = duration ? `${duration} dakika` : 'süre belirtilmedi';
      const prompt = `
        Kullanıcı şu egzersizi yaptı: "${name}", süre: ${dur}.
        Ortalama bir kişi için bu egzersizin yaklaşık yakılan kalorisini tahmin et.
        Sadece geçerli bir JSON döndür. Format:
        {"caloriesBurned": number}
        Açıklama veya markdown ekleme.
      `;
      const result = await model.generateContent(prompt);
      const data = extractJSON(result.response.text());
      if (data.caloriesBurned !== undefined) setCaloriesBurned(data.caloriesBurned.toString());
      setAiFilled(true);
    } catch (err) {
      console.error('AI Error:', err);
      setAiError('Yapay zeka hatası: ' + (err?.message || ''));
    } finally {
      setLoadingAI(false);
    }
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    if (!name || !caloriesBurned) return;
    addExercise({ name, duration: Number(duration), caloriesBurned: Number(caloriesBurned) });
    setSuccess(true);
    setTimeout(() => {
      setName(''); setDuration(''); setCaloriesBurned('');
      setAiFilled(false); setSuccess(false);
    }, 800);
  };

  return (
    <div className="animate-fade-in" style={{ padding: '1.25rem 1rem 2rem' }}>
      <header style={{ marginBottom: '1.25rem' }}>
        <h1>Egzersiz Ekle</h1>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.875rem' }}>Bugün nasıl hareket ettin?</p>
      </header>

      {/* Quick suggestions */}
      <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap', marginBottom: '1rem' }}>
        {EXERCISE_SUGGESTIONS.map(s => (
          <button
            key={s}
            type="button"
            onClick={() => { setName(s); setAiFilled(false); setAiError(''); }}
            style={{
              background: name === s ? 'rgba(59,130,246,0.15)' : 'rgba(255,255,255,0.04)',
              border: `1px solid ${name === s ? 'var(--accent-primary)' : 'var(--border-light)'}`,
              color: name === s ? 'var(--accent-primary)' : 'var(--text-muted)',
              borderRadius: '9999px', padding: '0.3rem 0.75rem', fontSize: '0.78rem',
              cursor: 'pointer', fontWeight: 500, transition: 'all 0.2s'
            }}
          >
            {s}
          </button>
        ))}
      </div>

      {aiError && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.25)', borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem', marginBottom: '1rem', color: 'var(--danger)', fontSize: '0.85rem' }}>
          <AlertCircle size={15} style={{ flexShrink: 0 }} />
          {aiError}
        </div>
      )}

      {aiFilled && !aiError && (
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', background: 'rgba(16,185,129,0.1)', border: '1px solid rgba(16,185,129,0.25)', borderRadius: 'var(--radius-md)', padding: '0.75rem 1rem', marginBottom: '1rem', color: 'var(--success)', fontSize: '0.85rem' }}>
          <CheckCircle size={15} style={{ flexShrink: 0 }} />
          AI kalori tahminini doldurdu. İstersen düzenleyebilirsin.
        </div>
      )}

      <form onSubmit={handleSubmit} className="card">
        <div className="form-group">
          <label className="form-label">Egzersiz Adı</label>
          <input
            type="text"
            className="form-input"
            placeholder="Örn: Koşu, Yürüyüş, HIIT"
            value={name}
            onChange={e => { setName(e.target.value); setAiFilled(false); setAiError(''); }}
            required
          />
        </div>

        <div style={{ display: 'flex', gap: '0.75rem' }}>
          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Süre (dk)</label>
            <input
              type="number"
              className="form-input"
              placeholder="Örn: 45"
              value={duration}
              onChange={e => { setDuration(e.target.value); setAiFilled(false); }}
            />
          </div>

          <div className="form-group" style={{ flex: 1 }}>
            <label className="form-label">Yakılan Kalori</label>
            <div style={{ display: 'flex', gap: '0.4rem' }}>
              <input
                type="number"
                className="form-input"
                placeholder="kcal"
                value={caloriesBurned}
                onChange={e => setCaloriesBurned(e.target.value)}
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
        </div>

        <button type="submit" className="btn" style={{ marginTop: '0.5rem', background: success ? 'linear-gradient(135deg, var(--success), #059669)' : undefined }}>
          {success ? <CheckCircle size={20} /> : <PlusCircle size={20} />}
          {success ? 'Eklendi!' : 'Ekle'}
        </button>
      </form>

      {/* Today's exercises list */}
      {todaysExercises.length > 0 && (
        <div style={{ marginTop: '0.5rem' }}>
          <h2 style={{ fontSize: '0.95rem', marginBottom: '0.5rem', color: 'var(--text-soft)' }}>Bugünkü Egzersizler</h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.4rem' }}>
            {todaysExercises.map(ex => (
              <div key={ex.id} className="card" style={{ padding: '0.75rem 1rem', marginBottom: 0, display: 'flex', alignItems: 'center', gap: '0.75rem' }}>
                <div style={{ width: 36, height: 36, borderRadius: '10px', background: 'rgba(59,130,246,0.1)', display: 'flex', alignItems: 'center', justifyContent: 'center', flexShrink: 0 }}>
                  <Activity size={16} style={{ color: 'var(--accent-primary)' }} />
                </div>
                <div style={{ flex: 1 }}>
                  <div style={{ fontWeight: 600, fontSize: '0.875rem' }}>{ex.name}</div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {ex.duration ? `${ex.duration} dk • ` : ''}{ex.caloriesBurned} kcal yakıldı
                  </div>
                </div>
                <button
                  onClick={() => deleteExercise(ex.id)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', padding: '0.35rem', color: 'var(--text-muted)', borderRadius: '6px', display: 'flex', alignItems: 'center', transition: 'color 0.2s' }}
                  onMouseEnter={e => e.currentTarget.style.color = 'var(--danger)'}
                  onMouseLeave={e => e.currentTarget.style.color = 'var(--text-muted)'}
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
};

export default AddExercise;
