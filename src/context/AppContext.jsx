import React, { createContext, useState, useEffect } from 'react';

export const AppContext = createContext();

const initialProfile = {
  age: 30,
  gender: 'male',
  height: 175,
  weight: 75,
  goalWeight: 70,
  activityLevel: 'moderate',
  bmr: 1700,
  targetCalories: 2000
};

export const AppProvider = ({ children }) => {
  // ─── Theme ───────────────────────────────────────────────────────────────
  const [theme, setTheme] = useState(() => localStorage.getItem('theme') || 'dark');

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
    localStorage.setItem('theme', theme);
  }, [theme]);

  const toggleTheme = () => setTheme(t => t === 'dark' ? 'light' : 'dark');

  // ─── Profile ─────────────────────────────────────────────────────────────
  const [profile, setProfile] = useState(() => {
    const saved = localStorage.getItem('profile');
    const parsed = saved ? JSON.parse(saved) : initialProfile;
    if (parsed.goalWeight === undefined) parsed.goalWeight = initialProfile.goalWeight;
    return parsed;
  });

  // ─── Foods ───────────────────────────────────────────────────────────────
  const [foods, setFoods] = useState(() => {
    const saved = localStorage.getItem('foods');
    return saved ? JSON.parse(saved) : [];
  });

  // ─── Exercises ───────────────────────────────────────────────────────────
  const [exercises, setExercises] = useState(() => {
    const saved = localStorage.getItem('exercises');
    return saved ? JSON.parse(saved) : [];
  });

  // ─── Weight history ───────────────────────────────────────────────────────
  const [weightHistory, setWeightHistory] = useState(() => {
    const saved = localStorage.getItem('weightHistory');
    return saved ? JSON.parse(saved) : [];
  });

  // ─── API Key ─────────────────────────────────────────────────────────────
  const [geminiApiKey, setGeminiApiKey] = useState(() => localStorage.getItem('geminiApiKey') || '');

  // ─── AI Insight ──────────────────────────────────────────────────────────
  const [aiInsight, setAiInsight] = useState(() => {
    const saved = localStorage.getItem('aiInsight');
    return saved ? JSON.parse(saved) : { text: '', foodCount: 0, date: '' };
  });

  const [mealInsights, setMealInsights] = useState(() => {
    const saved = localStorage.getItem('mealInsights');
    return saved ? JSON.parse(saved) : {};
  });

  // ─── Water log ───────────────────────────────────────────────────────────
  const [waterLog, setWaterLog] = useState(() => {
    const saved = localStorage.getItem('waterLog');
    return saved ? JSON.parse(saved) : [];
  });

  // ─── Persistence effects ─────────────────────────────────────────────────
  useEffect(() => { localStorage.setItem('profile', JSON.stringify(profile)); }, [profile]);
  useEffect(() => { localStorage.setItem('foods', JSON.stringify(foods)); }, [foods]);
  useEffect(() => { localStorage.setItem('exercises', JSON.stringify(exercises)); }, [exercises]);
  useEffect(() => { localStorage.setItem('weightHistory', JSON.stringify(weightHistory)); }, [weightHistory]);
  useEffect(() => { localStorage.setItem('aiInsight', JSON.stringify(aiInsight)); }, [aiInsight]);
  useEffect(() => { localStorage.setItem('mealInsights', JSON.stringify(mealInsights)); }, [mealInsights]);
  useEffect(() => { localStorage.setItem('waterLog', JSON.stringify(waterLog)); }, [waterLog]);

  // ─── Food actions ─────────────────────────────────────────────────────────
  const addFood = (food) => {
    setFoods(prev => [{ ...food, id: Date.now(), date: new Date().toISOString().split('T')[0] }, ...prev]);
  };
  const deleteFood = (id) => setFoods(prev => prev.filter(f => f.id !== id));

  // ─── Exercise actions ─────────────────────────────────────────────────────
  const addExercise = (exercise) => {
    setExercises(prev => [{ ...exercise, id: Date.now(), date: new Date().toISOString().split('T')[0] }, ...prev]);
  };
  const deleteExercise = (id) => setExercises(prev => prev.filter(e => e.id !== id));

  // ─── Weight actions ───────────────────────────────────────────────────────
  const addWeightRecord = (weight) => {
    const today = new Date().toISOString().split('T')[0];
    setWeightHistory(prev => {
      const filtered = prev.filter(w => w.date !== today);
      return [...filtered, { date: today, weight: parseFloat(weight) }]
        .sort((a, b) => new Date(a.date) - new Date(b.date));
    });
    setProfile(prev => ({ ...prev, weight: parseFloat(weight) }));
  };
  const deleteWeightRecord = (date) => setWeightHistory(prev => prev.filter(w => w.date !== date));

  // ─── Profile actions ──────────────────────────────────────────────────────
  const updateProfile = (newProfile) => setProfile(newProfile);
  const updateGeminiApiKey = (key) => {
    setGeminiApiKey(key);
    localStorage.setItem('geminiApiKey', key);
  };

  // ─── Water actions ────────────────────────────────────────────────────────
  const today = new Date().toISOString().split('T')[0];
  const todayWater = waterLog.find(w => w.date === today)?.glasses || 0;

  const updateTodayWater = (glasses) => {
    const g = Math.max(0, Math.min(12, glasses));
    setWaterLog(prev => {
      const filtered = prev.filter(w => w.date !== today);
      return [...filtered, { date: today, glasses: g }];
    });
  };

  // ─── Reset ────────────────────────────────────────────────────────────────
  const clearAllData = () => {
    setFoods([]);
    setExercises([]);
    setWeightHistory([]);
    setWaterLog([]);
    setAiInsight({ text: '', foodCount: 0, date: '' });
    setMealInsights({});
  };

  return (
    <AppContext.Provider value={{
      theme, toggleTheme,
      profile, updateProfile,
      foods, addFood, deleteFood,
      exercises, addExercise, deleteExercise,
      weightHistory, addWeightRecord, deleteWeightRecord,
      geminiApiKey, updateGeminiApiKey,
      aiInsight, setAiInsight,
      mealInsights, setMealInsights,
      todayWater, updateTodayWater,
      clearAllData,
    }}>
      {children}
    </AppContext.Provider>
  );
};
