# 🥗 Kalori Takip

> AI destekli kişisel kalori, beslenme ve sağlık takip uygulaması

Kalori Takip; yediğin yemekleri, yaptığın egzersizleri ve kilonu kayıt altına alman, Google Gemini yapay zekasıyla beslenme analizi yapman için geliştirilmiş sade ve işlevsel bir mobil web uygulamasıdır. Tamamen istemci taraflı çalışır — backend yoktur, tüm veriler tarayıcının localStorage'ında saklanır.

---

## ✨ Özellikler

### 📊 Ana Sayfa (Dashboard)
- Günlük kalori tüketimini gösteren animasyonlu halka grafik
- Alınan / Yakılan / Kalan kalori özeti
- Saate göre dinamik selamlama (Günaydın / İyi öğlenler / İyi akşamlar)
- Üst üste giriş yapılan gün sayısı (seri / streak) göstergesi
- Günlük su takibi (8 bardak hedef, tıklanabilir damla ikonları)
- Google Gemini ile otomatik günlük beslenme yorumu
- Öğün kartları (Kahvaltı, Öğle, Akşam, Ara Öğün) — AI sağlık puanı dahil
- Yemek silme

### 🍽️ Yemek Ekle
- Manuel isim + kalori girişi
- **AI kalori tahmini**: Yemek adını yaz, Gemini kalorisi ve kalp dostu olup olmadığını tahmin eder
- Öğün seçimi ve "Kalp Dostu" etiketleme

### 🏃 Egzersiz Ekle
- Hızlı egzersiz seçim etiketleri (Koşu, Yüzme, HIIT…)
- **AI kalori tahmini**: Egzersiz adı + süre → Gemini yakılan kaloriyi hesaplar
- Günün egzersiz geçmişi ve silme

### 📈 Analiz
- **4 istatistik kartı**: Günlük seri, ortalama kalori, hedefe ulaşılan gün, kalp dostu oranı
- Haftalık özet (alınan / yakılan / net fark)
- Haftalık kalori alımı bar grafiği (hedef çizgisi dahil)
- Haftalık egzersiz kalori bar grafiği
- Net kalori trend çizgisi
- Öğün bazlı kalori dağılımı (yüzde bar)
- **Kilo takibi**: form, interaktif grafik, hedef kilo referans çizgisi, geçmiş kayıtlar ve silme

### 👤 Profil & Ayarlar
- Kişisel bilgiler: yaş, cinsiyet, boy, kilo, hedef kilo, aktivite seviyesi
- **BMR hesaplama** (Mifflin-St Jeor formülü) — TDEE dahil
- **BMI hesaplayıcı** — renk kodlu durum göstergesi ve skala
- Hedef kiloya göre günlük kalori önerisi
- Google Gemini API anahtarı yönetimi
- Tüm verileri sıfırlama (3 saniyelik geri alma ile)

### 🎨 Tema
- **Dark / Light mode** geçişi — anlık, kayıt altında

---

## 🛠️ Teknoloji Yığını

| Katman | Teknoloji |
|--------|-----------|
| UI | React 19 + React Router 7 |
| Build | Vite 8 |
| Grafikler | Recharts 3 |
| İkonlar | Lucide React |
| AI | Google Gemini API (`@google/generative-ai`) |
| Stil | Saf CSS (CSS custom properties) |
| Veri | `localStorage` — backend yok |

---

## 🚀 Kurulum

### Gereksinimler
- Node.js 18+
- npm veya yarn

### Adımlar

```bash
# Repoyu klonla
git clone https://github.com/kullanici-adi/kalori-takip.git
cd kalori-takip

# Bağımlılıkları yükle
npm install

# Geliştirme sunucusunu başlat
npm run dev
```

Uygulama `http://localhost:5173` adresinde açılır.

### Build

```bash
npm run build      # Üretim build'i → dist/
npm run preview    # Build'i lokal önizle
```

---

## 🤖 AI Kurulumu (Google Gemini)

AI özellikleri (kalori tahmini, beslenme yorumu, öğün puanlama) için ücretsiz bir Google Gemini API anahtarı gereklidir.

1. [Google AI Studio](https://aistudio.google.com/app/apikey) adresine git
2. "Create API Key" ile ücretsiz anahtar oluştur
3. Uygulamada **Profil** sekmesini aç
4. API anahtarını ilgili alana gir ve kaydet

> API anahtarı yalnızca tarayıcının `localStorage`'ında saklanır, hiçbir sunucuya gönderilmez.

**AI olmadan da kullanılabilir** — yalnızca kalori tahmini ve yorum özellikleri devre dışı kalır.

---

## 📁 Proje Yapısı

```
src/
├── assets/               # Statik görseller
├── components/
│   ├── BottomNav.jsx     # Alt navigasyon çubuğu
│   └── Layout.jsx        # Sayfa düzeni + tema toggle
├── context/
│   └── AppContext.jsx    # Global state (React Context + localStorage)
├── pages/
│   ├── Dashboard.jsx     # Ana sayfa
│   ├── AddFood.jsx       # Yemek ekleme
│   ├── AddExercise.jsx   # Egzersiz ekleme
│   ├── Analytics.jsx     # Analiz & kilo takibi
│   └── Profile.jsx       # Profil & ayarlar
├── utils/
│   └── ai.js             # Gemini API yardımcısı (retry, model cache, JSON parse)
├── App.jsx               # Rota yapısı
├── index.css             # Global stiller + dark/light tema değişkenleri
└── main.jsx              # Uygulama giriş noktası
```

---

## 🔒 Gizlilik

- Tüm veriler yalnızca **tarayıcında** saklanır
- Gemini API istekleri doğrudan Google'a gönderilir; herhangi bir aracı sunucu yoktur
- API anahtarın `localStorage`'dan çıkarılabilir; Profil sayfasından silebilir veya Tüm Verileri Temizle'yi kullanabilirsin

---

## 📄 Lisans

MIT — dilediğin gibi kullanabilirsin.
