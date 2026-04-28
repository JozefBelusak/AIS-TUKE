import { useEffect, useState } from 'react';
export default function Search({ onChange }: { onChange: (q: string)=>void }) {
  const [v, setV] = useState('');
  useEffect(()=>{ const t=setTimeout(()=>onChange(v.trim()), 250); return ()=>clearTimeout(t); },[v]);
  return <input className="input" placeholder="Hľadať predmet… (kód/názov)"
    value={v} onChange={e=>setV(e.target.value)} />;
}
