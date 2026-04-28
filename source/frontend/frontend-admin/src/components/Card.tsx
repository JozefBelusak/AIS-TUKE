import type { PropsWithChildren } from 'react';

export default function Card({ children }: PropsWithChildren) {
  return (
    <div style={{
      border: '1px solid #333',
      borderRadius: 12,
      padding: 16,
      marginBottom: 12,
      background: 'rgba(255,255,255,0.02)'
    }}>
      {children}
    </div>
  );
}
