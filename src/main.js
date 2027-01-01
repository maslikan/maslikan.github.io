import { initializeApp } from "firebase/app";
import { getAuth, onAuthStateChanged, createUserWithEmailAndPassword, signInWithEmailAndPassword, signOut } from "firebase/auth";
import { getFirestore, collection, addDoc, getDocs, serverTimestamp, query, orderBy } from "firebase/firestore";

const firebaseConfig = {
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY || "",
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN || "",
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID || "",
  storageBucket: import.meta.env.VITE_FIREBASE_STORAGE_BUCKET || "",
  messagingSenderId: import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID || "",
  appId: import.meta.env.VITE_FIREBASE_APP_ID || ""
};
const configured = Object.values(firebaseConfig).every(Boolean);
let auth = null, db = null, currentUser = null, cloudNotes = [];
const $ = id => document.getElementById(id);
const status = (message, error=false) => { const el=$("authStatus"); if(el){el.textContent=message;el.style.color=error?"#b33b31":"var(--muted)";} };
const localNotes = () => { try{return JSON.parse(localStorage.getItem("bc2-notes")||"[]");}catch{return [];} };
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
 try{const q=query(collection(db,"users",currentUser.uid,"notes"),orderBy("createdAt","desc"));const snap=await getDocs(q);cloudNotes=snap.docs.map(d=>({id:d.id,...d.data(),date:d.data().date||"Tersimpan di cloud"}));renderNotes();}
 catch(e){status("Login aktif, tetapi jurnal cloud gagal dibaca: "+e.message,true);}
}
function setupFirebase(){
 if(!configured){status("Firebase belum dikonfigurasi. Tambahkan 6 variabel VITE_FIREBASE_* di GitHub Actions Variables. Jurnal lokal tetap berfungsi.",true);$("loginBtn").disabled=true;$("registerBtn").disabled=true;return;}
 try{const app=initializeApp(firebaseConfig);auth=getAuth(app);db=getFirestore(app);
 onAuthStateChanged(auth,async user=>{currentUser=user;document.body.classList.toggle("authenticated",!!user);$("appContent").hidden=!user;$("authForm").hidden=!!user;$("logoutBtn").hidden=!user;$("registerBtn").hidden=!!user;$("accountTitle").textContent=user?"Akun aktif":"Masuk ke Budidaya Cabai 2.0";$("accountDescription").textContent=user?"Kamu sudah masuk. Data jurnal tersimpan pada akun Firebase ini.":"Silakan masuk atau buat akun untuk membuka aplikasi dan menyimpan data kebun secara pribadi.";
 if(user){status("Masuk sebagai "+user.email+". Jurnal cloud sedang dimuat…");await loadCloudNotes();status("Terhubung sebagai "+user.email+". Catatan baru akan disimpan ke Firebase.");}
 else{cloudNotes=[];renderNotes();status("Masuk atau daftar untuk melanjutkan.");}});
 }catch(e){status("Gagal menginisialisasi Firebase: "+e.message,true);}
}
$("authForm")?.addEventListener("submit",async e=>{e.preventDefault();if(!auth)return;try{await signInWithEmailAndPassword(auth,$("authEmail").value.trim(),$("authPassword").value);}catch(err){status("Gagal masuk: "+err.message,true);}});
$("registerBtn")?.addEventListener("click",async()=>{if(!auth)return;const email=$("authEmail").value.trim(),password=$("authPassword").value;if(!email||password.length<6){status("Isi email dan kata sandi minimal 6 karakter untuk mendaftar.",true);return;}try{await createUserWithEmailAndPassword(auth,email,password);status("Akun berhasil dibuat.");}catch(err){status("Pendaftaran gagal: "+err.message,true);}});
$("logoutBtn")?.addEventListener("click",async()=>{if(auth)try{await signOut(auth);}catch(e){status("Gagal keluar: "+e.message,true);}});
$("saveNote")?.addEventListener("click",async()=>{const text=$("noteText").value.trim();if(!text){$("noteText").focus();return;}const note={type:$("noteType").value,text,date:new Date().toLocaleString("id-ID")};
 try{const notes=localNotes();notes.push(note);localStorage.setItem("bc2-notes",JSON.stringify(notes));$("noteText").value="";renderNotes();if(currentUser&&db){await addDoc(collection(db,"users",currentUser.uid,"notes"),{...note,createdAt:serverTimestamp()});await loadCloudNotes();status("Catatan tersimpan di perangkat dan Firebase.");}else{status("Catatan tersimpan di perangkat. Masuk untuk menyimpan salinan ke cloud.");}}
 catch(e){status("Catatan mungkin belum tersimpan: "+e.message,true);}
});
(function initExistingTools(){
 const dateInput=$("plantDate");try{dateInput.value=localStorage.getItem("bc2-plant-date")||"";}catch{}
 function updateHst(){if(!dateInput.value){$("hstValue").textContent="—";$("hstCaption").textContent="Masukkan tanggal tanam untuk menghitung umur tanaman.";return;}const start=new Date(dateInput.value+"T00:00:00"),today=new Date();today.setHours(0,0,0,0);const diff=Math.floor((today-start)/86400000)+1;if(!Number.isFinite(diff)||diff<1){$("hstValue").textContent="—";$("hstCaption").textContent="Tanggal tanam belum valid atau berada di masa depan.";return;}$("hstValue").textContent=diff;$("hstCaption").textContent="Hari setelah tanam · dihitung dari tanggal yang kamu masukkan.";}
 dateInput.addEventListener("change",()=>{try{localStorage.setItem("bc2-plant-date",dateInput.value);}catch{}updateHst();});updateHst();
 $("calcBtn").addEventListener("click",()=>{const d=Number($("dose").value),w=Number($("water").value),p=Number($("plants").value),v=Number($("volumePlant").value);if(!(d>0&&w>0)){$("calcResult").textContent="Isi dosis dan volume air dengan angka lebih dari nol.";return;}const total=d*w;let out="<strong>"+total.toLocaleString("id-ID",{maximumFractionDigits:2})+" gram</strong>Total bahan untuk "+w+" liter larutan.";if(p>0&&v>0){const litres=p*v/1000,batches=litres/w;out+="<br>Perkiraan kebutuhan larutan untuk "+p.toLocaleString("id-ID")+" tanaman pada "+v+" ml/tanaman: "+litres.toLocaleString("id-ID",{maximumFractionDigits:2})+" liter.<br>Perkiraan total bahan: "+(d*litres).toLocaleString("id-ID",{maximumFractionDigits:2})+" gram ("+Math.ceil(batches)+" kali takaran "+w+" liter).";}$("calcResult").innerHTML=out;});
 renderNotes();
})();
setupFirebase();
