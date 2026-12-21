import { environment } from '../../../environments/environment';

/**
 * Transforma una ruta de medio o archivo del backend en una URL absoluta y accesible por el navegador,
 * evitando que el frontend en puerto 4200 intente servirla localmente.
 *
 * Ejemplos:
 * - "/api/v1/files/business/uuid.jpg" -> "http://localhost:8080/api/v1/files/business/uuid.jpg" (o ruta relativa en producción)
 * - "/assets/business-presets/..."   -> "/assets/business-presets/..."
 * - "data:image/..."                 -> "data:image/..."
 * - "blob:http://..."                -> "blob:http://..."
 * - "https://ejemplo.com/foto.png"   -> "https://ejemplo.com/foto.png"
 */
export function resolveMediaUrl(path: string | null | undefined): string {
  if (!path) return '';
  const trimmed = path.trim();
  if (!trimmed) return '';

  // 1. Data URLs o Object URLs locales
  if (trimmed.startsWith('data:') || trimmed.startsWith('blob:')) {
    return trimmed;
  }

  // 2. URLs absolutas externas
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return trimmed;
  }

  // 3. Recursos estáticos locales empaquetados con el frontend de Angular
  if (trimmed.startsWith('/assets/') || trimmed.startsWith('assets/')) {
    return trimmed.startsWith('/') ? trimmed : `/${trimmed}`;
  }

  // 4. Rutas relativas del backend (/api/v1/files/..., /uploads/..., etc.)
  const cleanPath = trimmed.startsWith('/') ? trimmed : `/${trimmed}`;

  // Extraer el host base de environment.apiUrl (remueve sufijo /api/v1 si existe)
  const baseHost = environment.apiUrl.replace(/\/api\/v1\/?$/, '');

  if (baseHost) {
    return `${baseHost}${cleanPath}`;
  }

  return cleanPath;
}

