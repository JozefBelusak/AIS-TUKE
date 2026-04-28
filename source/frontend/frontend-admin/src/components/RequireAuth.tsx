// src/components/RequireAuth.tsx
import type { JSX } from 'react';
import { isAuthed } from '../lib/session';
import { Navigate, useLocation } from 'react-router-dom';

export default function RequireAuth({ children }: { children: JSX.Element }) {
  const loc = useLocation();
  if (!isAuthed()) return <Navigate to="/login" replace state={{ from: loc }} />;
  return children;
}
