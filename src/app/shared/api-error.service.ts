import { Injectable, inject } from '@angular/core';
import { HttpErrorResponse } from '@angular/common/http';

export interface ApiErrorInfo {
  code: string;
  message: string;
  details?: string[];
  status?: number;
}

/**
 * Fase B (D5): parser único y amigable de errores de la API.
 *
 * Lee la estructura real de ApiResponse:
 *   err.error.error.{ code, message, details }
 *
 * Reglas:
 *  - NUNCA expone al usuario: "Http failure response...", HttpErrorResponse,
 *    stack traces, SQL, URLs internas, nombres de excepciones Java,
 *    objetos JSON crudos ni el mensaje HTTP genérico.
 *  - Códigos de negocio conocidos → mensaje en español.
 *  - Código desconocido → se usa el message "limpio" del backend si pasa el filtro.
 *  - Fallback → mensaje genérico en español.
 */
@Injectable({ providedIn: 'root' })
export class ApiErrorService {
  private static readonly FALLBACK =
    'No se pudo completar la operación. Intente nuevamente.';

  /** Mensajes amigables en español para los códigos de negocio del backend. */
  private static readonly BUSINESS_MESSAGES: Record<string, string> = {
    DUPLICATE_VERSION: 'La versión indicada ya existe para este producto. Use otra versión.',
    DUPLICATE_CODE: 'El código indicado ya existe. Ingrese un código diferente.',
    DUPLICATE_COMPONENT: 'Un mismo componente está repetido dentro de la lista. Elimine el duplicado.',
    SELF_REFERENCE: 'Un producto no puede ser componente de sí mismo.',
    BOM_CYCLE: 'La estructura de la lista de materiales genera un ciclo. Revise los componentes.',
    ACTIVE_BOM_EXISTS: 'Ya existe una lista de materiales activa para este producto. Desactívela antes de continuar.',
    VALIDATION_ERROR: 'Revise los campos marcados: algunos datos no son válidos.',
    INVALID_PERIOD: 'El período indicado no es válido. La fecha de inicio debe ser anterior a la de fin.',
    INVALID_QUANTITY: 'La cantidad debe ser mayor a cero.',
    REQUIRED_DATE_OUT_OF_PERIOD: 'La fecha requerida debe estar dentro del período del plan.',
    EMPTY_MPS: 'El plan debe contener al menos una línea de demanda.',
    INVALID_ITEM_TYPE: 'El tipo de artículo no está permitido para esta operación.',
    INVALID_STATUS: 'La transición de estado no está permitida.',
    INACTIVE_SUPPLIER: 'El proveedor seleccionado está inactivo. Reactívelo o elija otro.',
    DATA_INCONSISTENT: 'Los datos están inconsistentes. Recargue la información e intente nuevamente.',
    DUPLICATE_ACTIVE_RECORD: 'Existe más de un registro activo donde solo puede haber uno. Contacte al administrador.',
    NOT_FOUND: 'El recurso solicitado no existe.',
    BAD_CREDENTIALS: 'Usuario o contraseña incorrectos.',
    UNAUTHORIZED: 'Su sesión no es válida. Inicie sesión nuevamente.',
    FORBIDDEN: 'No tiene permisos para realizar esta acción.',
  };

  /** Estados HTTP mínimos requeridos (sin código de negocio). */
  private static readonly STATUS_MESSAGES: Record<number, string> = {
    0: 'No se pudo conectar con el servidor. Verifique su conexión e intente nuevamente.',
    400: 'La solicitud contiene datos inválidos. Revise los campos e intente nuevamente.',
    401: 'Su sesión ha expirado o no es válida. Inicie sesión nuevamente.',
    403: 'No tiene permisos para realizar esta acción.',
    404: 'El recurso solicitado no fue encontrado.',
    409: 'La operación entra en conflicto con el estado actual del recurso.',
    500: 'Ocurrió un error en el servidor. Intente nuevamente.',
    502: 'El servidor no respondió correctamente. Intente nuevamente.',
    503: 'El servicio no está disponible temporalmente. Intente nuevamente.',
  };

  /** Patrones que jamás deben mostrarse al usuario. */
  private static readonly FORBIDDEN_PATTERNS: RegExp[] = [
    /Http failure response/i,
    /HttpErrorResponse/i,
    /XMLHttpRequest/i,
    /\bat\s+\S+\s+\(/,                 // stack frames: "    at foo (bar.ts:10:5)"
    /\bException\b/,
    /\bExceptionInInitializer\b/,
    /\bNonUniqueResultException\b/,
    /\bDataIntegrityViolation\b/i,
    /SELECT\s|INSERT\s|UPDATE\s|DELETE\s|SQL/i,
    /jdbc:|postgresql:|jdbc\./i,
    /https?:\/\//i,                    // URLs internas
    /Error:\s*\{/,                     // objetos JSON/serializados
    /^\s*[\[{]/,                       // JSON crudo
    /org\.springframework|java\.lang/i,
    /\n\s*"?\w+"?:/gm,                 // claves JSON en línea
  ];

  parse(error: unknown): ApiErrorInfo {
    const status = this.getStatus(error);
    const raw = this.extractApiError(error);
    const code = this.clean(raw?.code);
    const backendMessage = this.clean(raw?.message);
    const details = this.cleanDetails(raw?.details);

    let message: string | undefined;

    if (code && ApiErrorService.BUSINESS_MESSAGES[code]) {
      message = ApiErrorService.BUSINESS_MESSAGES[code];
    } else if (backendMessage && this.isClean(backendMessage)) {
      // Código desconocido con mensaje de negocio utilizable del backend.
      message = backendMessage;
    } else if (status !== null && ApiErrorService.STATUS_MESSAGES[status]) {
      message = ApiErrorService.STATUS_MESSAGES[status];
    }

    if (!message) {
      message = ApiErrorService.STATUS_MESSAGES[status ?? 500] ?? ApiErrorService.FALLBACK;
    }

    const info: ApiErrorInfo = {
      code: code || this.statusToCode(status),
      message,
      status: status ?? undefined,
    };
    if (details && details.length > 0) {
      info.details = details;
    }
    return info;
  }

  /** Convierte cualquier error (incluido HttpErrorResponse) al mensaje amigable. */
  toMessage(error: unknown): string {
    return this.parse(error).message;
  }

  // ── Internos ────────────────────────────────────────────────────

  private extractApiError(error: unknown): { code?: unknown; message?: unknown; details?: unknown } | null {
    if (!error || typeof error !== 'object') {
      return null;
    }
    // Forma A: HttpErrorResponse → error.error = ApiResponse { success, data, error, timestamp }
    const httpError = error as Partial<HttpErrorResponse>;
    const envelope = httpError.error as { error?: { code?: unknown; message?: unknown; details?: unknown } } | string | null;
    if (envelope && typeof envelope === 'object' && 'error' in envelope && envelope.error && typeof envelope.error === 'object') {
      return envelope.error;
    }
    // Forma B: el cuerpo plano ya es el ApiError
    if ('code' in error || 'message' in error) {
      return error as { code?: unknown; message?: unknown; details?: unknown };
    }
    return null;
  }

  private getStatus(error: unknown): number | null {
    if (error && typeof error === 'object' && 'status' in error) {
      const status = (error as { status?: unknown }).status;
      if (typeof status === 'number') {
        return status;
      }
    }
    return null;
  }

  private clean(value: unknown): string | undefined {
    if (typeof value !== 'string') {
      return undefined;
    }
    const text = value.trim();
    return text.length > 0 ? text : undefined;
  }

  private cleanDetails(value: unknown): string[] | undefined {
    if (!Array.isArray(value)) {
      return undefined;
    }
    const cleaned = value
      .filter((d): d is string => typeof d === 'string')
      .map(d => d.trim())
      .filter(d => d.length > 0 && this.isClean(d));
    return cleaned.length > 0 ? cleaned : undefined;
  }

  /** true si el texto es apto para mostrarlo (sin tecnicismos ni fugas). */
  private isClean(text: string): boolean {
    if (text.length > 300) {
      return false;
    }
    return !ApiErrorService.FORBIDDEN_PATTERNS.some(pattern => pattern.test(text));
  }

  private statusToCode(status: number | null): string {
    switch (status) {
      case 0: return 'NETWORK_ERROR';
      case 400: return 'BAD_REQUEST';
      case 401: return 'UNAUTHORIZED';
      case 403: return 'FORBIDDEN';
      case 404: return 'NOT_FOUND';
      case 409: return 'CONFLICT';
      case null: return 'UNKNOWN_ERROR';
      default: return status >= 500 ? 'INTERNAL_SERVER_ERROR' : 'ERROR';
    }
  }
}
