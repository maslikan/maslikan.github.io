import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, serverTimestamp
} from "firebase/firestore";

const ACTIVE_KEY = "bc2-active-garden";
const PROFILE_KEY = "bc2-farm-profile";

export const CONDITION_LABELS = {
  normal: "Normal / Sehat",
  banjir: "Banjir / Genangan",
  hama: "Terserang Hama / OPT",
  kekeringan: "Kekeringan",
  pemulihan: "Masa Pemulihan"
};

export function todayYmd() {
  const d = new Date();
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, "0"),
    String(d.getDate()).padStart(2, "0")
  ].join("-");
}

export function calcHst(tanggal) {
  if (!tanggal) return null;
  const start = new Date(tanggal + "T00:00:00");
  if (Number.isNaN(start.getTime())) return null;
  const now = new Date();
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
  return Math.floor((today - start) / 86400000);
}

export function createGardenManager({ db, user, onChange }) {
  const gardensRef = collection(db, "users", user.uid, "gardens");
  let gardens = [];
  let activeId = null;
  let activeProfile = null;
  let selector = null;

  const activeGardens = () => gardens.filter(g => !g.archived);
  const getActive = () => gardens.find(g => g.id === activeId) || null;

  function publish() {
    const current = getActive();
    activeProfile = current
      ? { ...current, gardenId: current.id, nama: current.name || "Kebun" }
      : null;
    try {
      if (activeProfile) {
        localStorage.setItem(ACTIVE_KEY, activeId);
        localStorage.setItem(PROFILE_KEY, JSON.stringify(activeProfile));
      } else {
        localStorage.removeItem(PROFILE_KEY);
      }
    } catch {}
    window.dispatchEvent(new CustomEvent("bc2:farm-profile", { detail: activeProfile }));
    onChange?.(activeProfile, activeGardens());
    renderSelector();
  }

  function renderSelector() {
    const head = document.querySelector("header .head");
    if (!head) return;
    if (!selector) {
      selector = document.createElement("div");
      selector.className = "garden-switcher";
      selector.setAttribute("aria-label", "Pilih kebun");
      head.append(selector);
    }
    selector.innerHTML = "";
    const tabs = document.createElement("div");
    tabs.className = "garden-tabs";
    tabs.setAttribute("role", "tablist");
    tabs.setAttribute("aria-label", "Daftar kebun");

    const available = activeGardens();
    available.forEach((garden, index) => {
      const hst = calcHst(garden.tanggal);
      const kondisi = garden.kondisi || "normal";
      const button = document.createElement("button");
      button.type = "button";
      button.className = "garden-tab" + (garden.id === activeId ? " active" : "");
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(garden.id === activeId));

      const dot = document.createElement("span");
      dot.className = "garden-dot " + kondisi;
      dot.title = CONDITION_LABELS[kondisi] || "Normal";

      const label = document.createElement("span");
      label.textContent = garden.name || ("Kebun " + (index + 1));

      const hstBadge = document.createElement("span");
      hstBadge.className = "garden-tab-hst";
      hstBadge.textContent = hst === null ? "—" : (hst < 0 ? `H${hst}` : `${hst} HST`);

      button.append(dot, label, hstBadge);
      button.addEventListener("click", () => selectGarden(garden.id));
      tabs.append(button);
    });

    const add = document.createElement("button");
    add.type = "button";
    add.className = "garden-add";
    add.textContent = "+ Tambah Kebun";
    add.setAttribute("aria-label", "Tambah kebun");
    add.addEventListener("click", openAddGarden);
    tabs.append(add);

    if (getActive()) {
      const manage = document.createElement("button");
      manage.type = "button";
      manage.className = "garden-manage-btn";
      manage.textContent = "⚙ Edit / Musim";
      manage.addEventListener("click", openEditGarden);
      tabs.append(manage);
    }

    selector.append(tabs);
  }

  function selectGarden(id) {
    if (!id || id === activeId) return;
    activeId = id;
    publish();
  }

  function openAddGarden() {
    if (document.getElementById("gardenAddOverlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "gardenAddOverlay";
    overlay.className = "garden-overlay";
    overlay.innerHTML = `
      <section class="garden-dialog" role="dialog" aria-modal="true" aria-labelledby="gardenDialogTitle">
        <div class="garden-dialog-head">
          <h2 id="gardenDialogTitle">Tambah Kebun Baru</h2>
          <button type="button" class="garden-close" aria-label="Tutup">×</button>
        </div>
        <p class="muted">Isi data kebun baru. Tanggal tanam otomatis diisi hari ini dan bisa diubah kapan saja.</p>
        <form id="gardenCreateForm" class="garden-form">
          <label>Nama kebun<input name="name" required maxlength="40" value="Kebun ${activeGardens().length + 1}"></label>
          <div class="garden-form-grid">
            <label>Tanggal tanam<input name="tanggal" type="date" value="${todayYmd()}"></label>
            <label>Musim tanam<select name="musim"><option value="hujan">Musim hujan</option><option value="kemarau">Musim kemarau</option></select></label>
            <label>Jumlah tanaman<input name="jumlah" type="number" min="1" step="1" placeholder="Contoh: 1500"></label>
            <label>Luas lahan (m²)<input name="luas" type="number" min="1" step="any" placeholder="Contoh: 1000"></label>
            <label>Varietas<select name="varietas"><option value="">Pilih varietas</option><option>Cabai rawit merah tipe tegak</option><option>Cabai rawit merah tipe merunduk</option><option>Cabai merah keriting</option><option>Cabai merah besar</option><option>Lainnya</option></select></label>
            <label>Lokasi / petak<input name="petak" placeholder="Desa atau nama petak"></label>
          </div>
          <div class="garden-dialog-actions">
            <button type="button" class="soft garden-cancel">Batal</button>
            <button type="submit">Simpan Kebun</button>
          </div>
          <p class="garden-form-status" role="status"></p>
        </form>
      </section>`;
    document.body.append(overlay);
    const close = () => overlay.remove();
    overlay.querySelector(".garden-close").addEventListener("click", close);
    overlay.querySelector(".garden-cancel").addEventListener("click", close);
    overlay.addEventListener("click", e => { if (e.target === overlay) close(); });
    overlay.querySelector("form").addEventListener("submit", async e => {
      e.preventDefault();
      const form = e.currentTarget;
      const status = form.querySelector(".garden-form-status");
      const fd = new FormData(form);
      const name = String(fd.get("name") || "").trim();
      if (!name) { status.textContent = "Nama kebun wajib diisi."; return; }
      const data = {
        name,
        tanggal: String(fd.get("tanggal") || todayYmd()),
        jumlah: Number(fd.get("jumlah")) || null,
        luas: Number(fd.get("luas")) || null,
        petak: String(fd.get("petak") || "").trim(),
        varietas: String(fd.get("varietas") || ""),
        musim: String(fd.get("musim") || "hujan"),
        kondisi: "normal",
        kondisiCatatan: "",
        archived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = "Menyimpan kebun…";
      try {
        const ref = await addDoc(gardensRef, data);
        activeId = ref.id;
        await load(false);
        close();
      } catch (err) {
        submit.disabled = false;
        status.textContent = "Gagal menyimpan kebun: " + (err.message || err);
      }
    });
  }

  function openEditGarden() {
    const g = getActive();
    if (!g || document.getElementById("gardenEditOverlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "gardenEditOverlay";
    overlay.className = "garden-overlay";
    const canDelete = activeGardens().length > 1;
    overlay.innerHTML = `
      <section class="garden-dialog" role="dialog" aria-modal="true" aria-labelledby="gardenEditTitle">
        <div class="garden-dialog-head">
          <h2 id="gardenEditTitle">Edit Kebun & Musim Tanam</h2>
          <button type="button" class="garden-close" aria-label="Tutup">×</button>
        </div>
        <form id="gardenEditForm" class="garden-form">
          <label>Nama kebun<input name="name" required maxlength="40" value="${(g.name || "").replace(/"/g, "&quot;")}"></label>
          <div class="garden-form-grid">
            <label>Tanggal tanam<input name="tanggal" type="date" value="${g.tanggal || todayYmd()}"></label>
            <label>Musim tanam<select name="musim">
              <option value="hujan" ${g.musim === "hujan" ? "selected" : ""}>Musim hujan</option>
              <option value="kemarau" ${g.musim === "kemarau" ? "selected" : ""}>Musim kemarau</option>
            </select></label>
            <label>Jumlah tanaman<input name="jumlah" type="number" min="1" step="1" value="${g.jumlah || ""}"></label>
            <label>Luas lahan (m²)<input name="luas" type="number" min="1" step="any" value="${g.luas || ""}"></label>
            <label>Varietas<select name="varietas">
              <option value="">Pilih varietas</option>
              <option ${g.varietas === "Cabai rawit merah tipe tegak" ? "selected" : ""}>Cabai rawit merah tipe tegak</option>
              <option ${g.varietas === "Cabai rawit merah tipe merunduk" ? "selected" : ""}>Cabai rawit merah tipe merunduk</option>
              <option ${g.varietas === "Cabai merah keriting" ? "selected" : ""}>Cabai merah keriting</option>
              <option ${g.varietas === "Cabai merah besar" ? "selected" : ""}>Cabai merah besar</option>
              <option ${g.varietas === "Lainnya" ? "selected" : ""}>Lainnya</option>
            </select></label>
            <label>Lokasi / petak<input name="petak" value="${(g.petak || "").replace(/"/g, "&quot;")}"></label>
          </div>
          <label>Kondisi kebun saat ini
            <select name="kondisi">
              <option value="normal" ${(g.kondisi || "normal") === "normal" ? "selected" : ""}>Normal / Sehat</option>
              <option value="banjir" ${g.kondisi === "banjir" ? "selected" : ""}>Banjir / Genangan</option>
              <option value="hama" ${g.kondisi === "hama" ? "selected" : ""}>Terserang Hama / OPT</option>
              <option value="kekeringan" ${g.kondisi === "kekeringan" ? "selected" : ""}>Kekeringan</option>
              <option value="pemulihan" ${g.kondisi === "pemulihan" ? "selected" : ""}>Masa Pemulihan</option>
            </select>
          </label>
          <label>Catatan kondisi (opsional)<input name="kondisiCatatan" placeholder="Contoh: Genangan di blok selatan, atau serangan thrips" value="${(g.kondisiCatatan || "").replace(/"/g, "&quot;")}"></label>

          <div class="garden-dialog-actions" style="justify-content:space-between;border-top:1px solid var(--line);padding-top:12px;">
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="soft" id="btnNewSeason" title="Arsipkan musim ini dan mulai musim tanam baru">Mulai Musim Baru</button>
              ${canDelete ? `<button type="button" class="btn-danger" id="btnDeleteGarden">Hapus Kebun</button>` : ""}
            </div>
            <div style="display:flex;gap:8px;">
              <button type="button" class="soft garden-cancel">Batal</button>
              <button type="submit">Simpan Perubahan</button>
            </div>
          </div>
          <p class="garden-form-status" role="status"></p>
        </form>
      </section>`;
    document.body.append(overlay);
    const close = () => overlay.remove();
    overlay.querySelector(".garden-close").addEventListener("click", close);
    overlay.querySelector(".garden-cancel").addEventListener("click", close);
    overlay.addEventListener("click", e => { if (e.target === overlay) close(); });

    const status = overlay.querySelector(".garden-form-status");

    overlay.querySelector("#btnNewSeason").addEventListener("click", async () => {
      if (!confirm(`Arsipkan musim tanam "${g.name}" (${g.tanggal || "—"}) dan mulai musim baru hari ini?`)) return;
      status.textContent = "Memulai musim baru…";
      try {
        const history = Array.isArray(g.riwayatMusim) ? [...g.riwayatMusim] : [];
        history.unshift({
          tanggalMulai: g.tanggal || "",
          tanggalSelesai: todayYmd(),
          varietas: g.varietas || "",
          musim: g.musim || "hujan",
          jumlah: g.jumlah || null
        });
        await update({
          tanggal: todayYmd(),
          kondisi: "normal",
          kondisiCatatan: "",
          riwayatMusim: history.slice(0, 20)
        });
        try { localStorage.removeItem("bc2-cal-checks-" + g.id); } catch {}
        close();
      } catch (err) {
        status.textContent = "Gagal memulai musim baru: " + (err.message || err);
      }
    });

    const delBtn = overlay.querySelector("#btnDeleteGarden");
    if (delBtn) {
      delBtn.addEventListener("click", async () => {
        if (!confirm(`Hapus kebun "${g.name}"? Data kebun akan diarsipkan dan tidak tampil lagi.`)) return;
        status.textContent = "Menghapus kebun…";
        try {
          await setDoc(doc(db, "users", user.uid, "gardens", g.id), {
            archived: true,
            updatedAt: serverTimestamp()
          }, { merge: true });
          const remaining = activeGardens().filter(item => item.id !== g.id);
          activeId = remaining[0]?.id || null;
          await load(false);
          close();
        } catch (err) {
          status.textContent = "Gagal menghapus kebun: " + (err.message || err);
        }
      });
    }

    overlay.querySelector("form").addEventListener("submit", async e => {
      e.preventDefault();
      const fd = new FormData(e.currentTarget);
      const name = String(fd.get("name") || "").trim();
      if (!name) { status.textContent = "Nama kebun wajib diisi."; return; }
      status.textContent = "Menyimpan…";
      try {
        await update({
          name,
          tanggal: String(fd.get("tanggal") || todayYmd()),
          musim: String(fd.get("musim") || "hujan"),
          jumlah: Number(fd.get("jumlah")) || null,
          luas: Number(fd.get("luas")) || null,
          varietas: String(fd.get("varietas") || ""),
          petak: String(fd.get("petak") || "").trim(),
          kondisi: String(fd.get("kondisi") || "normal"),
          kondisiCatatan: String(fd.get("kondisiCatatan") || "").trim()
        });
        close();
      } catch (err) {
        status.textContent = "Gagal menyimpan: " + (err.message || err);
      }
    });
  }

  async function load(migrate = true) {
    let snap = await getDocs(gardensRef);
    if (snap.empty && migrate) {
      const oldRef = doc(db, "users", user.uid, "farm", "profile");
      const oldSnap = await getDoc(oldRef);
      const legacy = oldSnap.exists() ? oldSnap.data() : null;
      const initial = legacy ? { ...legacy } : { tanggal: todayYmd() };
      const firstRef = doc(gardensRef, "kebun-1");
      await setDoc(firstRef, {
        ...initial,
        name: "Kebun 1",
        kondisi: initial.kondisi || "normal",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        archived: false,
        migratedFromLegacy: !!legacy,
        legacyNotesMigrated: false
      });
      snap = await getDocs(gardensRef);
    }

    gardens = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const available = activeGardens();
    if (!available.length) {
      const firstRef = await addDoc(gardensRef, {
        name: "Kebun 1",
        tanggal: todayYmd(),
        kondisi: "normal",
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        archived: false
      });
      gardens = [{ id: firstRef.id, name: "Kebun 1", tanggal: todayYmd(), kondisi: "normal", archived: false }];
    }
    let saved = null;
    try { saved = localStorage.getItem(ACTIVE_KEY); } catch {}
    activeId = activeGardens().some(g => g.id === saved) ? saved : activeGardens()[0].id;
    publish();
  }

  async function update(data) {
    if (!activeId) throw new Error("Belum ada kebun aktif.");
    const ref = doc(db, "users", user.uid, "gardens", activeId);
    await setDoc(ref, { ...data, updatedAt: serverTimestamp() }, { merge: true });
    const index = gardens.findIndex(g => g.id === activeId);
    if (index >= 0) gardens[index] = { ...gardens[index], ...data };
    publish();
  }

  return {
    load,
    update,
    selectGarden,
    openAddGarden,
    openEditGarden,
    get activeId() { return activeId; },
    get profile() { return activeProfile; },
    get gardens() { return activeGardens(); }
  };
}
