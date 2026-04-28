// Simple toast bus
export type ToastKind = 'info' | 'success' | 'error' | 'warn';
export type Toast = { id: string; message: string; kind?: ToastKind };

type Listener = (t: Toast) => void;
const listeners = new Set<Listener>();

export function pushToast(message: string, kind: ToastKind = 'info') {
  const t: Toast = { id: Math.random().toString(36).slice(2), message, kind };
  listeners.forEach((l) => l(t));
}

export function onToast(l: Listener) {
  listeners.add(l);
  return () => listeners.delete(l);
}

