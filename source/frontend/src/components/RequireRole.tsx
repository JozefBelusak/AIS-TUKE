// src/components/RequireRole.tsx
import React from 'react';
import { Navigate } from 'react-router-dom';
import { getUser } from '../lib/session';

type Role = 'STUDENT' | 'TEACHER' | 'ADMIN' | 'HOUSINGOFFICE' | 'STUDYOFFICE' | 'DEPT_ADMIN';

export default function RequireRole({
  role,
  children,
}: {
  role: Role | Role[];
  children: React.ReactNode;
}) {
  const u = getUser();
  if (!u) return <Navigate to="/login" replace />;

  const allowed = Array.isArray(role) ? role.includes(u.role as Role) : u.role === role;
  if (!allowed) return <Navigate to="/" replace />;

  return <>{children}</>;
}
