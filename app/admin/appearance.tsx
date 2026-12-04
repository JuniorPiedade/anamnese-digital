'use client';
import {useState,useEffect} from 'react';
import {Sun,Moon,Palette,Check} from 'lucide-react';
const options=[{id:'mono',label:'Monochrome',Icon:Sun},{id:'dark',label:'Dark',Icon:Moon},{id:'vibes',label:'Vibes',Icon:Palette}] as const;
type Theme=typeof options[number]['id'];
export default function Appearance({studioId}:{studioId:string}){
 const key='anamnese-admin-theme:'+studioId;
 const [theme,setTheme]=useState<Theme>('mono'),[open,setOpen]=useState(false);
 useEffect(()=>{let value:Theme='mono';try{const stored=localStorage.getItem(key);if(options.some(o=>o.id===stored))value=stored as Theme}catch{}setTheme(value);document.querySelector('.dashboard')?.setAttribute('data-theme',value)},[key]);
 function choose(value:Theme){setTheme(value);document.querySelector('.dashboard')?.setAttribute('data-theme',value);try{localStorage.setItem(key,value)}catch{}setOpen(false)}
 return <div className="appearance-control"><button type="button" className="appearance-trigger" aria-expanded={open} onClick={()=>setOpen(!open)}><Palette size={16}/> <span>Aparência</span></button>{open&&<div className="appearance-menu"><p>Tema do meu painel</p>{options.map(({id,label,Icon})=><button type="button" key={id} aria-pressed={theme===id} onClick={()=>choose(id)}><Icon size={16}/>{label}{theme===id&&<Check size={15}/>}</button>)}<small>Preferência neste navegador. Não altera o portal da cliente.</small></div>}</div>
}
