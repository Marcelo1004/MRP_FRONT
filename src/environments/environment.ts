// Re-exporta el archivo generado a partir de .env (scripts/generate-env.mjs).
// Los servicios importan { environment } desde aqui: no cambiar esa ruta.
export { environment } from './environment.generated';
