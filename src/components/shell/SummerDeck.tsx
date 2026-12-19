'use client';

import { useCallback, useState, useRef, useEffect, useTransition } from 'react';
import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { SunMark } from '../ui/Logo';
import styles from './SummerDeck.module.css';
import './summer.css';

const slides = [
  ['/', 'Home', 'Dive', 'in', 'Find a plan', '#f5e9d5', '#123d40'],
  ['/whats-on', 'What’s on', 'What’s', 'on?', 'See the tickets', '#042f30', '#ff9878'],
  ['/plans', 'Day plans', 'Day', 'plans', 'Build my day', '#fff5e5', '#993e29'],
  ['/explore', 'Explore', 'Go', 'explore', 'Explore the map', '#d9e78a', '#163f29'],
  ['/challenges', 'Challenges', 'Game', 'on', 'Take a challenge', '#f28c38', '#58192b'],
  ['/my-summer', 'My summer', 'My', 'summer', 'Open my album', '#ffd6bc', '#723324'],
];
// Artwork and page themes retain their original asset numbers.
const themes = [0,3,2,1,4,5];
const wrap = (n: number) => (n + slides.length) % slides.length;

export function SummerDeck({children, member=false, admin=false}: {children: React.ReactNode; member?:boolean; admin?:boolean}) {
  const path = usePathname();
  const current = slides.findIndex(s => s[0] === path || (s[0]==='/whats-on' && path.startsWith('/events/')) || (s[0]==='/my-summer' && ['/my-summer/saved','/my-summer/bucket-list'].includes(path)));
  if (current < 0) {
    const chapter = path.startsWith('/plans/') || path.startsWith('/moods/') ? 'route'
      : path.startsWith('/my-summer/') || path === '/profile' ? 'journal'
      : path.startsWith('/this-weekend/') || path === '/submit/event' ? 'live'
      : 'coast';
    return <div data-chapter={chapter}>{children}</div>;
  }
  return <Deck key={current} current={current} member={member} admin={admin}>{children}</Deck>;
}

function Deck({current, children,member,admin}: {current:number; children:React.ReactNode;member:boolean;admin:boolean}) {
  const router = useRouter();
  const [open,setOpen] = useState(current === 0);
  const [leaving,setLeaving] = useState(false);
  const [pending,navigate] = useTransition();
  const timer=useRef<number | undefined>(undefined);
  const returning=useRef<HTMLButtonElement>(null);
  useEffect(()=>{
    if(current===0 && new URLSearchParams(location.search).get('view')==='home') setOpen(false);
    return ()=>window.clearTimeout(timer.current);
  },[current]);
  useEffect(()=>{
    if(!open) window.dispatchEvent(new Event('resize'));
  },[open]);
  const [index,setIndex] = useState(current);
  const [direction,setDirection] = useState(1);
  const start = useRef<{x:number;y:number}|null>(null);
  const stage=useRef<HTMLDivElement>(null);
  const block = useRef(0);
  const [href,name,top,bottom,label,background,color] = slides[index];
  const move = useCallback((d:number) => {
    if(leaving || pending) return;
    if(!open) window.scrollTo({top:0,behavior:'instant'});
    stage.current?.removeAttribute('data-panning');
    stage.current?.style.removeProperty('--pan');
    setDirection(d);
    setIndex(i=>wrap(i+d));
    setOpen(true);
  }, [leaving, pending, open]);
  function enter() {
    if(leaving || pending) return;
    const target = href==='/' ? '/?view=home' : href;
    setLeaving(true);
    if(index!==current) router.prefetch(target);
    timer.current=window.setTimeout(()=>{
      if(index===current){
        setOpen(false);
        setLeaving(false);
        requestAnimationFrame(()=>returning.current?.focus({preventScroll:true}));
      } else navigate(()=>router.push(target));
    },matchMedia('(prefers-reduced-motion:reduce)').matches?0:400);
  }
  useEffect(()=>{
    if(!open) return;
    function keys(e:KeyboardEvent){
      if(e.altKey || e.metaKey || e.ctrlKey || leaving) return;
      if(e.key==='ArrowRight') move(1);
      if(e.key==='ArrowLeft') move(-1);
      if(e.key==='Escape'){setIndex(current);setOpen(false)}
    }
    window.addEventListener('keydown',keys);
    return ()=>window.removeEventListener('keydown',keys);
  },[open,current,leaving,move]);
  return <div className={styles.shell} data-season={themes[current]}
    onPointerDown={e=>{
      start.current=null;
      block.current=0;
      if(!e.isPrimary || e.button!==0 || (e.target as Element).closest('input,textarea,select,[role=slider],.leaflet-container,.maplibregl-map,[contenteditable],dialog,[role=dialog],.overflow-x-auto,.night-detail')) return;
      start.current={x:e.clientX,y:e.clientY};
    }}
    onPointerMove={e=>{
      const node=stage.current;
      if(!node||!start.current||leaving||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
      const dx=e.clientX-start.current.x;
      if(Math.abs(dx)<6||Math.abs(dx)<Math.abs(e.clientY-start.current.y))return;
      node.dataset.panning='';
      node.style.setProperty('--pan',Math.max(-node.clientWidth,Math.min(dx,node.clientWidth))+'px');
    }}
    onPointerCancel={()=>{start.current=null;stage.current?.removeAttribute('data-panning');stage.current?.style.removeProperty('--pan')}}
    onPointerUp={e=>{
      const p=start.current;
      start.current=null;
      if(!p) return;
      const dx=e.clientX-p.x;
      // A touch right after a pan can end without a compatibility click.
      // Activate only our navigation buttons and suppress the follow-up click.
      if(e.pointerType==='touch' && Math.hypot(dx,e.clientY-p.y)<10){
        const button=(e.target as Element).closest('button');
        if(button && button.closest('.'+styles.row+',.'+styles.tools)){
          button.click();
          block.current=performance.now()+400;
          return;
        }
      }
      if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(e.clientY-p.y)*1.5){
        block.current=performance.now()+250;
        move(dx<0?1:-1);
      } else {stage.current?.removeAttribute("data-panning");stage.current?.style.removeProperty("--pan")}
    }}
    onClickCapture={e=>{if(e.detail>0 && performance.now()<block.current){e.stopPropagation();e.preventDefault()}}}>
    {open && <section className={styles.deck} data-leaving={leaving} aria-busy={leaving} style={{background,color}} aria-label="Summer sections">
      <div className={styles.row}><button onClick={()=>router.push(member?'/profile':'/login')} aria-label="Account"><SunMark size={28}/> Somer</button>
      <button onClick={enter}>{name} ↓</button></div>
      <small aria-live="polite">{name} · 0{index+1} / 06<i className={styles.index} aria-hidden="true"><b style={{transform: "translateX("+index*100+"%)"}} /></i></small>
      {leaving && <span className={styles.loading} role="status">Opening {name}…</span>}
      {leaving && <div className={styles.paint} aria-hidden="true">
        <svg viewBox="0 0 100 30" preserveAspectRatio="none">
          <path fill="currentColor" d="M0 0H100V19Q93 30 88 14T76 12C73 19 74 28 67 28S61 6 54 6 49 18 43 18 38 9 33 9 29 25 22 25 17 4 11 4 6 20 0 18Z"/>
        </svg>
      </div>}
      <div onPointerMove={e=>{
        if(e.pointerType!=='mouse'||leaving||start.current)return;
        const el=e.currentTarget, box=el.getBoundingClientRect();
        el.style.setProperty('--mx',((e.clientX-box.left)/box.width-.5)*14+'px');
        el.style.setProperty('--my',Math.max(-5,Math.min(5,(e.clientY-box.top-box.height/2)*.04))+'px');
      }} ref={stage} className={styles.stage} onClick={enter} style={{['--dir' as string]:direction}}>
        <h1 key={name}>{top} <span>{bottom}</span></h1>
        <div className={styles.track} aria-hidden="true">
          {[-2,-1,0,1,2].map(offset=>{
            const slide=wrap(index+offset);
            return <div key={slide} data-depth={Math.abs(offset)} style={{['--offset' as string]:offset}}>
              <div style={Math.abs(offset) < 2 ? {backgroundImage:'url(/summer-deck/'+themes[slide]+'-0.webp)'} : undefined}/>
            </div>;
          })}
        </div>
        <div key={href} className={styles.prop} style={{backgroundImage:'url(/summer-deck/'+themes[index]+'-prop.webp)'}}/>
      </div>
      <div className={styles.row}>
        <button aria-label="Previous section" onClick={()=>move(-1)}>←</button>
        <button style={{color:background,background:color}} onClick={enter}>{label}</button>
        <button aria-label="Next section" onClick={()=>move(1)}>→</button>
      </div>
    </section>}
    <div hidden={open} className={styles.content}>
      <div className={styles.tools}>
        <button ref={returning} onClick={()=>{setIndex(current);setOpen(true);window.scrollTo({top:0,behavior:'instant'})}}>← {slides[current][1]} cover</button>
        {admin && <Link href="/admin">Admin</Link>}
        <Link href={member?'/profile':'/login'}>{member?'Profile':'Sign in'}</Link>
        <button aria-label="Previous section" onClick={()=>move(-1)}>←</button>
        <button aria-label="Next section" onClick={()=>move(1)}>→</button>
      </div>
      {children}
    </div>
  </div>
}
