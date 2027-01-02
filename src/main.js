import { initializeApp } from "firebase/app";
import { createGardenManager } from "./gardens.js";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signInWithPopup, GoogleAuthProvider, FacebookAuthProvider, signOut, sendPasswordResetEmail, RecaptchaVerifier, signInWithPhoneNumber } from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp, query, orderBy, doc, getDoc, setDoc, deleteDoc } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
};
const configured = Object.values(firebaseConfig).every(Boolean);
let auth = null, db = null, currentUser = null, cloudNotes = [], recaptchaVerifier = null, phoneConfirmation = null, authMode = "email", gardenManager = null;
const FARM_CACHE_KEY="bc2-farm-profile";
let farmProfile=null;
const $ = id => document.getElementById(id);
const status = (message, error=false) => { const el=$("authStatus"); if(el){el.textContent=message;el.style.color=error?"#b33b31":"var(--muted)";} };
const localNotesKey = () => "bc2-notes-"+(gardenManager?.activeId||"default");
const localNotes = () => { try{return JSON.parse(localStorage.getItem(localNotesKey())||"[]");}catch{return [];} };
const escapeText = value => String(value).replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
function renderNotes(){
 const local=localNotes().map(n=>({...n,source:"Perangkat"}));
 const cloud=cloudNotes.map(n=>({...n,source:"Firebase"}));
 const notes=[...local,...cloud].sort((a,b)=>String(a.date||"").localeCompare(String(b.date||"")));
 const list=$("noteList"); if(!list)return; list.innerHTML="";
 if(!notes.length){list.innerHTML='<div class="note">Belum ada catatan. Catatan lokal tersimpan di browser ini.</div>';return;}
 notes.slice(-40).reverse().forEach(n=>{const el=document.createElement("div");el.className="note";const small=document.createElement("small");small.textContent=(n.date||"")+(n.source?" · "+n.source:"")+" · "+(n.type||"Catatan");const body=document.createElement("div");body.textContent=n.text||"";el.append(small,body);list.append(el);});
}
async function loadCloudNotes(){
 if(!currentUser||!db){cloudNotes=[];renderNotes();return;}
 try{if(!gardenManager?.activeId){cloudNotes=[];renderNotes();return;}const q=query(collection(db,"users",currentUser.uid,"gardens",gardenManager.activeId,"notes"),orderBy("createdAt","desc"));const snap=await getDocs(q);cloudNotes=snap.docs.map(d=>({id:d.id,...d.data(),date:d.data().date||"Tersimpan di cloud"}));renderNotes();}
 catch(e){status("Login aktif, tetapi jurnal cloud gagal dibaca: "+e.message,true);}
}

function cacheFarm(data){farmProfile=data||null;try{if(data)localStorage.setItem(FARM_CACHE_KEY,JSON.stringify(data));else localStorage.removeItem(FARM_CACHE_KEY);}catch{}window.dispatchEvent(new CustomEvent("bc2:farm-profile",{detail:farmProfile}));}
async function loadFarmProfile(){
 if(!currentUser||!db)return;
 try{
  gardenManager=createGardenManager({db,user:currentUser,onChange:(profile)=>{
   farmProfile=profile;
   renderFarmProfile();
   const count=$("plants");if(count&&profile?.jumlah)count.value=profile.jumlah;const perPlant=$("volumePlant");if(perPlant&&profile?.volumePerTanaman)perPlant.value=profile.volumePerTanaman;const tank=$("water");if(tank&&profile?.volumeTangki)tank.value=profile.volumeTangki;
  },onStatus:status});
  window.__bc2GardenManager=gardenManager;
  await gardenManager.load();
  farmProfile=gardenManager.profile;
  renderFarmProfile();
 }catch(e){status("Data kebun gagal dimuat: "+e.message,true);}
}
function renderFarmProfile(){
 const d=farmProfile||{};
 const map={farmName:d.name||d.nama,farmPlantDate:d.tanggal,farmPlantCount:d.jumlah,farmArea:d.luas,farmLocation:d.petak,farmVariety:d.varietas,farmSeason:d.musim,farmAltitude:d.ketinggian,farmTank:d.volumeTangki,farmWaterPerPlant:d.volumePerTanaman,plantDate:d.tanggal,plants:d.jumlah,volumePlant:d.volumePerTanaman,water:d.volumeTangki};
 Object.entries(map).forEach(([id,v])=>{const el=$(id);if(el&&v!==undefined&&v!==null){el.value=v;if(id==="plantDate")window.dispatchEvent(new Event("bc2:garden-loaded"));}});
}
$("farmProfileForm")?.addEventListener("submit",async e=>{
 e.preventDefault();
 if(!currentUser||!db||!gardenManager){$("farmStatus").textContent="Masuk ke akun terlebih dahulu.";return;}
 const data={name:$("farmName")?.value.trim()||farmProfile?.name||"Kebun",tanggal:$("farmPlantDate").value,jumlah:Number($("farmPlantCount").value)||null,luas:Number($("farmArea").value)||null,petak:$("farmLocation").value.trim(),varietas:$("farmVariety").value,musim:$("farmSeason").value,ketinggian:Number($("farmAltitude")?.value)||null,volumeTangki:Number($("farmTank")?.value)||null,volumePerTanaman:Number($("farmWaterPerPlant")?.value)||null};
 try{await gardenManager.update(data);cacheFarm({...farmProfile,...data});$("farmStatus").textContent="Data kebun tersimpan. Semua fitur memakai kebun yang sedang dipilih.";}
 catch(err){$("farmStatus").textContent="Gagal menyimpan: "+err.message;}
});


function setupFirebase(){
 if(!configured){document.body.classList.remove("auth-pending");status("Firebase belum dikonfigurasi. Tambahkan 6 variabel VITE_FIREBASE_* di GitHub Actions Variables. Jurnal lokal tetap berfungsi.",true);if($("loginBtn"))$("loginBtn").disabled=true;if($("registerBtn"))$("registerBtn").disabled=true;return;}
 try{const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);
 let authStateResolved=false;
 const authStateTimer=setTimeout(()=>{if(!authStateResolved)status("Firebase sudah dimuat, tetapi pemeriksaan sesi belum mendapat jawaban. Periksa koneksi internet atau coba muat ulang halaman.",true);},10000);
 onAuthStateChanged(auth,async user=>{
  authStateResolved=true;clearTimeout(authStateTimer);
  try{
   currentUser=user;
    const page=document.body.dataset.page||"dashboard";
   if(user){
    const displayName=user.displayName||(user.email?user.email.split("@")[0]:"Pengguna");
    const provider=(user.providerData||[]).map(p=>p.providerId).filter(Boolean).join(", ")||"Firebase";
    $("profileName").textContent=displayName;
    $("profileEmail").textContent=user.email||user.phoneNumber||"Email/nomor tidak tersedia";
    $("profileProvider").textContent="Login melalui "+provider;
    $("profileAvatar").textContent=(displayName.trim()[0]||"U").toUpperCase();
   }
   document.body.classList.toggle("authenticated",!!user);
   const profileSection=$("profil");if(profileSection)profileSection.hidden=!user;
   $("appContent").hidden=false;
   $("authForm").hidden=!!user;
   $("loginTabs").hidden=!!user;
   $("emailLinks").hidden=!!user;
   $("phoneLogin").hidden=!!user||authMode!=="phone";
   $("registerForm").hidden=true;
   $("logoutBtn").hidden=!user;
   $("registerBtn").hidden=!!user;
   $("accountTitle").textContent=user?"Akun aktif":"Masuk untuk menyimpan data kebun";
   $("accountDescription").textContent=user?"Kamu sudah masuk. Jurnal dapat disinkronkan ke akun Firebase.":"Materi tetap bisa diakses tanpa login. Masuk hanya jika ingin menyimpan catatan ke akun.";
   document.body.classList.remove("auth-pending");
   if(user){
    status("Masuk sebagai "+(user.email||user.phoneNumber||"pengguna")+". Jurnal cloud sedang dimuat…");
    await loadFarmProfile();
    await loadCloudNotes();
    status("Terhubung sebagai "+(user.email||user.phoneNumber||"pengguna")+". Catatan baru akan disimpan ke Firebase.");
   }else{
    cloudNotes=[];gardenManager=null;farmProfile=null;try{localStorage.removeItem(FARM_CACHE_KEY);}catch{}document.querySelector(".garden-switcher")?.remove();renderNotes();renderFarmProfile();status("Materi terbuka untuk semua pengunjung. Login opsional.");
   }
  }catch(err){status("Firebase berhasil merespons, tetapi tampilan sesi gagal disiapkan: "+(err.message||err),true);}
 },err=>{
  authStateResolved=true;clearTimeout(authStateTimer);
  document.body.classList.remove("auth-pending");
  status("Gagal memeriksa sesi Firebase: "+(err.message||err),true);
 });;
 }catch(e){document.body.classList.remove("auth-pending");status("Gagal menginisialisasi Firebase: "+e.message,true);}
}
$("authForm")?.addEventListener("submit",async e=>{e.preventDefault();if(!auth)return;try{await signInWithEmailAndPassword(auth,$("authEmail").value.trim(),$("authPassword").value);}catch(err){status("Gagal masuk: "+friendlyAuthError(err),true);}});
$("googleLoginBtn")?.addEventListener("click",async()=>{if(!auth)return;try{const provider=new GoogleAuthProvider();provider.setCustomParameters({prompt:"select_account"});await signInWithPopup(auth,provider);}catch(err){status("Login Google gagal: "+friendlyAuthError(err),true);}});
$("facebookLoginBtn")?.addEventListener("click",async()=>{if(!auth)return;try{const provider=new FacebookAuthProvider();provider.addScope("email");await signInWithPopup(auth,provider);}catch(err){status("Login Facebook gagal: "+friendlyAuthError(err),true);}});

function friendlyAuthError(err){const map={"auth/popup-closed-by-user":"Jendela login ditutup sebelum selesai.","auth/popup-blocked":"Popup login diblokir browser. Izinkan popup lalu coba lagi.","auth/account-exists-with-different-credential":"Email ini sudah digunakan dengan metode login lain. Masuk dengan metode sebelumnya terlebih dahulu.","auth/unauthorized-domain":"Domain aplikasi belum diizinkan di Firebase Authentication.","auth/operation-not-allowed":"Metode login ini belum diaktifkan di Firebase Console.","auth/invalid-credential":"Email atau kata sandi salah.","auth/user-not-found":"Akun tidak ditemukan.","auth/wrong-password":"Kata sandi salah.","auth/email-already-in-use":"Email sudah terdaftar.","auth/weak-password":"Kata sandi terlalu lemah. Gunakan minimal 6 karakter.","auth/invalid-phone-number":"Format nomor HP tidak valid. Gunakan format +62…","auth/too-many-requests":"Terlalu banyak percobaan. Coba lagi nanti.","auth/operation-not-allowed":"Metode login ini belum diaktifkan di Firebase Console.","auth/quota-exceeded":"Kuota SMS Firebase sudah habis."};return map[err.code]||err.message||"Terjadi kesalahan.";}
function showRegister(){ $("authForm").hidden=true;$("loginTabs").hidden=true;$("emailLinks").hidden=true;$("phoneLogin").hidden=true;$("registerForm").hidden=false;$("registerBtn").hidden=true;status("Buat akun baru. Pastikan kedua kata sandi sama.");}
function showLogin(){ $("registerForm").hidden=true;$("authForm").hidden=authMode!=="email";$("loginTabs").hidden=false;$("emailLinks").hidden=authMode!=="email";$("phoneLogin").hidden=authMode!=="phone";$("registerBtn").hidden=false;status("Masuk menggunakan "+(authMode==="email"?"email":"nomor HP")+".");}
$("registerBtn")?.addEventListener("click",showRegister);
$("backLoginBtn")?.addEventListener("click",showLogin);
$("emailTab")?.addEventListener("click",()=>{authMode="email";showLogin();});
$("phoneTab")?.addEventListener("click",()=>{authMode="phone";showLogin();});
let resetPasswordMode=false;
function setResetPasswordMode(enabled){
 resetPasswordMode=enabled;
 $("authPassword").hidden=enabled;
 $("authPassword").required=!enabled;
 $("loginBtn").hidden=enabled;
 $("forgotBtn").textContent=enabled?"Kembali ke login":"Lupa password?";
 status(enabled?"Masukkan alamat email, lalu tekan Kirim tautan reset password.":"Masuk menggunakan email.");
}
$("forgotBtn")?.addEventListener("click",async()=>{
 if(!auth)return;
 if(!resetPasswordMode){setResetPasswordMode(true);$("authEmail").focus();return;}
 const email=$("authEmail").value.trim();
 if(!email){status("Masukkan alamat email terlebih dahulu.",true);$("authEmail").focus();return;}
 try{
  await sendPasswordResetEmail(auth,email);
  status("Jika email terdaftar, tautan reset password akan dikirim ke kotak masuknya.");
  setResetPasswordMode(false);
 }catch(err){status("Gagal mengirim reset password: "+friendlyAuthError(err),true);}
});
$("registerForm")?.addEventListener("submit",async e=>{e.preventDefault();if(!auth)return;const email=$("registerEmail").value.trim(),password=$("registerPassword").value,confirm=$("confirmPassword").value;if(password.length<6){status("Kata sandi minimal 6 karakter.",true);return;}if(password!==confirm){status("Konfirmasi kata sandi tidak cocok. Periksa kembali.",true);$("confirmPassword").focus();return;}try{await createUserWithEmailAndPassword(auth,email,password);status("Akun berhasil dibuat.");}catch(err){status("Pendaftaran gagal: "+friendlyAuthError(err),true);}});
function normalizePhone(value){let p=value.replace(/[\s()-]/g,"");if(p.startsWith("08"))p="+62"+p.slice(1);else if(p.startsWith("628"))p="+"+p;return p;}
$("sendOtpBtn")?.addEventListener("click",async()=>{if(!auth)return;const phone=normalizePhone($("phoneNumber").value.trim());if(!/^\+[1-9]\d{7,14}$/.test(phone)){status("Masukkan nomor HP diawali 08 atau 628, misalnya 08123456789 atau 628123456789.",true);return;}try{if(!recaptchaVerifier){recaptchaVerifier=new RecaptchaVerifier(auth,"recaptcha-container",{size:"invisible"});await recaptchaVerifier.render();}phoneConfirmation=await signInWithPhoneNumber(auth,phone,recaptchaVerifier);$("otpArea").hidden=false;status("Kode OTP dikirim melalui SMS ke "+phone+".");}catch(err){status("Gagal mengirim OTP ["+(err.code||"tanpa-kode")+"]: "+(err.message||friendlyAuthError(err))+" | Project aplikasi: "+(firebaseConfig.projectId||"TIDAK TERISI"),true);}});
$("verifyOtpBtn")?.addEventListener("click",async()=>{if(!phoneConfirmation){status("Minta kode OTP terlebih dahulu.",true);return;}const code=$("phoneOtp").value.trim();if(!/^\d{6}$/.test(code)){status("Masukkan kode OTP 6 digit.",true);return;}try{await phoneConfirmation.confirm(code);phoneConfirmation=null;status("Nomor HP berhasil diverifikasi.");}catch(err){status("Verifikasi OTP gagal: "+friendlyAuthError(err),true);}});

$("logoutBtn")?.addEventListener("click",async()=>{if(auth)try{await signOut(auth);}catch(e){status("Gagal keluar: "+e.message,true);}});
$("profileLogout")?.addEventListener("click",async()=>{if(auth)try{await signOut(auth);location.hash="beranda";}catch(e){status("Gagal keluar: "+e.message,true);}});
$("profileRefresh")?.addEventListener("click",()=>{if(currentUser){const name=currentUser.displayName||(currentUser.email?currentUser.email.split("@")[0]:"Pengguna");$("profileName").textContent=name;$("profileEmail").textContent=currentUser.email||currentUser.phoneNumber||"Email/nomor tidak tersedia";$("profileAvatar").textContent=(name.trim()[0]||"U").toUpperCase();status("Informasi profil diperbarui.");}});
function updateBottomNav(){
 const hash=(location.hash||"#beranda").slice(1);
 document.querySelectorAll(".bottom-nav a").forEach(a=>a.classList.toggle("active",a.dataset.nav===hash));
}
window.addEventListener("hashchange",updateBottomNav);
document.querySelectorAll(".bottom-nav a").forEach(a=>a.addEventListener("click",()=>{setTimeout(updateBottomNav,0);}));
updateBottomNav();
$("saveNote")?.addEventListener("click",async()=>{const text=$("noteText").value.trim();if(!text){$("noteText").focus();return;}const note={type:$("noteType").value,text,date:new Date().toLocaleString("id-ID")};
 try{const notes=localNotes();notes.push(note);localStorage.setItem(localNotesKey(),JSON.stringify(notes));$("noteText").value="";renderNotes();if(currentUser&&db){if(gardenManager?.activeId)await addDoc(collection(db,"users",currentUser.uid,"gardens",gardenManager.activeId,"notes"),{...note,createdAt:serverTimestamp()});await loadCloudNotes();status("Catatan tersimpan di perangkat dan Firebase.");}else{status("Catatan tersimpan di perangkat. Masuk untuk menyimpan salinan ke cloud.");}}
 catch(e){status("Catatan mungkin belum tersimpan: "+e.message,true);}
});
(function initExistingTools(){
 const dateInput=$("plantDate");try{if(dateInput)dateInput.value=farmProfile?.tanggal||localStorage.getItem("bc2-plant-date")||"";}catch{}
 function updateHst(){if(!dateInput.value){$("hstValue").textContent="—";$("hstCaption").textContent="Masukkan tanggal tanam untuk menghitung umur tanaman.";return;}const start=new Date(dateInput.value+"T00:00:00"),today=new Date();today.setHours(0,0,0,0);const diff=Math.floor((today-start)/86400000)+1;if(!Number.isFinite(diff)||diff<1){$("hstValue").textContent="—";$("hstCaption").textContent="Tanggal tanam belum valid atau berada di masa depan.";return;}$("hstValue").textContent=diff;$("hstCaption").textContent="Hari setelah tanam · dihitung dari tanggal yang kamu masukkan.";}
 dateInput?.addEventListener("change",async()=>{try{localStorage.setItem("bc2-plant-date",dateInput.value);}catch{}updateHst();if(gardenManager&&dateInput.value){try{await gardenManager.update({tanggal:dateInput.value});farmProfile=gardenManager.profile;cacheFarm(farmProfile);}catch(e){status("Tanggal tanam gagal disimpan: "+e.message,true);}}});window.addEventListener("bc2:garden-loaded",updateHst);if(dateInput)updateHst();
 $("calcBtn")?.addEventListener("click",()=>{const d=Number($("dose").value),w=Number($("water").value),p=Number($("plants").value),v=Number($("volumePlant").value);if(!(d>0&&w>0)){$("calcResult").textContent="Isi dosis dan volume air dengan angka lebih dari nol.";return;}const total=d*w;let out="<strong>"+total.toLocaleString("id-ID",{maximumFractionDigits:2})+" gram</strong>Total bahan untuk "+w+" liter larutan.";if(p>0&&v>0){const litres=p*v/1000,batches=litres/w;out+="<br>Perkiraan kebutuhan larutan untuk "+p.toLocaleString("id-ID")+" tanaman pada "+v+" ml/tanaman: "+litres.toLocaleString("id-ID",{maximumFractionDigits:2})+" liter.<br>Perkiraan total bahan: "+(d*litres).toLocaleString("id-ID",{maximumFractionDigits:2})+" gram ("+Math.ceil(batches)+" kali takaran "+w+" liter).";}$("calcResult").innerHTML=out;});
 renderNotes();
})();
// Public modules are available even when Firebase is unavailable or no user is signed in.
const publicContent=$("appContent");if(publicContent)publicContent.hidden=false;
const privateProfile=$("profil");if(privateProfile)privateProfile.hidden=!currentUser;
setupFirebase();
