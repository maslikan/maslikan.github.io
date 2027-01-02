const tabs=[...document.querySelectorAll(".dashboard-tab")];
const panes=[...document.querySelectorAll(".dashboard-pane")];
const panels=document.getElementById("dashboardPanels");
if(tabs.length&&panes.length&&panels){
 let active=0,startX=0,startY=0;
 const names=tabs.map(t=>t.dataset.tab);
 function show(index,moveFocus=false){
  active=(index+tabs.length)%tabs.length;
  tabs.forEach((tab,i)=>{
   const on=i===active;
   tab.classList.toggle("active",on);
   tab.setAttribute("aria-selected",String(on));
   tab.tabIndex=on?0:-1;
  });
  panes.forEach((pane,i)=>{
   const on=i===active;
   pane.hidden=!on;
   pane.classList.toggle("active",on);
  });
  tabs[active].scrollIntoView({behavior:"smooth",block:"nearest",inline:"center"});
  if(moveFocus)tabs[active].focus({preventScroll:true});
 }
 tabs.forEach((tab,i)=>tab.addEventListener("click",()=>show(i)));
 document.querySelectorAll("[data-open-tab]").forEach(button=>button.addEventListener("click",()=>show(names.indexOf(button.dataset.openTab))));
 tabs.forEach((tab,i)=>tab.addEventListener("keydown",event=>{
  let next=null;
  if(event.key==="ArrowRight")next=i+1;
  if(event.key==="ArrowLeft")next=i-1;
  if(event.key==="Home")next=0;
  if(event.key==="End")next=tabs.length-1;
  if(next!==null){event.preventDefault();show(next,true);}
 }));
 panels.addEventListener("touchstart",event=>{
  if(event.touches.length!==1)return;
  startX=event.touches[0].clientX;startY=event.touches[0].clientY;
 },{passive:true});
 panels.addEventListener("touchend",event=>{
  if(!startX&&!startY)return;
  const dx=event.changedTouches[0].clientX-startX;
  const dy=event.changedTouches[0].clientY-startY;
  if(Math.abs(dx)>55&&Math.abs(dx)>Math.abs(dy)*1.25)show(active+(dx<0?1:-1));
  startX=0;startY=0;
 },{passive:true});
 show(0);
}