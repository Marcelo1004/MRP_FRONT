import { Injectable, signal } from '@angular/core';

export type ToastType = 'success' | 'error' | 'warning' | 'info';

export interface Toast {
  id: number;
  type: ToastType;
  message: string;
  /** ms; 0 = sin autocierre */
  timeout: number;
}

const DEFAULT_TIMEOUTS: Record<ToastType, number> = {
  success: 4000,
  info: 5000,
  warning: 7000,
  error: 9000,
};

/** Máximo de toasts apilados simultáneamente (los más viejos se descartan). */
const MAX_TOASTS = 4;

@Injectable({ providedIn: 'root' })
export class ToastService {
  private readonly _toasts = signal<Toast[]>([]);
  readonly toasts = this._toasts.asReadonly();

  private seq = 0;
  private readonly timers = new Map<number, ReturnType<typeof setTimeout>>();

  success(message: string, timeout?: number): void {
    this.show('success', message, timeout);
  }

  error(message: string, timeout?: number): void {
    this.show('error', message, timeout);
  }

  warning(message: string, timeout?: number): void {
    this.show('warning', message, timeout);
  }

  info(message: string, timeout?: number): void {
    this.show('info', message, timeout);
  }

  show(type: ToastType, message: string, timeout?: number): void {
    const id = ++this.seq;
    const effectiveTimeout = timeout ?? DEFAULT_TIMEOUTS[type];

    const toast: Toast = { id, type, message, timeout: effectiveTimeout };
    this._toasts.update(list => [...list, toast].slice(-MAX_TOASTS));

    if (effectiveTimeout > 0) {
      const timer = setTimeout(() => this.dismiss(id), effectiveTimeout);
      this.timers.set(id, timer);
    }
  }

  dismiss(id: number): void {
    const timer = this.timers.get(id);
    if (timer !== undefined) {
      clearTimeout(timer);
      this.timers.delete(id);
    }
    this._toasts.update(list => list.filter(t => t.id !== id));
  }

  dismissAll(): void {
    for (const timer of this.timers.values()) {
      clearTimeout(timer);
    }
    this.timers.clear();
    this._toasts.set([]);
  }
}
