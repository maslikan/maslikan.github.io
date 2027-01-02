import { calcHst, CONDITION_LABELS } from "./gardens.js";

const SPRAY_SCHEDULE = [
  { min: 0, max: 14, phase: "0–14 HST (Awal Tanam)", items: [
    "Insektisida kontak/sistemik dosis ringan (kutu kebul & thrips)",
    "Fungisida protektif (mencegah rebah kecambah / bercak daun)"
  ]},
  { min: 15, max: 35, phase: "15–35 HST (Vegetatif)", items: [
    "Spray rutin tiap 5–7 hari: kutu daun, thrips, tungau",
    "Tambahkan perekat saat musim hujan"
  ]},
  { min: 36, max: 60, phase: "36–60 HST (Pembungaan)", items: [
    "Pengendalian thrips & ulat buah sebelum bunga mekar penuh",
    "Fungisida pencegahan antraknosa (patek) & bercak daun"
  ]},
  { min: 61, max: 999, phase: "61+ HST (Panen)", items: [
    "Perhatikan masa tunggu (PHI) sebelum petik buah",
    "Fokus kendali lalat buah & antraknosa pasca hujan"
  ]}
];

const PUPUK_SCHEDULE = [
  { min: 0, max: 14, phase: "0–14 HST (Perakaran)", items: [
    "Kocor NPK seimbang (16-16-16) dosis rendah + asam humat",
    "Pastikan drainase bedengan lancar"
  ]},
  { min: 15, max: 35, phase: "15–35 HST (Vegetatif)", items: [
    "Kocor NPK 16-16-16 tiap 7 hari (naikkan dosis bertahap)",
    "Pupuk daun tinggi N & unsur mikro bila pertumbuhan lambat"
  ]},
  { min: 36, max: 60, phase: "36–60 HST (Generatif)", items: [
    "Peralihan ke NPK tinggi P & K + Kalsium (Ca) cegah rontok bunga",
    "Boron (B) dosis tipis untuk pembentukan bakal buah"
  ]},
  { min: 61, max: 999, phase: "61+ HST (Pembuahan & Panen)", items: [
    "Kocor tinggi Kalium (KNO3 / MKP / NPK Grower) tiap 7–10 hari",
    "Tambah Kalsium rutin agar buah padat dan tahan patek"
  ]}
];

function pickSchedule(list, hst) {
  if (hst === null || hst < 0) return list[0];
  return list.find(s => hst >= s.min && hst <= s.max) || list[list.length - 1];
}

function renderDashboard(profile, gardens = []) {
  if (!profile) return;
  const hst = calcHst(profile.tanggal);
  const kondisi = profile.kondisi || "normal";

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
    if (profile.musim) parts.push(`☁ Musim ${profile.musim}`);
    if (profile.jumlah) parts.push(`🌱 ${Number(profile.jumlah).toLocaleString("id-ID")} pohon`);
    if (profile.luas) parts.push(`📐 ${profile.luas} m²`);
    if (profile.petak) parts.push(`📍 ${profile.petak}`);
    metaEl.innerHTML = parts.map(p => `<span>${p}</span>`).join("");
  }

  // Spray & Pupuk schedules
  const spray = pickSchedule(SPRAY_SCHEDULE, hst);
  const pupuk = pickSchedule(PUPUK_SCHEDULE, hst);

  const sprayTag = document.getElementById("sprayPhaseTag");
  const pupukTag = document.getElementById("pupukPhaseTag");
  const sprayList = document.getElementById("sprayScheduleList");
  const pupukList = document.getElementById("pupukScheduleList");

  if (sprayTag) sprayTag.textContent = spray.phase;
  if (pupukTag) pupukTag.textContent = pupuk.phase;

  if (sprayList) {
    const extra = kondisi === "banjir"
      ? `<div class="schedule-item" style="border-color:#bfdbfe;background:#eff6ff"><strong>⚠ Siaga Banjir</strong>Prioritaskan fungisida/bakterisida pangkal batang setelah air surut.</div>`
      : kondisi === "hama"
      ? `<div class="schedule-item" style="border-color:#fecaca;background:#fef2f2"><strong>⚠ Siaga Hama / OPT</strong>Evaluasi jenis hama di lapangan sebelum memilih bahan aktif.</div>`
      : "";
    sprayList.innerHTML = extra + spray.items.map(i => `<div class="schedule-item">${i}</div>`).join("");
  }

  if (pupukList) {
    pupukList.innerHTML = pupuk.items.map(i => `<div class="schedule-item">${i}</div>`).join("");
  }

  // All gardens overview
  const overview = document.getElementById("allGardensOverview");
  if (overview && Array.isArray(gardens) && gardens.length) {
    overview.innerHTML = "";
    gardens.forEach(g => {
      const gHst = calcHst(g.tanggal);
      const gKondisi = g.kondisi || "normal";
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "garden-overview-card" + (g.id === profile.gardenId ? " active" : "");
      btn.innerHTML = `
        <div style="display:flex;justify-content:space-between;align-items:center;gap:8px;margin-bottom:6px">
          <strong style="font-size:15px">${g.name || "Kebun"}</strong>
          <span class="garden-tab-hst" style="background:var(--green-light);color:var(--green)">${gHst === null ? "—" : gHst + " HST"}</span>
        </div>
        <div class="status-badge ${gKondisi}" style="margin-bottom:6px">● ${CONDITION_LABELS[gKondisi] || "Normal"}</div>
        <p class="muted">${g.varietas || "Cabai"} ${g.jumlah ? "• " + Number(g.jumlah).toLocaleString("id-ID") + " pohon" : ""}</p>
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
