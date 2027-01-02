import {
  collection, doc, getDoc, getDocs, setDoc, addDoc, serverTimestamp
} from "firebase/firestore";

const ACTIVE_KEY = "bc2-active-garden";
const PROFILE_KEY = "bc2-farm-profile";

function todayYmd() {
  const d = new Date();
  return [d.getFullYear(), String(d.getMonth()+1).padStart(2,"0"), String(d.getDate()).padStart(2,"0")].join("-");
}

export function createGardenManager({ db, user, onChange, onStatus }) {
  const gardensRef = collection(db, "users", user.uid, "gardens");
  let gardens = [];
  let activeId = null;
  let activeProfile = null;
  let selector = null;

  const activeGardens = () => gardens.filter(g => !g.archived);
  const getActive = () => gardens.find(g => g.id === activeId) || null;

  function publish() {
    const current = getActive();
    activeProfile = current ? { ...current, gardenId: current.id, nama: current.name || "Kebun" } : null;
    try {
      if (activeProfile) {
        localStorage.setItem(ACTIVE_KEY, activeId);
        localStorage.setItem(PROFILE_KEY, JSON.stringify(activeProfile));
      } else {
        localStorage.removeItem(PROFILE_KEY);
      }
    } catch {}
    window.dispatchEvent(new CustomEvent("bc2:farm-profile", { detail: activeProfile }));
    onChange?.(activeProfile, gardens);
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
      const button = document.createElement("button");
      button.type = "button";
      button.className = "garden-tab" + (garden.id === activeId ? " active" : "");
      button.setAttribute("role", "tab");
      button.setAttribute("aria-selected", String(garden.id === activeId));
      button.textContent = garden.name || ("Kebun " + (index + 1));
      button.addEventListener("click", () => selectGarden(garden.id));
      tabs.append(button);
    });
    const add = document.createElement("button");
    add.type = "button";
    add.className = "garden-add";
    add.textContent = "+";
    add.setAttribute("aria-label", "Tambah kebun");
    add.title = "Tambah kebun";
    add.addEventListener("click", openAddGarden);
    tabs.append(add);
    selector.append(tabs);

    let startX = 0, startY = 0;
    tabs.addEventListener("touchstart", e => {
      if (e.touches.length !== 1) return;
      startX = e.touches[0].clientX;
      startY = e.touches[0].clientY;
    }, { passive: true });
    tabs.addEventListener("touchend", e => {
      if (!startX && !startY) return;
      const dx = e.changedTouches[0].clientX - startX;
      const dy = e.changedTouches[0].clientY - startY;
      if (Math.abs(dx) > 55 && Math.abs(dx) > Math.abs(dy) * 1.25) {
        const list = activeGardens();
        const index = list.findIndex(g => g.id === activeId);
        const next = index + (dx < 0 ? 1 : -1);
        if (list[next]) selectGarden(list[next].id);
      }
      startX = 0; startY = 0;
    }, { passive: true });
  }

  function selectGarden(id) {
    if (!id || id === activeId) return;
    activeId = id;
    publish();
    location.reload();
  }

  function openAddGarden() {
    if (document.getElementById("gardenAddOverlay")) return;
    const overlay = document.createElement("div");
    overlay.id = "gardenAddOverlay";
    overlay.className = "garden-overlay";
    overlay.innerHTML = `
      <section class="garden-dialog" role="dialog" aria-modal="true" aria-labelledby="gardenDialogTitle">
        <div class="garden-dialog-head"><h2 id="gardenDialogTitle">Tambah kebun</h2><button type="button" class="garden-close" aria-label="Tutup">×</button></div>
        <p class="muted">Isi data kebun. Tanggal tanam otomatis diisi hari ini dan bisa diubah.</p>
        <form id="gardenCreateForm" class="garden-form">
          <label>Nama kebun<input name="name" required maxlength="40" value="Kebun ${activeGardens().length + 1}"></label>
          <label>Tanggal tanam<input name="tanggal" type="date" value="${todayYmd()}"></label>
          <div class="garden-form-grid">
            <label>Jumlah tanaman<input name="jumlah" type="number" min="1" step="1" placeholder="Contoh: 1500"></label>
            <label>Luas lahan (m²)<input name="luas" type="number" min="1" step="any" placeholder="Contoh: 1000"></label>
            <label>Lokasi / petak<input name="petak" placeholder="Desa atau nama petak"></label>
            <label>Varietas<select name="varietas"><option value="">Pilih varietas</option><option>Cabai rawit merah tipe tegak</option><option>Cabai rawit merah tipe merunduk</option><option>Cabai merah keriting</option><option>Cabai merah besar</option><option>Lainnya</option></select></label>
            <label>Musim tanam<select name="musim"><option value="hujan">Musim hujan</option><option value="kemarau">Musim kemarau</option></select></label>
            <label>Ketinggian (mdpl)<input name="ketinggian" type="number" min="0" step="1" placeholder="Opsional"></label>
            <label>Volume tangki (liter)<input name="volumeTangki" type="number" min="0" step="any" placeholder="Opsional"></label>
            <label>Air per tanaman (ml)<input name="volumePerTanaman" type="number" min="0" step="any" placeholder="Opsional"></label>
          </div>
          <div class="garden-dialog-actions"><button type="button" class="soft garden-cancel">Batal</button><button type="submit">Simpan kebun</button></div>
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
        tanggal: String(fd.get("tanggal") || ""),
        jumlah: Number(fd.get("jumlah")) || null,
        luas: Number(fd.get("luas")) || null,
        petak: String(fd.get("petak") || "").trim(),
        varietas: String(fd.get("varietas") || ""),
        musim: String(fd.get("musim") || "hujan"),
        ketinggian: Number(fd.get("ketinggian")) || null,
        volumeTangki: Number(fd.get("volumeTangki")) || null,
        volumePerTanaman: Number(fd.get("volumePerTanaman")) || null,
        archived: false,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      const submit = form.querySelector('button[type="submit"]');
      submit.disabled = true;
      status.textContent = "Menyimpan…";
      try {
        const ref = await addDoc(gardensRef, data);
        activeId = ref.id;
        try { localStorage.setItem(ACTIVE_KEY, activeId); } catch {}
        await load(false);
        close();
        location.reload();
      } catch (err) {
        submit.disabled = false;
        status.textContent = "Gagal menyimpan kebun: " + (err.message || err);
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
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        archived: false,
        migratedFromLegacy: !!legacy,
        legacyNotesMigrated: false
      });
      snap = await getDocs(gardensRef);
    }

    // Salin jurnal cloud lama secara idempoten; dokumen sumber tidak dihapus.
    const firstGarden = snap.docs.find(d => d.id === "kebun-1");
    if (firstGarden && !firstGarden.data().legacyNotesMigrated) {
      const oldNotes = await getDocs(collection(db, "users", user.uid, "notes"));
      for (const note of oldNotes.docs) {
        const noteData = { ...note.data(), migratedFromLegacy: true };
        await setDoc(doc(db, "users", user.uid, "gardens", "kebun-1", "notes", note.id), noteData, { merge: true });
      }
      await setDoc(firstGarden.ref, { legacyNotesMigrated: true, updatedAt: serverTimestamp() }, { merge: true });
    }

    // Salin jurnal lokal lama tanpa menghapus atau mengubah cadangan sumber.
    try {
      const oldLocal = localStorage.getItem("bc2-notes");
      if (oldLocal && !localStorage.getItem("bc2-notes-kebun-1")) {
        localStorage.setItem("bc2-notes-kebun-1", oldLocal);
      }
    } catch {}

    gardens = snap.docs.map(d => ({ id: d.id, ...d.data() }));
    const available = activeGardens();
    if (!available.length) {
      const firstRef = await addDoc(gardensRef, {
        name: "Kebun 1", tanggal: todayYmd(), createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(), archived: false
      });
      gardens = [{ id: firstRef.id, name: "Kebun 1", tanggal: todayYmd(), archived: false }];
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
    get activeId() { return activeId; },
    get profile() { return activeProfile; },
    get gardens() { return gardens; }
  };
}
