/**
 * Notificaciones tipo toast, independientes del framework.
 * Cualquier isla (React) o script de Astro llama a `toast()`; el componente
 * `Toaster.astro` escucha el evento y las muestra con transición.
 */
export type ToastTone = 'info' | 'success' | 'warning' | 'error';

export type ToastOptions = {
  tone?: ToastTone;
  /** Milisegundos visibles. Por defecto 3800 (6000 si tiene acción). */
  duration?: number;
  action?: { label: string; onClick: () => void };
};

export type ToastDetail = ToastOptions & { message: string };

export const TOAST_EVENT = 'carpintero:toast';

export function toast(message: string, options: ToastOptions = {}): void {
  if (typeof window === 'undefined') return;
  window.dispatchEvent(new CustomEvent<ToastDetail>(TOAST_EVENT, { detail: { message, ...options } }));
}
