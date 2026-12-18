'use client';

import { usePathname, useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useState, useTransition } from 'react';
import { CalendarDays, ChevronDown, MapPin, List, Map as MapIcon, SlidersHorizontal, X } from 'lucide-react';
import { CategoryIcon } from '@/components/ui/Icon';
import { Spinner } from '@/components/ui/Spinner';
import type { CategoryLite } from '@/components/common/CategoryGlyph';

import { addDays } from '@/lib/time';

const WHEN = [
  { value: 'week', label: 'Next 7 days' },
  { value: 'today', label: 'Today' },
  { value: 'weekend', label: 'This weekend' },
  { value: 'month', label: 'This month' },
  { value: 'all', label: 'Any time' },
];

const PRICE = [
  { value: 'any', label: 'Any price' },
  { value: 'free', label: 'Free' },
  { value: 'under-200', label: 'Under R200' },
  { value: '200-500', label: 'R200 – R500' },
  { value: 'over-500', label: 'Over R500' },
];

const NEAR = [
  { value: '', label: 'Whole city' },
  { value: '5', label: 'Within 5 km' },
  { value: '10', label: 'Within 10 km' },
  { value: '25', label: 'Within 25 km' },
  { value: '50', label: 'Within 50 km' },
];

export function EventFilters({
  today, cities,
  categories,
  current,
}: {
  today: string;
  cities: { slug: string; name: string; count: number }[];
  categories: CategoryLite[];
  current: { city: string; when: string; cats: string[]; price: string; near: string; view: string; day: string };
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [pending, start] = useTransition();

  // Selections change instantly; results follow when the server responds.
  const [optimistic, setOptimistic] = useState<{ city?: string; view?: string }>({});
  useEffect(() => setOptimistic({}), [current.city, current.view]);
  const city = optimistic.city ?? current.city;
  const view = optimistic.view ?? current.view;
  // Let the results area dim softly while new ones load (see .event-results in globals.css).
  useEffect(() => {
    document.body.toggleAttribute('data-filtering', pending);
    return () => document.body.removeAttribute('data-filtering');
  }, [pending]);

  const set = (patch: Record<string, string | null>) => {
    const next = new URLSearchParams(params.toString());
    for (const [k, v] of Object.entries(patch)) {
      if (v == null || v === '') next.delete(k);
      else next.set(k, v);
    }
    start(() => router.push(`${pathname}?${next.toString()}`, { scroll: false }));
  };
  const toggleCat = (slug: string) => {
    const cats = current.cats.includes(slug) ? current.cats.filter((c) => c !== slug) : [...current.cats, slug];
    set({ cat: cats.join(',') || null });
  };
  const [expanded,setExpanded] = useState(false);
  const count = current.cats.length + Number(current.price !== 'any') + Number(!!current.near) + Number(!!current.day);
  const inMap = view === 'map';
  const nextView = inMap ? 'list' : 'map';
  return (
    <div className="lineup">
      <header>
        <h1>What’s on<span>?</span></h1>
        {pending && <Spinner />}
        <button type="button" onClick={() => {
          setOptimistic(o => ({...o, view:nextView}));
          set({view:inMap ? null : 'map'});
        }}>
          {inMap ? <List size={17}/> : <MapIcon size={17}/>}
          {inMap ? 'List' : 'Map'}
        </button>
      </header>
      <div className="lineup-controls">
        <label>
          <MapPin size={17}/>
          <span>{cities.find(c=>c.slug===city)?.name ?? 'All of SA'}</span>
          <ChevronDown size={16}/>
          <select aria-label="City" value={city} onChange={e=>{
            const value=e.target.value;
            setOptimistic(o=>({...o,city:value}));
            set({city:value,near:null});
          }}>
            {cities.map(c=><option key={c.slug} value={c.slug}>{c.name}{c.count ? ' ('+c.count+')' : ''}</option>)}
          </select>
        </label>
        <label>
          <CalendarDays size={17}/>
          <span>{current.day ? new Date(current.day+'T12:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'}) : WHEN.find(w=>w.value===current.when)?.label ?? 'Next 7 days'}</span>
          <ChevronDown size={16}/>
          <select aria-label="When" value={current.day ? 'day' : current.when} onChange={e=>set({when:e.target.value==='week'?null:e.target.value,day:null})}>
            {current.day && <option value="day">{current.day}</option>}
            {WHEN.map(w=><option key={w.value} value={w.value}>{w.label}</option>)}
          </select>
        </label>
        <button aria-label="Filters" aria-expanded={expanded} aria-controls="lineup-panel" onClick={()=>setExpanded(!expanded)}>
          <SlidersHorizontal size={17}/><span>Filters</span>{count>0 && <b>{count}</b>}
        </button>
      </div>
      <div className="week-strip" role="group" aria-label="Events by day">
        {Array.from({length:7}, (_,i) => {
          const key = addDays(today,i);
          const date = new Date(key+'T12:00:00Z');
          const selected = current.day === key || (!i && current.when === 'today');
          return <button key={key} type="button" aria-pressed={selected}
            aria-label={date.toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long',timeZone:'UTC'})}
            onClick={()=>set({day:selected ? null : key,when:null})}>
            {i ? date.toLocaleDateString('en-GB',{weekday:'short',timeZone:'UTC'}) : 'Today'}
            <strong>{date.getUTCDate()}</strong>
          </button>
        })}
      </div>
      <div id="lineup-panel" hidden={!expanded}>
      <label className="flex items-center gap-3 text-sm font-bold">Pick a date
        <input className="rounded-lg border p-2" type="date" value={current.day} onChange={e=>set({day:e.target.value||null,when:null})}/>
      </label>
      <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Event type">
        {categories.map((c) => (
          <button key={c.slug} type="button" className="chip" aria-pressed={current.cats.includes(c.slug)} onClick={() => toggleCat(c.slug)}>
            <CategoryIcon name={c.icon} size={15} />
            {c.label}
          </button>
        ))}
      </div>

      <div className="mt-3 flex flex-wrap items-center gap-2">
        <SlidersHorizontal size={16} className="text-ink-3" aria-hidden="true" />
        <label className="sr-only" htmlFor="ev-price">
          Price
        </label>
        <select id="ev-price" className="select !h-9 !w-auto !rounded-full !py-0 !pl-3.5 text-sm" value={current.price} onChange={(e) => set({ price: e.target.value === 'any' ? null : e.target.value })}>
          {PRICE.map((p) => (
            <option key={p.value} value={p.value}>
              {p.label}
            </option>
          ))}
        </select>
        <label className="sr-only" htmlFor="ev-near">
          Distance
        </label>
        <select id="ev-near" className="select !h-9 !w-auto !rounded-full !py-0 !pl-3.5 text-sm" value={current.near} onChange={(e) => set({ near: e.target.value || null })}>
          {NEAR.map((n) => (
            <option key={n.value} value={n.value}>
              {n.label}
            </option>
          ))}
        </select>
        {count > 0 ? (
          <button type="button" className="btn btn-sm text-ink-3 hover:text-ink" onClick={() => set({ cat: null, price: null, near: null, day:null })}>
            <X size={14} aria-hidden="true" /> Clear filters
          </button>
        ) : null}
      </div>
      </div>
    </div>
  );
}
