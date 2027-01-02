import { initializeApp, getApps, getApp } from "firebase/app";
import { getAuth, onAuthStateChanged } from "firebase/auth";
import { getFirestore, doc, getDoc } from "firebase/firestore";
const config={apiKey:import.meta.env.VITE_FIREBASE_API_KEY||"",authDomain:import.meta.env.VITE_FIREBASE_AUTH_DOMAIN||"",projectId:import.meta.env.VITE_FIREBASE_PROJECT_ID||"",storageBucket:import.meta.env.VITE_FIREBASE_STORAGE_BUCKET||"",messagingSenderId:import.meta.env.VITE_FIREBASE_MESSAGING_SENDER_ID||"",appId:import.meta.env.VITE_FIREBASE_APP_ID||""};
if(Object.values(config).every(Boolean)){
 const app=getApps().length?getApp():initializeApp(config),auth=getAuth(app),db=getFirestore(app);
 onAuthStateChanged(auth,async user=>{
  if(!user)return;
  try{const snap=await getDoc(doc(db,"users",user.uid,"farm","profile"));if(snap.exists()){const data=snap.data();delete data.updatedAt;localStorage.setItem("bc2-farm-profile",JSON.stringify(data));window.dispatchEvent(new CustomEvent("bc2:farm-profile",{detail:data}));}}
  catch(e){const el=document.getElementById("farm-summary");if(el)el.textContent="Data tanam cloud gagal dimuat: "+e.message;}
 });
}
