import { Injectable, inject, signal } from '@angular/core';
import { ApiErrorInfo, ApiErrorService } from '../api-error.service';

export interface ErrorModalData {
  title: string;
  message: string;
  details?: string[];
}

/**
 * Fase B (B5): modal global de errores de negocio / backend.
 *
 * Regla crítica: NO cierra ni resetea el formulario de origen,
 * NO pierde componentes BOM ni líneas MPS, NO navega.
 * Solo muestra el error para que el usuario corrija y reintente.
 */
@Injectable({ providedIn: 'root' })
export class ErrorModalService {
  private readonly apiError = inject(ApiErrorService);

  private readonly _data = signal<ErrorModalData | null>(null);
  readonly data = this._data.asReadonly();

  /** Muestra el modal parseando cualquier error HTTP/servicio. */
  show(error: unknown, title = 'No se pudo completar la operación'): void {
    const info: ApiErrorInfo = this.apiError.parse(error);
    this._data.set({
      title,
      message: info.message,
      details: info.details,
    });
  }

  /** Muestra un mensaje ya construido (validaciones de cliente). */
  showRaw(message: string, title = 'No se pudo completar la operación', details?: string[]): void {
    this._data.set({ title, message, details });
  }

  close(): void {
    this._data.set(null);
  }
}
