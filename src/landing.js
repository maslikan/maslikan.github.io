const byId = id => document.getElementById(id);

function weatherIcon(code) {
  if (code === 0) return "☀️";
  if (code <= 3) return "⛅";
  if (code <= 48) return "🌫️";
  if (code <= 67) return "🌧️";
  if (code <= 77) return "❄️";
  if (code <= 82) return "🌦️";
  return "⛈️";
}

function renderWeather(data, label) {
  if (!data) return;
  if (label) byId("home-coord").textContent = label;
  if (data.current) {
    byId("w-temp").textContent = Math.round(data.current.temperature_2m) + "°C";
    byId("w-hum").textContent = Math.round(data.current.relative_humidity_2m) + "%";
    const rain = data.current.precipitation_probability ?? data.hourly?.precipitation_probability?.[0] ?? 0;
    byId("w-rain").textContent = Math.round(rain) + "%";
  }
  if (data.hourly?.time) {
    const now = Date.now();
    let html = "";
    let count = 0;
    for (let i = 0; i < data.hourly.time.length && count < 8; i++) {
      if (new Date(data.hourly.time[i]).getTime() >= now - 3600000 && i % 3 === 0) {
        const time = data.hourly.time[i].slice(11, 16);
        html += '<div class="h-item"><div class="h-time">' + time + '</div><div class="h-ico">' + weatherIcon(data.hourly.weather_code[i]) + '</div><div class="h-temp">' + Math.round(data.hourly.temperature_2m[i]) + '°C</div><div class="h-rain">💧' + Math.round(data.hourly.precipitation_probability[i] || 0) + '%</div></div>';
        count++;
      }
    }
    byId("hourly-strip").innerHTML = html || '<div class="loading-pill">Data tidak tersedia</div>';
  }
  if (data.daily?.time) {
    let html = "";
    data.daily.time.forEach((day, i) => {
      const dt = new Date(day + "T00:00:00");
      const dayLabel = i === 0 ? "Hari Ini" : dt.toLocaleDateString("id-ID", { weekday: "short", day: "numeric", month: "short" });
      html += '<div class="d-row"><div class="d-day">' + dayLabel + '</div><div class="d-ico">' + weatherIcon(data.daily.weather_code[i]) + '</div><div class="d-temp">' + Math.round(data.daily.temperature_2m_min[i]) + '°–' + Math.round(data.daily.temperature_2m_max[i]) + '°C</div><div class="d-rain">💧 ' + Math.round(data.daily.precipitation_probability_max[i] || 0) + '%</div></div>';
    });
    byId("daily-list").innerHTML = html;
  }
}

function fetchWeather(lat, lon, label) {
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat + "&longitude=" + lon +
    "&current=temperature_2m,relative_humidity_2m,precipitation_probability" +
    "&hourly=temperature_2m,precipitation_probability,weather_code" +
    "&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max" +
    "&timezone=auto&forecast_days=7";
  fetch(url).then(response => {
    if (!response.ok) throw new Error("Cuaca tidak tersedia");
    return response.json();
  }).then(data => {
    renderWeather(data, label);
    try {
      localStorage.setItem("bc2-weather-cache", JSON.stringify({ ts: Date.now(), lat, lon, label, data }));
    } catch (_) {}
  }).catch(() => {
    byId("hourly-strip").innerHTML = '<div class="loading-pill">Data cuaca belum tersedia.</div>';
    byId("daily-list").innerHTML = '<div class="loading-pill">Coba muat ulang beberapa saat lagi.</div>';
  });
}

function initWeather() {
  byId("home-date").textContent = "📆 " + new Date().toLocaleDateString("id-ID", {
    weekday: "long", day: "numeric", month: "short", year: "numeric"
  });
  try {
    const cached = JSON.parse(localStorage.getItem("bc2-weather-cache") || "null");
    if (cached?.data && Date.now() - cached.ts < 1800000) {
      renderWeather(cached.data, cached.label);
      if (cached.addr) byId("home-addr").textContent = cached.addr;
    }
  } catch (_) {}
  const fallback = () => {
    fetchWeather("-6.5474", "110.9843", "📍 -6.5474, 110.9843");
    byId("home-addr").textContent = "📌 Cluwak, Pati, Jawa Tengah (lokasi default)";
  };
  if (!navigator.geolocation) {
    fallback();
    return;
  }
  navigator.geolocation.getCurrentPosition(position => {
    const lat = position.coords.latitude.toFixed(4);
    const lon = position.coords.longitude.toFixed(4);
    fetchWeather(lat, lon, "📍 " + lat + ", " + lon);
    fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=" + lat + "&lon=" + lon + "&accept-language=id")
      .then(response => response.json())
      .then(result => {
        if (!result?.address) return;
        const a = result.address;
        const parts = [a.village || a.suburb || a.town || a.city_district, a.county || a.city || a.regency, a.state].filter(Boolean);
        const address = "📌 " + (parts.length ? parts.join(", ") : result.display_name);
        byId("home-addr").textContent = address;
        try {
          const cached = JSON.parse(localStorage.getItem("bc2-weather-cache") || "null");
          if (cached) {
            cached.addr = address;
            localStorage.setItem("bc2-weather-cache", JSON.stringify(cached));
          }
        } catch (_) {}
      }).catch(() => {});
  }, fallback, { enableHighAccuracy: false, maximumAge: 600000, timeout: 4000 });
}

const searchEntries = [
  { t: "Antraknosa (patek)", d: "Gejala dan pembahasan penyakit antraknosa pada cabai.", k: "penyakit jamur patek buah busuk bercak", u: "panduan.html#penyakit-antraknosa", c: "Penyakit", i: "🦠" },
  { t: "Layu fusarium", d: "Panduan mengenali gangguan layu fusarium.", k: "penyakit layu fusarium akar", u: "panduan.html#penyakit-fusarium", c: "Penyakit", i: "🍂" },
  { t: "Virus gemini", d: "Pembahasan penyakit gemini dan kaitannya dengan kutu kebul.", k: "penyakit virus kuning gemini keriting daun", u: "panduan.html#penyakit-gemini", c: "Penyakit", i: "🦠" },
  { t: "Bercak daun", d: "Kenali gangguan bercak pada daun cabai.", k: "penyakit bercak cercospora daun", u: "panduan.html#penyakit-bercak", c: "Penyakit", i: "🍃" },
  { t: "Busuk batang", d: "Panduan gangguan busuk batang pada tanaman cabai.", k: "penyakit busuk batang", u: "panduan.html#penyakit-busuk-batang", c: "Penyakit", i: "🌱" },
  { t: "Busuk daun", d: "Pembahasan penyakit busuk daun.", k: "penyakit busuk daun", u: "panduan.html#penyakit-busuk-daun", c: "Penyakit", i: "🍃" },
  { t: "Thrips", d: "Hama thrips dan pembahasan pengendaliannya.", k: "hama trips thrips daun keriting", u: "panduan.html#hama-thrips", c: "Hama", i: "🐛" },
  { t: "Tungau", d: "Kenali hama tungau pada tanaman cabai.", k: "hama mites tungau daun", u: "panduan.html#hama-tungau", c: "Hama", i: "🐜" },
  { t: "Kutu kebul", d: "Hama pengisap dan kaitannya dengan penularan virus gemini.", k: "hama kutu putih kebul bemisia", u: "panduan.html#hama-kutukebul", c: "Hama", i: "🪰" },
  { t: "Kutu daun", d: "Pembahasan hama kutu daun.", k: "hama aphid kutu daun", u: "panduan.html#hama-kutudaun", c: "Hama", i: "🐜" },
  { t: "Ulat", d: "Jenis gangguan ulat pada tanaman cabai.", k: "hama ulat daun grayak", u: "panduan.html#hama-ulat", c: "Hama", i: "🐛" },
  { t: "Ulat tanah", d: "Pembahasan hama ulat tanah.", k: "hama ulat tanah", u: "panduan.html#hama-ulat-tanah", c: "Hama", i: "🐛" },
  { t: "Lalat buah", d: "Hama lalat buah dan kerusakan pada buah cabai.", k: "hama lalat buah busuk buah", u: "panduan.html#hama-lalat", c: "Hama", i: "🪰" },
  { t: "Nematoda", d: "Gangguan nematoda pada perakaran.", k: "hama nematoda akar puru", u: "panduan.html#hama-nematoda", c: "Hama", i: "🪱" },
  { t: "Siput", d: "Pembahasan gangguan siput di kebun.", k: "hama siput bekicot", u: "panduan.html#hama-siput", c: "Hama", i: "🐌" },
  { t: "Abamectin / abamektin", d: "Indeks bahan aktif untuk hama pengisap, tungau, dan thrips.", k: "obat insektisida akarisida abamectin abamektin", u: "panduan.html#ba-abamectin", c: "Bahan aktif", i: "🧪" },
  { t: "Mancozeb / mankozeb", d: "Indeks bahan aktif fungisida mancozeb.", k: "obat fungisida mancozeb mankozeb", u: "panduan.html#ba-mancozeb", c: "Bahan aktif", i: "🧴" },
  { t: "Propineb (Antracol)", d: "Indeks bahan aktif fungisida propineb.", k: "obat fungisida propineb antracol", u: "panduan.html#ba-propineb", c: "Bahan aktif", i: "🧴" },
  { t: "Pemupukan cabai", d: "Panduan pemupukan musim hujan, kemarau, dan setelah panen.", k: "pupuk pemupukan nutrisi susulan kocor tabur", u: "pupuk.html", c: "Pemupukan", i: "🌿" },
  { t: "Penyemprotan fase vegetatif", d: "Panduan perawatan dan penyemprotan fase vegetatif 15–50 HST.", k: "semprot pestisida vegetatif 15 50 hst", u: "panduan.html#p3-veg", c: "Perawatan", i: "💧" },
  { t: "Penyemprotan fase generatif", d: "Panduan penyemprotan mulai fase generatif hingga panen.", k: "semprot pestisida generatif panen 50 hst", u: "panduan.html#p3-gen", c: "Perawatan", i: "🌶️" },
  { t: "Kalender HST Cabai", d: "Hitung umur tanaman dan lihat jadwal kegiatan berdasarkan HST.", k: "kalender jadwal hari setelah tanam pengingat", u: "kalender.html", c: "Kalender", i: "📅" },
  { t: "Aplikasi Terpadu", d: "Kalkulator pupuk, konversi tangki, ringkasan kebun, dan referensi OPT.", k: "kalkulator pupuk tangki kebun hama penyakit", u: "dashboard.html", c: "Aplikasi", i: "🧮" },
  { t: "Toko Pertanian", d: "Lihat katalog produk pertanian dan gunakan alur pemesanan yang tersedia.", k: "toko belanja produk obat pupuk nutrisi", u: "https://maslikan.github.io/budidaya-cabai-mas-udin/toko.html", c: "Toko", i: "🛒" },
  { t: "Panduan Lapangan", d: "Buka panduan lengkap budidaya cabai Metode Pembimbing Tani.", k: "buku sop budidaya tanam lahan panen", u: "panduan.html", c: "Panduan", i: "📗" }
];

function initSearch() {
  const input = byId("site-search-input");
  const form = byId("site-search-form");
  const results = byId("search-results");
  if (!input || !form || !results) return;
  const normalize = value => value.toLocaleLowerCase("id").normalize("NFD").replace(/[\u0300-\u036f]/g, "").trim();
  function render(query) {
    const q = normalize(query);
    if (!q) { results.hidden = true; results.innerHTML = ""; return; }
    const words = q.split(/\s+/).filter(Boolean);
    const found = searchEntries.map(entry => ({ entry, hay: normalize(entry.t + " " + entry.d + " " + entry.k) }))
      .map(item => ({ ...item, score: words.reduce((n, word) => n + (item.hay.includes(word) ? 1 : 0), 0) }))
      .filter(item => item.score > 0).sort((a, b) => b.score - a.score).slice(0, 8);
    results.innerHTML = "";
    results.hidden = false;
    if (!found.length) {
      results.innerHTML = '<div class="search-result"><span class="result-copy"><strong>Belum ada hasil</strong><small>Coba kata kunci lain, misalnya thrips, pupuk, atau antraknosa.</small></span></div>';
      return;
    }
    found.forEach(({ entry }) => {
      const link = document.createElement("a");
      link.className = "search-result";
      link.href = entry.u;
      const icon = document.createElement("span");
      icon.className = "result-icon";
      icon.textContent = entry.i;
      const copy = document.createElement("span");
      copy.className = "result-copy";
      const title = document.createElement("strong");
      title.textContent = entry.t;
      const description = document.createElement("small");
      description.textContent = entry.d;
      const type = document.createElement("span");
      type.className = "result-type";
      type.textContent = entry.c;
      copy.append(title, description);
      link.append(icon, copy, type);
      results.append(link);
    });
  }
  input.addEventListener("input", () => render(input.value));
  form.addEventListener("submit", event => {
    event.preventDefault();
    render(input.value);
    if (!input.value.trim()) input.focus();
    else results.querySelector("a")?.focus();
  });
}

function initPlantSummary() {
  let plantingDate = "";
  try { plantingDate = localStorage.getItem("bc2-plant-date") || ""; } catch (_) {}
  if (!plantingDate) return;
  const start = new Date(plantingDate + "T00:00:00");
  if (Number.isNaN(start.getTime())) return;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const hst = Math.floor((today.getTime() - start.getTime()) / 86400000);
  if (hst < 0) return;
  const phase = hst < 15 ? "Adaptasi" : hst < 50 ? "Vegetatif" : hst < 75 ? "Generatif awal" : "Produksi";
  byId("today-dashboard").hidden = false;
  byId("today-meta").textContent = "Tanggal tanam " + start.toLocaleDateString("id-ID", { day: "numeric", month: "long", year: "numeric" });
  byId("today-hst").textContent = hst + " HST";
  byId("today-fase").textContent = phase;
  byId("today-musim").textContent = "—";
  byId("today-populasi").textContent = "—";
  byId("today-detail").textContent = "Umur tanaman dihitung dari tanggal tanam yang tersimpan pada perangkat ini.";
}

initWeather();
initSearch();
initPlantSummary();
