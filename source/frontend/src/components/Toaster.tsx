import React, { useEffect, useState } from 'react';
import { onToast, type Toast } from '../lib/toast';

export default function Toaster() {
  const [items, setItems] = useState<Toast[]>([]);
  useEffect(() => {
    return onToast((t) => {
      setItems((curr) => [...curr, t]);
      setTimeout(() => setItems((curr) => curr.filter((x) => x.id !== t.id)), 4000);
    });
  }, []);
  return (
    <div style={{ position: 'fixed', right: 16, bottom: 16, zIndex: 50, display: 'grid', gap: 8 }}>
      {items.map((t) => (
        <div key={t.id} className="toast fade-in" role="status">
          <span>{t.message}</span>
        </div>
      ))}
    </div>
  );
}

