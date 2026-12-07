'use client';
import {useEffect} from 'react';
export default function ActivityTracker(){
 useEffect(()=>{
  let last=Date.now(),sent=-1,busy=false;
  const touch=()=>{last=Date.now()};
  const tick=async()=>{const now=Date.now(),minute=Math.floor(now/60000);if(document.visibilityState!=='visible'||now-last>90000||sent===minute||busy)return;busy=true;try{const r=await fetch('/api/professional-activity',{method:'POST',credentials:'same-origin',cache:'no-store'});if(r.ok)sent=minute;}catch{}finally{busy=false}};
  const events=['pointerdown','keydown','scroll','touchstart'];
  events.forEach(e=>window.addEventListener(e,touch,{passive:true}));
  void tick();const timer=window.setInterval(tick,15000);
  return()=>{clearInterval(timer);events.forEach(e=>window.removeEventListener(e,touch))};
 },[]);
 return null;
}
