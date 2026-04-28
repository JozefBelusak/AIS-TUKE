// src/lib/session.ts
export type User = {
  id: string;
  role: 'STUDENT' | 'TEACHER' | 'ADMIN' | 'HOUSINGOFFICE' | 'STUDYOFFICE';
  firstName?: string;
  lastName?: string;
  mustChangePassword?: boolean;
};

const K_TOKEN = 'ais.token';
const K_USER = 'ais.user';
const K_STUDENT = 'ais.studentId';

export const getToken = () => localStorage.getItem(K_TOKEN) || '';
export const getUser = (): User | null => {
  const raw = localStorage.getItem(K_USER);
  return raw ? (JSON.parse(raw) as User) : null;
};
export const isAuthed = () => !!getToken();

export const setAuth = (token: string, user: User) => {
  localStorage.setItem(K_TOKEN, token);
  localStorage.setItem(K_USER, JSON.stringify(user));
};
export const logout = () => {
  localStorage.removeItem(K_TOKEN);
  localStorage.removeItem(K_USER);
  // studentId necháme, ak chceš aj ten zmazať, odkomentuj:
  // localStorage.removeItem(K_STUDENT);
};

export const getActiveStudentId = () => localStorage.getItem(K_STUDENT) || '';
export const setActiveStudentId = (id: string) => localStorage.setItem(K_STUDENT, id);
