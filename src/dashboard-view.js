import { calcHst, CONDITION_LABELS } from "./gardens.js";

function getSpraySchedule(hst, musim) {
  const isKemarau = musim === "kemarau";
  if (hst === null || hst <= 14) {
    return {
      phase: "0–14 HST (Adaptasi)",
      items: [
        "Tidak ada aktivitas penyemprotan rutin pada 1–15 HST.",
        "Fokus pengocoran Phosphate + Asam Amino (5, 10, 15 HST) dan pemasangan ajir."
      ]
    };
  }
  if (hst <= 50) {
    return {
      phase: `15–50 HST (Vegetatif • ${isKemarau ? "Kemarau" : "Hujan"})`,
      items: [
        isKemarau
          ? "Insektisida Imidakloprid (10–15 ml/tangki) — kendali thrips & kutu kebul"
          : "Insektisida Abamectin (10–15 ml/tangki) — kendali tungau, thrips & kutu",
        "Fungisida Propineb / Antracol (2 sdm/tangki) — cegah bercak & busuk daun",
        "Pupuk daun pelengkap cair (50 ml/tangki) • Interval 3–4 hari sekali"
      ]
    };
  }
  const items = [
    "Fungisida kontak Mancozeb (2–3 sdm/tangki) + Insektisida Sipermetrin (15–20 ml/tangki)",
    "Kalium cair (50 ml/tangki) + Phosphate / MKP (3 sdm/tangki) • Interval 3–4 hari"
  ];
  if (!isKemarau) {
    items.splice(1, 0, "Fungisida sistemik Azoksistrobin (10–15 ml/tangki) — khusus musim hujan");
  }
  return {
    phase: `50+ HST (Generatif • ${isKemarau ? "Kemarau" : "Hujan"})`,
    items
  };
}

function getPupukSchedule(hst, musim) {
  const isKemarau = musim === "kemarau";
  if (hst === null || hst <= 15) {
    return {
      phase: "5, 10, 15 HST (Kocor Awal)",
      items: [
        "Phosphate kristal bebas chlor (3 sdm/tangki 20L) + Asam Amino (50 ml/20L air)",
        "Aplikasi kocor di lubang tanam: 100–150 ml per tanaman"
      ]
    };
  }
  if (hst <= 22) {
    return {
      phase: "20 HST (Kocor Seragam)",
      items: [
        "KNO3 Merah (200 g) + NPK 16-16-16 (200 g) + Asam Humat (3 sdm) per 20L air",
        "Aplikasi kocor di lubang tanam: 100–150 ml per tanaman"
      ]
    };
  }

  if (!isKemarau) {
    // Musim Hujan (Sistem Tabur)
    if (hst <= 45) {
      return {
        phase: "25 HST (Tabur • Musim Hujan)",
        items: [
          "Tabur NPK 16-16-16 (biru, dilengkapi TE) di lubang pupuk susulan",
          "Dosis: 1 sendok makan per lubang pupuk"
        ]
      };
    }
    if (hst <= 70) {
      return {
        phase: "50 HST (Tabur • Musim Hujan)",
        items: [
          "Tabur NPK 15-10-20 (hijau, tinggi Kalium) — 1 sdm/lubang pupuk",
          "Lakukan perempelan tunas air & pasang tali kait antar ajir"
        ]
      };
    }
    return {
      phase: "75+ HST (Tabur & Panen • Musim Hujan)",
      items: [
        "75 HST: Tabur Pupuk KCL (1 sdm/tanaman) untuk bobot & daya simpan buah",
        "Pasca panen: Susulan NPK 15-10-20 (1 sdm) & KCL (1 sdm) sesuai interval petik"
      ]
    };
  }

  // Musim Kemarau (Sistem Kocor 20L air, 100-200 ml/tanaman)
  if (hst <= 35) {
    return {
      phase: "30 HST (Kocor • Musim Kemarau)",
      items: [
        "Kalsium (3 sdm) + Magnesium (3 sdm) + Boron (3 sdm) per 20L air",
        "Kocor 100–200 ml/tanaman • Jaga kelembapan tanah (hindari penggenangan)"
      ]
    };
  }
  if (hst <= 45) {
    return {
      phase: "40 HST (Kocor • Musim Kemarau)",
      items: [
        "NPK 16-16-16 (1 gelas) + KNO Nitrat (3 sdm) + MKP (3 sdm) per 20L air",
        "Kocor 100–200 ml/tanaman"
      ]
    };
  }
  if (hst <= 55) {
    return {
      phase: "50 HST (Kocor • Musim Kemarau)",
      items: [
        "Pupuk KCL (1 gelas) + Kalsium (3 sdm) + KNO Nitrat (3 sdm) per 20L air",
        "Kocor 100–200 ml/tanaman"
      ]
    };
  }
  if (hst <= 65) {
    return {
      phase: "60 HST (Kocor • Musim Kemarau)",
      items: [
        "Decomposer (50 ml) + EM4 (50 ml) + Tetes Tebu/Molase (200 ml) per 20L air",
        "Kocor 100–200 ml/tanaman"
      ]
    };
  }
  if (hst <= 75) {
    return {
      phase: "70 HST (Kocor • Musim Kemarau)",
      items: [
        "NPK Grower (2 gelas) + Phosphate (3 sdm) + Boron (3 sdm) + Asam Humat (3 sdm) per 20L",
        "Kocor 100–200 ml/tanaman"
      ]
    };
  }
  if (hst <= 85) {
    return {
      phase: "80 HST (Kocor • Musim Kemarau)",
      items: [
        "Kalsium (3 sdm) + Mancozeb (3 sdm) + Asam Pospit (50 ml) per 20L air",
        "Kocor 100–200 ml/tanaman"
      ]
    };
  }
  return {
    phase: "90+ HST (Kocor & Panen • Musim Kemarau)",
    items: [
      "90 HST: Pupuk KCL (1 gelas) + MKP (3 sdm) + Asam Humat (3 sdm) per 20L air",
      "Pasca panen: Ulangi interval tiap 10 hari (mengacu dosis 40–90 HST)"
    ]
  };
}

function renderDashboard(profile, gardens = []) {
  if (!profile) return;
  const hst = calcHst(profile.tanggal);
  const kondisi = profile.kondisi || "normal";
  const musim = profile.musim || "hujan";

  const nameEl = document.getElementById("heroGardenName");
  const badgeEl = document.getElementById("heroConditionBadge");
  const noteEl = document.getElementById("heroConditionNote");
  const metaEl = document.getElementById("heroGardenMeta");

  if (nameEl) nameEl.textContent = profile.name || profile.nama || "Kebun";
  if (badgeEl) {
    badgeEl.className = "status-badge " + kondisi;
    badgeEl.textContent = "● " + (CONDITION_LABELS[kondisi] || "Normal / Sehat");
  }
  if (noteEl) {
    noteEl.textContent = profile.kondisiCatatan ? `Catatan: ${profile.kondisiCatatan}` : "";
    noteEl.hidden = !profile.kondisiCatatan;
  }
  if (metaEl) {
    const parts = [];
    if (profile.varietas) parts.push(`🌶 ${profile.varietas}`);
    parts.push(musim === "kemarau" ? "☀ Musim Kemarau (Kocor)" : "🌧 Musim Penghujan (Tabur)");
    if (profile.jumlah) parts.push(`🌱 ${Number(profile.jumlah).toLocaleString("id-ID")} pohon`);
    if (profile.luas) parts.push(`📐 ${profile.luas} m²`);
    if (profile.petak) parts.push(`📍 ${profile.petak}`);
    metaEl.innerHTML = parts.map(p => `<span>${p}</span>`).join("");
  }

  const phaseLabel = document.getElementById("schedulePhaseLabel");
  if (phaseLabel) {
    phaseLabel.textContent = `Metode Mas Udin • ${musim === "kemarau" ? "Musim Kemarau (Sistem Kocor)" : "Musim Penghujan (Sistem Tabur)"}`;
  }

  const spray = getSpraySchedule(hst, musim);
  const pupuk = getPupukSchedule(hst, musim);

  const sprayTag = document.getElementById("sprayPhaseTag");
  const pupukTag = document.getElementById("pupukPhaseTag");
  const sprayList = document.getElementById("sprayScheduleList");
  const pupukList = document.getElementById("pupukScheduleList");

  if (sprayTag) sprayTag.textContent = spray.phase;
  if (pupukTag) pupukTag.textContent = pupuk.phase;

  if (sprayList) {
    const extra = kondisi === "banjir"
      ? `<div class="schedule-item" style="border-color:#bfdbfe;background:#eff6ff"><strong>⚠ Protokol Banjir (Hal. 62)</strong>Setelah air surut, kocor fungisida Tembaga (3 hari berturut-turut) & semprot Mancozeb + Azoksistrobin tiap 2 hari sampai normal.</div>`
      : kondisi === "hama"
      ? `<div class="schedule-item" style="border-color:#fecaca;background:#fef2f2"><strong>⚠ Siaga Hama / OPT</strong>Evaluasi jenis hama (thrips, kutu kebul, tungau, atau ulat) dan sesuaikan bahan aktif.</div>`
      : "";
    sprayList.innerHTML = extra + spray.items.map(i => `<div class="schedule-item">${i}</div>`).join("");
  }

  if (pupukList) {
    pupukList.innerHTML = pupuk.items.map(i => `<div class="schedule-item">${i}</div>`).join("");
  }

  const overview = document.getElementById("allGardensOverview");
  if (overview && Array.isArray(gardens) && gardens.length) {
    overview.innerHTML = "";
    gardens.forEach(g => {
      const gHst = calcHst(g.tanggal);
      const gKondisi = g.kondisi || "normal";
      const gMusim = g.musim === "kemarau" ? "Kemarau" : "Hujan";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "garden-overview-card" + (g.id === profile.gardenId ? " active" : "");
      btn.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <strong style="font-size:15px">${g.name || "Kebun"}</strong>
          <span class="garden-tab-hst" style="background:var(--green-light);color:var(--green)">${gHst === null ? "—" : gHst + " HST"}</span>
        </div>
        <div class="status-badge ${gKondisi}" style="margin-bottom:6px">● ${CONDITION_LABELS[gKondisi] || "Normal"}</div>
        <p class="muted">${gMusim} • ${g.varietas || "Cabai"} ${g.jumlah ? "• " + Number(g.jumlah).toLocaleString("id-ID") + " pohon" : ""}</p>
      `;
      btn.addEventListener("click", () => {
        window.__bc2GardenManager?.selectGarden(g.id);
      });
      overview.append(btn);
    });
  }
}

window.addEventListener("bc2:farm-profile", e => {
  renderDashboard(e.detail, window.__bc2GardenManager?.gardens || []);
});

document.addEventListener("DOMContentLoaded", () => {
  document.getElementById("heroEditGardenBtn")?.addEventListener("click", () => {
    window.__bc2GardenManager?.openEditGarden();
  });
  document.getElementById("overviewAddGardenBtn")?.addEventListener("click", () => {
    window.__bc2GardenManager?.openAddGarden();
  });
});
