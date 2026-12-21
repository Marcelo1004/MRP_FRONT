import { inject, Injectable, signal, computed } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, catchError, of, map } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../models/api.models';

export interface UserPreferences {
  primaryColor: string;
  theme: 'light' | 'dark' | 'system';
  fontSize: 'small' | 'medium' | 'large';
  fontFamily: string;
  interfaceDensity: 'comfortable' | 'normal' | 'compact';
  accentColor?: string;
  customSettingsJson?: string | null;
  accentPalette?: string;
}

export interface CuratedPalette {
  name: string;
  code: string;
  hex: string;
  accent: string;
  accentHover: string;
  accentSoft: string;
  accentText: string;
  focusRing: string;
}

export const CURATED_PALETTES: CuratedPalette[] = [
  {
    name: 'MRP Azul',
    code: 'mrp-blue',
    hex: '#0284c7',
    accent: '#0ea5e9',
    accentHover: '#0369a1',
    accentSoft: 'rgba(2, 132, 199, 0.14)',
    accentText: '#ffffff',
    focusRing: 'rgba(14, 165, 233, 0.4)'
  },
  {
    name: 'Índigo Real',
    code: 'indigo',
    hex: '#4f46e5',
    accent: '#6366f1',
    accentHover: '#4338ca',
    accentSoft: 'rgba(79, 70, 229, 0.14)',
    accentText: '#ffffff',
    focusRing: 'rgba(99, 102, 241, 0.4)'
  },
  {
    name: 'Esmeralda',
    code: 'emerald',
    hex: '#059669',
    accent: '#10b981',
    accentHover: '#047857',
    accentSoft: 'rgba(5, 150, 105, 0.14)',
    accentText: '#ffffff',
    focusRing: 'rgba(16, 185, 129, 0.4)'
  },
  {
    name: 'Violeta',
    code: 'violet',
    hex: '#7c3aed',
    accent: '#8b5cf6',
    accentHover: '#6d28d9',
    accentSoft: 'rgba(124, 58, 237, 0.14)',
    accentText: '#ffffff',
    focusRing: 'rgba(139, 92, 246, 0.4)'
  },
  {
    name: 'Cian Profundo',
    code: 'cyan',
    hex: '#0891b2',
    accent: '#06b6d4',
    accentHover: '#0e7490',
    accentSoft: 'rgba(8, 145, 178, 0.14)',
    accentText: '#ffffff',
    focusRing: 'rgba(6, 182, 212, 0.4)'
  },
  {
    name: 'Carmesí',
    code: 'crimson',
    hex: '#e11d48',
    accent: '#f43f5e',
    accentHover: '#be123c',
    accentSoft: 'rgba(225, 29, 72, 0.14)',
    accentText: '#ffffff',
    focusRing: 'rgba(244, 63, 94, 0.4)'
  }
];

export const PUBLIC_THEME_KEY = 'mrp-public-theme';

export const DEFAULT_PREFERENCES: UserPreferences = {
  primaryColor: '#0284c7', // Sky-600
  theme: 'light',
  fontSize: 'medium',
  fontFamily: 'Plus Jakarta Sans',
  interfaceDensity: 'normal',
  accentColor: '#0ea5e9',
  customSettingsJson: null,
  accentPalette: 'mrp-blue'
};

export interface BackgroundPresetOption {
  id: string;
  label: string;
  description: string;
  assetUrl: string | null;
  previewBg: string;
  tone: 'light' | 'dark' | 'auto';
}

export type BackgroundMode = 'DEFAULT' | 'PRESET' | 'CUSTOM';

export interface UserBackgroundSettings {
  backgroundMode: BackgroundMode;
  backgroundPresetId: string;
  backgroundCustomUrl: string | null;
  backgroundScrimOpacity: number;
}

export const DEFAULT_BACKGROUND_SETTINGS: UserBackgroundSettings = {
  backgroundMode: 'DEFAULT',
  backgroundPresetId: 'default',
  backgroundCustomUrl: null,
  backgroundScrimOpacity: 0.25,
};

export const BACKGROUND_PRESETS: BackgroundPresetOption[] = [
  {
    id: 'default',
    label: 'Predeterminado limpio',
    description: 'Fondo sólido nítido adaptado al tema claro u oscuro',
    assetUrl: null,
    previewBg: 'linear-gradient(135deg, #f3f6fa 0%, #e2e8f0 100%)',
    tone: 'auto',
  },
  {
    id: 'ios-blue-wave',
    label: 'iOS Blue Wave',
    description: 'Ondas fluidas en azul cobalto y cian luminoso',
    assetUrl: '/assets/backgrounds/ios-blue-wave.svg',
    previewBg: 'linear-gradient(135deg, #071a3e 0%, #1d74d6 100%)',
    tone: 'dark',
  },
  {
    id: 'ios-dusk-horizon',
    label: 'iOS Dusk Horizon',
    description: 'Horizonte crepuscular violeta, magenta y ámbar suave',
    assetUrl: '/assets/backgrounds/ios-dusk-horizon.svg',
    previewBg: 'linear-gradient(135deg, #1a103d 0%, #fb7185 100%)',
    tone: 'dark',
  },
  {
    id: 'ios-aurora-silk',
    label: 'iOS Aurora Silk',
    description: 'Cintas sedosas esmeralda, turquesa e índigo',
    assetUrl: '/assets/backgrounds/ios-aurora-silk.svg',
    previewBg: 'linear-gradient(135deg, #052e2b 0%, #22d3ee 100%)',
    tone: 'dark',
  },
  {
    id: 'ios-midnight-ocean',
    label: 'iOS Midnight Ocean',
    description: 'Profundidad oceánica nocturna de alto contraste',
    assetUrl: '/assets/backgrounds/ios-midnight-ocean.svg',
    previewBg: 'linear-gradient(135deg, #020617 0%, #0c4a6e 100%)',
    tone: 'dark',
  },
  {
    id: 'ios-warm-sunset',
    label: 'iOS Warm Sunset',
    description: 'Tonos cálidos de atardecer en terracota y dorado',
    assetUrl: '/assets/backgrounds/ios-warm-sunset.svg',
    previewBg: 'linear-gradient(135deg, #431407 0%, #ea580c 100%)',
    tone: 'dark',
  },
  {
    id: 'ios-graphite-abstract',
    label: 'iOS Graphite Abstract',
    description: 'Capas de grafito y reflejos especulares sobrios',
    assetUrl: '/assets/backgrounds/ios-graphite-abstract.svg',
    previewBg: 'linear-gradient(135deg, #090d14 0%, #334155 100%)',
    tone: 'dark',
  },
];

const LEGACY_PRESET_MAP: Record<string, string> = {
  'graphite-pro': 'ios-graphite-abstract',
  'corporate-blue': 'ios-blue-wave',
  'subtle-grid': 'ios-midnight-ocean',
  'minimal-studio': 'ios-aurora-silk',
  'abstract-corporate': 'ios-dusk-horizon',
};

// Familias tipográficas SaaS con fallback del sistema 100% offline
export const OFFLINE_FONT_STACKS: Record<string, string> = {
  'Plus Jakarta Sans': '"Plus Jakarta Sans", "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
  'Inter': '"Inter", "Plus Jakarta Sans", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Helvetica Neue", Arial, sans-serif',
  'Roboto': 'Roboto, "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Arial, sans-serif',
  'Poppins': '"Poppins", "Plus Jakarta Sans", "Segoe UI", system-ui, sans-serif',
  'Outfit': '"Outfit", "Plus Jakarta Sans", "Segoe UI", -apple-system, sans-serif'
};

/**
 * Mapper Canónico: Transforma cualquier DTO del backend hacia el modelo UserPreferences estricto del frontend.
 * Tolera tanto 'density' como 'interfaceDensity' y normaliza valores inválidos.
 */
export function fromApiPreferences(dto: any): UserPreferences {
  if (!dto) return { ...DEFAULT_PREFERENCES };

  const rawTheme = (dto.theme || 'light').toString().trim().toLowerCase();
  const validTheme: 'light' | 'dark' | 'system' =
    rawTheme === 'dark' ? 'dark' : (rawTheme === 'system' ? 'system' : 'light');

  const rawDensity = (dto.interfaceDensity || dto.density || 'normal').toString().trim().toLowerCase();
  const validDensity: 'comfortable' | 'normal' | 'compact' =
    rawDensity === 'compact' ? 'compact' : (rawDensity === 'comfortable' ? 'comfortable' : 'normal');

  const rawFontSize = (dto.fontSize || 'medium').toString().trim().toLowerCase();
  const validFontSize: 'small' | 'medium' | 'large' =
    rawFontSize === 'small' ? 'small' : (rawFontSize === 'large' ? 'large' : 'medium');

  const primary = dto.primaryColor && dto.primaryColor.trim() ? dto.primaryColor.trim() : '#0284c7';
  const palette = dto.accentPalette && dto.accentPalette.trim() ? dto.accentPalette.trim().toLowerCase() : 'mrp-blue';

  return {
    primaryColor: primary,
    theme: validTheme,
    fontSize: validFontSize,
    fontFamily: dto.fontFamily || 'Inter',
    interfaceDensity: validDensity,
    accentColor: dto.accentColor || '#0ea5e9',
    customSettingsJson: dto.customSettingsJson ?? null,
    accentPalette: palette
  };
}

/**
 * Mapper Canónico: Transforma el modelo UserPreferences hacia el payload DTO para PUT backend.
 * Incluye tanto 'interfaceDensity' como 'density' para máxima compatibilidad.
 */
export function toApiPreferences(model: Partial<UserPreferences>): any {
  return {
    primaryColor: model.primaryColor,
    theme: model.theme,
    fontSize: model.fontSize,
    fontFamily: model.fontFamily,
    interfaceDensity: model.interfaceDensity,
    density: model.interfaceDensity,
    accentColor: model.accentColor,
    customSettingsJson: model.customSettingsJson,
    accentPalette: model.accentPalette
  };
}

@Injectable({
  providedIn: 'root'
})
export class ThemeService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/users/me/preferences`;

  // Estado del servidor (persisted) para la organización activa
  private readonly serverPreferences = signal<UserPreferences | null>(null);

  // Estado activo que gobierna #private-app-shell
  private readonly activePreferencesSignal = signal<UserPreferences>(this.getInitialPreferences());
  readonly activePreferences = this.activePreferencesSignal.asReadonly();
  readonly preferences = this.activePreferencesSignal.asReadonly(); // compatibilidad

  readonly loadingPreferences = signal<boolean>(false);
  readonly preferencesLoaded = signal<boolean>(false);

  readonly publicTheme = signal<'light' | 'dark'>(this.loadPublicTheme());

  // Contador para evitar race condition en peticiones concurrentes
  private currentRequestId = 0;

  // ── Computed Design Tokens Reactivos que gobiernan el Shell Privado ──────────
  readonly activeTheme = computed<'light' | 'dark'>(() => {
    return this.resolveEffectiveDark(this.activePreferencesSignal().theme) ? 'dark' : 'light';
  });
  readonly effectiveTheme = this.activeTheme;

  readonly appBg = computed<string>(() => {
    return this.effectiveTheme() === 'dark' ? '#0b1120' : '#f3f6fa';
  });

  readonly appSurface = computed<string>(() => {
    return this.effectiveTheme() === 'dark' ? '#162032' : '#ffffff';
  });

  readonly appSurfaceElevated = computed<string>(() => {
    return this.effectiveTheme() === 'dark' ? '#1e293b' : '#ffffff';
  });

  readonly backgroundSettings = computed<UserBackgroundSettings>(() => {
    const raw = this.activePreferencesSignal().customSettingsJson;
    if (!raw) return { ...DEFAULT_BACKGROUND_SETTINGS };
    try {
      const parsed = JSON.parse(raw);
      const mode: BackgroundMode =
        parsed?.backgroundMode === 'CUSTOM'
          ? 'CUSTOM'
          : parsed?.backgroundMode === 'PRESET'
            ? 'PRESET'
            : 'DEFAULT';
      const presetId = typeof parsed?.backgroundPresetId === 'string' && parsed.backgroundPresetId
        ? parsed.backgroundPresetId
        : 'default';
      const customUrl = typeof parsed?.backgroundCustomUrl === 'string' && parsed.backgroundCustomUrl.trim()
        ? parsed.backgroundCustomUrl.trim()
        : null;
      const rawScrim = Number(parsed?.backgroundScrimOpacity);
      const scrim = Number.isFinite(rawScrim) ? Math.min(0.75, Math.max(0, rawScrim)) : 0.25;
      return {
        backgroundMode: mode,
        backgroundPresetId: presetId,
        backgroundCustomUrl: customUrl,
        backgroundScrimOpacity: scrim,
      };
    } catch {
      return { ...DEFAULT_BACKGROUND_SETTINGS };
    }
  });

  readonly activeBackgroundImageUrl = computed<string | null>(() => {
    const bg = this.backgroundSettings();
    if (bg.backgroundMode === 'CUSTOM' && bg.backgroundCustomUrl) {
      if (bg.backgroundCustomUrl.startsWith('http://') || bg.backgroundCustomUrl.startsWith('https://')) {
        return bg.backgroundCustomUrl;
      }
      const apiBase = environment.apiUrl.replace(/\/api\/v1\/?$/, '');
      const cleanPath = bg.backgroundCustomUrl.startsWith('/') ? bg.backgroundCustomUrl : `/${bg.backgroundCustomUrl}`;
      return `${apiBase}${cleanPath}`;
    }
    if (bg.backgroundMode === 'PRESET') {
      const normalizedId = LEGACY_PRESET_MAP[bg.backgroundPresetId] || bg.backgroundPresetId;
      const preset = BACKGROUND_PRESETS.find(p => p.id === normalizedId);
      return preset?.assetUrl || null;
    }
    return null;
  });

  readonly hasCustomBackground = computed<boolean>(() => !!this.activeBackgroundImageUrl());

  readonly appText = computed<string>(() => {
    return this.effectiveTheme() === 'dark' ? '#f8fafc' : '#0f172a';
  });

  readonly appTextMuted = computed<string>(() => {
    return this.effectiveTheme() === 'dark' ? '#94a3b8' : '#64748b';
  });

  readonly appBorder = computed<string>(() => {
    return this.effectiveTheme() === 'dark' ? '#1e293b' : '#e2e8f0';
  });

  readonly activePalette = computed<CuratedPalette>(() => {
    const p = this.activePreferencesSignal();
    return CURATED_PALETTES.find(
      item => item.code === p.accentPalette || item.hex.toLowerCase() === (p.primaryColor || '').toLowerCase()
    ) || CURATED_PALETTES[0];
  });
  readonly palette = this.activePalette;

  readonly primaryRgb = computed<string>(() => {
    return this.hexToRgb(this.activePalette().hex);
  });

  readonly activeFontFamily = computed<string>(() => {
    const fam = this.activePreferencesSignal().fontFamily;
    return OFFLINE_FONT_STACKS[fam] || OFFLINE_FONT_STACKS['Plus Jakarta Sans'];
  });
  readonly fontFamilyCss = this.activeFontFamily;

  readonly activeFontSize = computed<string>(() => {
    const s = this.activePreferencesSignal().fontSize;
    if (s === 'small') return '13px';
    if (s === 'large') return '16px';
    return '14px';
  });
  readonly fontSizeCss = this.activeFontSize;

  readonly activeDensity = computed<string>(() => {
    return this.activePreferencesSignal().interfaceDensity || 'normal';
  });
  readonly density = this.activeDensity;

  readonly activeDensityScale = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '0.82';
    if (d === 'comfortable') return '1.2';
    return '1';
  });
  readonly densityScale = this.activeDensityScale;

  readonly controlHeight = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '32px';
    if (d === 'comfortable') return '48px';
    return '40px';
  });

  readonly controlPaddingX = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '0.65rem';
    if (d === 'comfortable') return '1.25rem';
    return '1rem';
  });

  readonly controlPaddingY = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '0.25rem';
    if (d === 'comfortable') return '0.75rem';
    return '0.5rem';
  });

  readonly tableRowHeight = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '32px';
    if (d === 'comfortable') return '56px';
    return '44px';
  });

  readonly tableCellPaddingY = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '0.3rem';
    if (d === 'comfortable') return '0.95rem';
    return '0.65rem';
  });

  readonly cardPadding = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '0.875rem';
    if (d === 'comfortable') return '1.75rem';
    return '1.25rem';
  });

  readonly contentGap = computed<string>(() => {
    const d = this.activeDensity();
    if (d === 'compact') return '0.75rem';
    if (d === 'comfortable') return '1.75rem';
    return '1.25rem';
  });

  private mediaQueryListener?: (e: MediaQueryListEvent) => void;

  constructor() {
    this.applyPublicTheme(this.publicTheme());
    this.applyToDom(this.activePreferencesSignal());
    this.initSystemThemeListener();
  }

  setPublicTheme(theme: 'light' | 'dark'): void {
    this.publicTheme.set(theme);
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(PUBLIC_THEME_KEY, theme);
    }
    this.applyPublicTheme(theme);
    this.syncPublicThemeToDom();
  }

  syncPublicThemeToDom(): void {
    if (typeof document === 'undefined') return;
    const isDark = this.publicTheme() === 'dark';
    const bg = isDark ? '#0b1120' : '#f3f6fa';
    const text = isDark ? '#f8fafc' : '#0f172a';
    document.documentElement.classList.toggle('dark', isDark);
    document.documentElement.classList.toggle('public-theme-dark', isDark);
    document.documentElement.setAttribute('data-theme', isDark ? 'dark' : 'light');
    document.documentElement.removeAttribute('data-shell-theme');
    document.documentElement.style.backgroundColor = bg;
    document.documentElement.style.color = text;
    document.body.classList.toggle('dark', isDark);
    document.body.classList.toggle('public-theme-dark', isDark);
    document.body.removeAttribute('data-shell-theme');
    document.body.style.backgroundColor = bg;
    document.body.style.color = text;
  }

  togglePublicTheme(): 'light' | 'dark' {
    const next = this.publicTheme() === 'dark' ? 'light' : 'dark';
    this.setPublicTheme(next);
    return next;
  }

  /**
   * Calcula DINÁMICAMENTE la clave de caché LocalStorage para la tupla (userId, organizationId).
   * Nunca almacena la clave en un campo estático mutable.
   */
  getStorageKey(userId?: number, orgId?: number): string {
    if (typeof localStorage === 'undefined') return 'mrp_visual_prefs_guest';
    let uid = userId;
    let oid = orgId;
    if (!uid) {
      try {
        const u = JSON.parse(localStorage.getItem('mrp_user_info') || '{}');
        uid = u.userId || u.id;
      } catch {}
    }
    if (!oid) {
      try {
        const st = JSON.parse(localStorage.getItem('mrp_current_store') || '{}');
        oid = st.organizationId;
      } catch {}
    }
    if (uid && oid) {
      return `mrp_visual_prefs_${uid}_${oid}`;
    }
    if (uid) {
      return `mrp_visual_prefs_u${uid}`;
    }
    return 'mrp_visual_prefs_guest';
  }

  /**
   * Lee la caché LocalStorage exclusiva para (userId, orgId).
   * Si no existe o no coincide, devuelve null (NUNCA devuelve defaults haciéndolos pasar por caché).
   */
  readCachedFromStorage(userId?: number, orgId?: number): UserPreferences | null {
    if (typeof localStorage === 'undefined') return null;
    try {
      const key = this.getStorageKey(userId, orgId);
      const saved = localStorage.getItem(key);
      if (saved) {
        return fromApiPreferences(JSON.parse(saved));
      }
    } catch {
      // ignore
    }
    return null;
  }

  /**
   * Prepara el cambio de tienda invalidando solicitudes previas y cambiando el estado a loading.
   */
  prepareStoreSwitch(userId?: number, orgId?: number, orgCode?: string): void {
    const reqId = ++this.currentRequestId;
    this.loadingPreferences.set(true);
    this.preferencesLoaded.set(false);

    console.log(`[THEME] userId=${userId} organizationId=${orgId} organization=${orgCode || 'UNKNOWN'} action=SWITCH_BEGIN reqId=#${reqId}`);

    // Si la nueva tienda ya tenía caché local propia, aplicarla de inmediato;
    // de lo contrario resetear a defaults para evitar arrastrar el fondo de otra empresa
    const cached = this.readCachedFromStorage(userId, orgId);
    if (cached) {
      console.log(`[THEME] userId=${userId} organizationId=${orgId} action=SWITCH_FAST_CACHE`, cached);
      this.activePreferencesSignal.set(cached);
      this.serverPreferences.set(cached);
      this.applyToDom(cached);
    } else {
      const def = { ...DEFAULT_PREFERENCES };
      this.activePreferencesSignal.set(def);
      this.serverPreferences.set(null);
      this.applyToDom(def);
    }
  }

  /**
   * Carga preferencias desde el backend para la organización activa.
   */
  loadPreferences(userId?: number, orgId?: number, orgCode?: string): Observable<UserPreferences> {
    const reqId = ++this.currentRequestId;
    this.loadingPreferences.set(true);

    let uid = userId;
    let oid = orgId;
    let code = orgCode;

    if (!uid) {
      try {
        const u = JSON.parse(localStorage.getItem('mrp_user_info') || '{}');
        uid = u.userId || u.id;
      } catch {}
    }
    if (!oid) {
      try {
        const st = JSON.parse(localStorage.getItem('mrp_current_store') || '{}');
        oid = st.organizationId;
        if (!code) code = st.organizationCode || st.organizationName;
      } catch {}
    }

    console.log(`[THEME] userId=${uid} organizationId=${oid} organization=${code || 'UNKNOWN'} action=LOAD reqId=#${reqId}`);

    // Hidratación inmediata desde caché local exclusiva de esta tupla
    const cached = this.readCachedFromStorage(uid, oid);
    if (cached) {
      this.activePreferencesSignal.set(cached);
      this.serverPreferences.set(cached);
      this.preferencesLoaded.set(true);
      this.applyToDom(cached);
    }

    return this.http.get<ApiResponse<any>>(this.baseUrl).pipe(
      map(res => {
        if (reqId !== this.currentRequestId) {
          console.log(`[THEME] Request #${reqId} descartada por haber sido superada por #${this.currentRequestId}`);
          return this.activePreferencesSignal();
        }

        const canonical = fromApiPreferences(res.data);
        console.log(`[THEME] userId=${uid} organizationId=${oid} organization=${code || 'UNKNOWN'} action=SERVER_RESPONSE payload:`, canonical);

        this.serverPreferences.set(canonical);
        this.activePreferencesSignal.set(canonical);

        if (uid && oid) {
          this.cachePreferences(canonical, uid, oid);
        }

        this.preferencesLoaded.set(true);
        this.loadingPreferences.set(false);
        this.applyToDom(canonical);
        return canonical;
      }),
      catchError(err => {
        console.warn(`[THEME] Error en GET de preferencias (req #${reqId}):`, err);
        if (reqId === this.currentRequestId) {
          this.loadingPreferences.set(false);
          if (!this.serverPreferences()) {
            const def = { ...DEFAULT_PREFERENCES };
            this.activePreferencesSignal.set(def);
            this.serverPreferences.set(def);
          }
        }
        return of(this.activePreferencesSignal());
      })
    );
  }

  /**
   * Guarda preferencias en el backend exclusivamente para la organización activa.
   */
  savePreferences(draft: Partial<UserPreferences>, userId?: number, orgId?: number, orgCode?: string): Observable<UserPreferences> {
    let uid = userId;
    let oid = orgId;
    let code = orgCode;

    if (!uid) {
      try {
        const u = JSON.parse(localStorage.getItem('mrp_user_info') || '{}');
        uid = u.userId || u.id;
      } catch {}
    }
    if (!oid) {
      try {
        const st = JSON.parse(localStorage.getItem('mrp_current_store') || '{}');
        oid = st.organizationId;
        if (!code) code = st.organizationCode || st.organizationName;
      } catch {}
    }

    const payload = toApiPreferences({
      ...this.activePreferencesSignal(),
      ...draft
    });

    console.log(`[THEME] userId=${uid} organizationId=${oid} organization=${code || 'UNKNOWN'} action=SAVE payload:`, payload);

    // Actualizar de inmediato el signal activo para feedback visual instantáneo
    const optimistic = fromApiPreferences(payload);
    this.activePreferencesSignal.set(optimistic);
    this.applyToDom(optimistic);

    return this.http.put<ApiResponse<any>>(this.baseUrl, payload).pipe(
      map(res => {
        const canonical = fromApiPreferences(res.data || payload);
        console.log(`[THEME] userId=${uid} organizationId=${oid} organization=${code || 'UNKNOWN'} action=SAVE_SUCCESS confirmed:`, canonical);

        this.serverPreferences.set(canonical);
        this.activePreferencesSignal.set(canonical);

        if (uid && oid) {
          this.cachePreferences(canonical, uid, oid);
        }

        this.applyToDom(canonical);
        return canonical;
      }),
      catchError(err => {
        console.error(`[THEME] Error al guardar preferencias en servidor:`, err);
        throw err;
      })
    );
  }

  setPreferences(newPrefs: UserPreferences, userId?: number, orgId?: number): void {
    const canonical = fromApiPreferences(newPrefs);
    this.activePreferencesSignal.set(canonical);
    this.serverPreferences.set(canonical);
    this.cachePreferences(canonical, userId, orgId);
    this.preferencesLoaded.set(true);
    this.loadingPreferences.set(false);
    this.applyToDom(canonical);
  }

  clearPrivateTokens(): void {
    if (typeof document === 'undefined') return;
    const shell = document.getElementById('private-app-shell') || (document.querySelector('.private-app-shell') as HTMLElement);
    if (shell) {
      shell.style.removeProperty('--app-primary');
      shell.style.removeProperty('--app-primary-hover');
      shell.style.removeProperty('--app-primary-soft');
      shell.style.removeProperty('--app-primary-rgb');
      shell.style.removeProperty('--accent');
      shell.style.removeProperty('--accent-hover');
      shell.style.removeProperty('--accent-soft');
      shell.style.removeProperty('--accent-text');
      shell.style.removeProperty('--accent-contrast');
      shell.style.removeProperty('--focus-ring');
      shell.style.removeProperty('--accent-color');
      shell.style.removeProperty('--app-font-family');
      shell.style.removeProperty('--app-font-size-base');
      shell.style.removeProperty('--app-density-scale');
      shell.style.removeProperty('--control-height');
      shell.style.removeProperty('--control-padding-x');
      shell.style.removeProperty('--control-padding-y');
      shell.style.removeProperty('--table-row-height');
      shell.style.removeProperty('--table-cell-padding-y');
      shell.style.removeProperty('--card-padding');
      shell.style.removeProperty('--content-gap');
      shell.style.removeProperty('--app-bg');
      shell.style.removeProperty('--app-surface');
      shell.style.removeProperty('--app-surface-elevated');
      shell.style.removeProperty('--app-text');
      shell.style.removeProperty('--app-text-muted');
      shell.style.removeProperty('--app-border');
      shell.style.removeProperty('background-color');
      shell.style.removeProperty('color');
      shell.removeAttribute('data-density');
      shell.removeAttribute('data-font-size');
      shell.removeAttribute('data-shell-theme');
      shell.removeAttribute('data-theme');
      shell.classList.remove('dark');
    }

    document.documentElement.classList.remove('dark');
    document.documentElement.removeAttribute('data-shell-theme');
    document.documentElement.removeAttribute('data-theme');
    document.documentElement.style.removeProperty('background-color');
    document.documentElement.style.removeProperty('color');
    document.body.classList.remove('dark');
    document.body.style.removeProperty('background-color');
    document.body.style.removeProperty('color');
  }

  applyToDom(prefs: UserPreferences): void {
    if (typeof document === 'undefined') return;

    const effectiveDark = this.resolveEffectiveDark(prefs.theme);
    const bg = effectiveDark ? '#0b1120' : '#f3f6fa';
    const text = effectiveDark ? '#f8fafc' : '#0f172a';

    // Aplicar a html y body para consistencia global
    document.documentElement.style.backgroundColor = bg;
    document.documentElement.style.color = text;
    document.body.style.backgroundColor = bg;
    document.body.style.color = text;

    document.documentElement.classList.toggle('dark', effectiveDark);
    document.body.classList.toggle('dark', effectiveDark);
    document.documentElement.setAttribute('data-theme', effectiveDark ? 'dark' : 'light');
    document.documentElement.setAttribute('data-shell-theme', effectiveDark ? 'dark' : 'light');

    const shell = document.getElementById('private-app-shell') || (document.querySelector('.private-app-shell') as HTMLElement);
    if (!shell) {
      return;
    }
    this.applyToElement(shell, prefs);
  }

  applyToElement(targetElement: HTMLElement, prefs: UserPreferences): void {
    if (!targetElement) return;

    const pal = CURATED_PALETTES.find(
      p => p.code === prefs.accentPalette || p.hex.toLowerCase() === (prefs.primaryColor || '').toLowerCase()
    ) || CURATED_PALETTES[0];

    // Tokens de Color Primario y Énfasis / Marca Scoped
    targetElement.style.setProperty('--app-primary', pal.hex);
    targetElement.style.setProperty('--app-primary-hover', pal.accentHover);
    targetElement.style.setProperty('--app-primary-soft', pal.accentSoft);
    targetElement.style.setProperty('--app-primary-rgb', this.hexToRgb(pal.hex));
    targetElement.style.setProperty('--accent', pal.accent);
    targetElement.style.setProperty('--accent-hover', pal.accentHover);
    targetElement.style.setProperty('--accent-soft', pal.accentSoft);
    targetElement.style.setProperty('--accent-text', pal.accentText);
    targetElement.style.setProperty('--accent-contrast', pal.accentText);
    targetElement.style.setProperty('--focus-ring', pal.focusRing);
    targetElement.style.setProperty('--accent-color', pal.accent);

    // Familia Tipográfica
    const fontStack = OFFLINE_FONT_STACKS[prefs.fontFamily] || OFFLINE_FONT_STACKS['Plus Jakarta Sans'];
    targetElement.style.setProperty('--app-font-family', fontStack);

    // Tamaño de Fuente Base
    const fontSize = prefs.fontSize || 'medium';
    targetElement.setAttribute('data-font-size', fontSize);
    let baseFontSize = '14px';
    if (fontSize === 'small') baseFontSize = '13px';
    if (fontSize === 'large') baseFontSize = '16px';
    targetElement.style.setProperty('--app-font-size-base', baseFontSize);

    // Densidad de Interfaz
    const density = prefs.interfaceDensity || 'normal';
    targetElement.setAttribute('data-density', density);
    const densityScale = density === 'compact' ? '0.82' : (density === 'comfortable' ? '1.2' : '1');
    targetElement.style.setProperty('--app-density-scale', densityScale);

    if (density === 'compact') {
      targetElement.style.setProperty('--control-height', '32px');
      targetElement.style.setProperty('--control-padding-x', '0.65rem');
      targetElement.style.setProperty('--control-padding-y', '0.25rem');
      targetElement.style.setProperty('--table-row-height', '32px');
      targetElement.style.setProperty('--table-cell-padding-y', '0.3rem');
      targetElement.style.setProperty('--card-padding', '0.875rem');
      targetElement.style.setProperty('--content-gap', '0.75rem');
    } else if (density === 'comfortable') {
      targetElement.style.setProperty('--control-height', '48px');
      targetElement.style.setProperty('--control-padding-x', '1.25rem');
      targetElement.style.setProperty('--control-padding-y', '0.75rem');
      targetElement.style.setProperty('--table-row-height', '56px');
      targetElement.style.setProperty('--table-cell-padding-y', '0.95rem');
      targetElement.style.setProperty('--card-padding', '1.75rem');
      targetElement.style.setProperty('--content-gap', '1.75rem');
    } else {
      targetElement.style.setProperty('--control-height', '40px');
      targetElement.style.setProperty('--control-padding-x', '1rem');
      targetElement.style.setProperty('--control-padding-y', '0.5rem');
      targetElement.style.setProperty('--table-row-height', '44px');
      targetElement.style.setProperty('--table-cell-padding-y', '0.65rem');
      targetElement.style.setProperty('--card-padding', '1.25rem');
      targetElement.style.setProperty('--content-gap', '1.25rem');
    }

    // Modo Oscuro Refinado "Oscuro MRP" Scoped exclusivamente al elemento
    const effectiveDark = this.resolveEffectiveDark(prefs.theme);
    const bg = effectiveDark ? '#0b1120' : '#f3f6fa';
    const surface = effectiveDark ? '#162032' : '#ffffff';
    const surfaceElevated = effectiveDark ? '#1e293b' : '#ffffff';
    const text = effectiveDark ? '#f8fafc' : '#0f172a';
    const textMuted = effectiveDark ? '#94a3b8' : '#64748b';
    const border = effectiveDark ? 'rgba(255, 255, 255, 0.10)' : '#e2e8f0';

    targetElement.style.setProperty('--app-bg', bg);
    targetElement.style.setProperty('--app-surface', surface);
    targetElement.style.setProperty('--app-surface-elevated', surfaceElevated);
    targetElement.style.setProperty('--app-text', text);
    targetElement.style.setProperty('--app-text-muted', textMuted);
    targetElement.style.setProperty('--app-border', border);
    targetElement.style.backgroundColor = this.hasCustomBackground() ? 'transparent' : bg;
    targetElement.style.color = text;

    if (effectiveDark) {
      targetElement.classList.add('dark');
      targetElement.setAttribute('data-shell-theme', 'dark');
      targetElement.setAttribute('data-theme', 'dark');
    } else {
      targetElement.classList.remove('dark');
      targetElement.setAttribute('data-shell-theme', 'light');
      targetElement.setAttribute('data-theme', 'light');
    }
  }

  private applyPublicTheme(theme: 'light' | 'dark'): void {
    if (typeof document === 'undefined') return;
    if (theme === 'dark') {
      document.documentElement.classList.add('public-theme-dark');
      document.body.classList.add('public-theme-dark');
    } else {
      document.documentElement.classList.remove('public-theme-dark');
      document.body.classList.remove('public-theme-dark');
    }
  }

  private loadPublicTheme(): 'light' | 'dark' {
    if (typeof localStorage === 'undefined') return 'light';
    const saved = localStorage.getItem(PUBLIC_THEME_KEY);
    return saved === 'dark' ? 'dark' : 'light';
  }

  private resolveEffectiveDark(theme?: 'light' | 'dark' | 'system'): boolean {
    if (theme === 'dark') return true;
    if (theme === 'light') return false;
    if (theme === 'system') {
      if (typeof window !== 'undefined' && window.matchMedia) {
        return window.matchMedia('(prefers-color-scheme: dark)').matches;
      }
    }
    return false;
  }

  private initSystemThemeListener(): void {
    if (typeof window === 'undefined' || !window.matchMedia) return;
    const media = window.matchMedia('(prefers-color-scheme: dark)');
    this.mediaQueryListener = () => {
      if (this.activePreferencesSignal().theme === 'system') {
        this.applyToDom(this.activePreferencesSignal());
      }
    };
    if (media.addEventListener) {
      media.addEventListener('change', this.mediaQueryListener);
    } else if ((media as any).addListener) {
      (media as any).addListener(this.mediaQueryListener);
    }
  }

  private hexToRgb(hex: string): string {
    const cleanHex = hex.replace('#', '');
    if (cleanHex.length === 3) {
      const r = parseInt(cleanHex.charAt(0) + cleanHex.charAt(0), 16);
      const g = parseInt(cleanHex.charAt(1) + cleanHex.charAt(1), 16);
      const b = parseInt(cleanHex.charAt(2) + cleanHex.charAt(2), 16);
      return `${r}, ${g}, ${b}`;
    }
    if (cleanHex.length >= 6) {
      const r = parseInt(cleanHex.substring(0, 2), 16);
      const g = parseInt(cleanHex.substring(2, 4), 16);
      const b = parseInt(cleanHex.substring(4, 6), 16);
      return `${r}, ${g}, ${b}`;
    }
    return '2, 132, 199';
  }

  private getInitialPreferences(): UserPreferences {
    const cached = this.readCachedFromStorage();
    return cached ?? { ...DEFAULT_PREFERENCES };
  }

  uploadCustomBackground(file: File): Observable<string> {
    const formData = new FormData();
    formData.append('file', file);
    const uploadUrl = `${environment.apiUrl}/users/me/background`;
    return this.http.post<ApiResponse<{ backgroundUrl: string }>>(uploadUrl, formData).pipe(
      map(res => {
        const bgUrl = res?.data?.backgroundUrl;
        if (!bgUrl) {
          throw new Error('El servidor no devolvió la URL del fondo guardado.');
        }
        return bgUrl;
      })
    );
  }

  updateBackgroundSettings(
    partial: Partial<UserBackgroundSettings>,
    userId?: number,
    orgId?: number,
    orgCode?: string
  ): Observable<UserPreferences> {
    let baseCustom: Record<string, unknown> = {};
    const raw = this.activePreferencesSignal().customSettingsJson;
    if (raw) {
      try {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === 'object') {
          baseCustom = parsed;
        }
      } catch {
        baseCustom = {};
      }
    }

    const currentBg = this.backgroundSettings();
    const mergedBg: UserBackgroundSettings = {
      ...currentBg,
      ...partial,
    };

    const nextCustom = {
      ...baseCustom,
      backgroundMode: mergedBg.backgroundMode,
      backgroundPresetId: mergedBg.backgroundPresetId,
      backgroundCustomUrl: mergedBg.backgroundCustomUrl,
      backgroundScrimOpacity: mergedBg.backgroundScrimOpacity,
    };

    return this.savePreferences(
      { customSettingsJson: JSON.stringify(nextCustom) },
      userId,
      orgId,
      orgCode
    );
  }

  resetBackground(userId?: number, orgId?: number, orgCode?: string): Observable<UserPreferences> {
    return this.updateBackgroundSettings(
      {
        backgroundMode: 'DEFAULT',
        backgroundPresetId: 'default',
        backgroundCustomUrl: null,
        backgroundScrimOpacity: 0.25,
      },
      userId,
      orgId,
      orgCode
    );
  }

  private cachePreferences(prefs: UserPreferences, userId?: number, orgId?: number): void {
    if (typeof localStorage === 'undefined') return;
    try {
      const key = this.getStorageKey(userId, orgId);
      localStorage.setItem(key, JSON.stringify(prefs));
    } catch {
      // ignore
    }
  }
}
