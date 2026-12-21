import { Injectable, signal } from '@angular/core';

export type ConfirmVariant = 'normal' | 'warning' | 'danger';

export interface ConfirmOptions {
  title: string;
  message: string;
  confirmText?: string;
  cancelText?: string;
  variant?: ConfirmVariant;
}

interface ConfirmState extends ConfirmOptions {
  resolve: (value: boolean) => void;
}

/**
 * Fase B (B6): diálogo de confirmación asíncrono que reemplazará
 * window.confirm() / alert() (la migración de llamadas es Fase C).
 *
 *   const ok = await confirmService.confirm({ title, message, variant: 'danger' });
 *
 * Accesibilidad: foco restaurado al elemento que abrió el modal,
 * Escape cancela, Enter confirma (botón enfocado), Tab atrapa el foco
 * entre Cancelar/Aceptar.
 */
@Injectable({ providedIn: 'root' })
export class ConfirmService {
  private readonly _state = signal<ConfirmState | null>(null);
  readonly state = this._state.asReadonly();

  /** Elemento que disparó el modal, para restaurar el foco al cerrar. */
  private opener: HTMLElement | null = null;

  confirm(options: ConfirmOptions): Promise<boolean> {
    const active = document.activeElement;
    this.opener = active instanceof HTMLElement ? active : null;

    return new Promise<boolean>(resolve => {
      this._state.set({
        variant: 'normal',
        confirmText: 'Aceptar',
        cancelText: 'Cancelar',
        ...options,
        resolve: (value: boolean) => {
          this._state.set(null);
          resolve(value);
          this.restoreFocus();
        },
      });
    });
  }

  private restoreFocus(): void {
    if (this.opener && typeof this.opener.focus === 'function' && document.contains(this.opener)) {
      this.opener.focus();
    }
    this.opener = null;
  }
}
