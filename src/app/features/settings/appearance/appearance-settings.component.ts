import { Component, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { finalize } from 'rxjs';
import { AuthService } from '../../../auth/auth.service';
import {
  BACKGROUND_PRESETS,
  BackgroundPresetOption,
  CURATED_PALETTES,
  CuratedPalette,
  ThemeService,
} from '../../../core/services/theme.service';
import { ToastService } from '../../../shared/toast/toast.service';

@Component({
  selector: 'app-appearance-settings',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="max-w-5xl mx-auto space-y-6 pb-8">
      <!-- Encabezado -->
      <div class="glass-card rounded-3xl p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Apariencia y Personalización</h1>
          <p class="text-xs sm:text-sm text-slate-600 dark:text-slate-400 mt-1">
            Configura tema, acento, tipografía y fondo de pantalla independiente para cada empresa.
          </p>
        </div>
        <div class="px-3.5 py-2 rounded-2xl bg-sky-50 dark:bg-sky-950/60 border border-sky-200 dark:border-sky-800 text-xs shrink-0">
          <span class="text-slate-500 dark:text-slate-400 block text-[10px]">Tienda activa</span>
          <strong class="text-sky-900 dark:text-sky-200">{{ auth.currentStore()?.organizationName || 'Mi Empresa' }}</strong>
        </div>
      </div>

      @if (errorMsg()) {
        <div role="alert" class="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-center justify-between gap-3">
          <span>{{ errorMsg() }}</span>
          <button type="button" (click)="errorMsg.set(null)" class="font-bold underline">Cerrar</button>
        </div>
      }

      <!-- 1. Tema y Acento -->
      <div class="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200/70 dark:border-slate-700/70">
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-white">Modo de color</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Alterna entre claro, oscuro o sincronizado con tu sistema operativo.</p>
          </div>
          <div class="glass-segmented self-start sm:self-auto">
            <button type="button" (click)="setTheme('light')" [class.glass-segment-active]="themeService.activePreferences().theme === 'light'" class="glass-segment px-4 py-2 text-xs font-semibold">
              Claro
            </button>
            <button type="button" (click)="setTheme('dark')" [class.glass-segment-active]="themeService.activePreferences().theme === 'dark'" class="glass-segment px-4 py-2 text-xs font-semibold">
              Oscuro
            </button>
            <button type="button" (click)="setTheme('system')" [class.glass-segment-active]="themeService.activePreferences().theme === 'system'" class="glass-segment px-4 py-2 text-xs font-semibold">
              Sistema
            </button>
          </div>
        </div>

        <div class="space-y-3">
          <h3 class="text-sm font-bold text-slate-900 dark:text-white">Color de acento</h3>
          <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
            @for (pal of palettes; track pal.code) {
              <button
                type="button"
                (click)="setPalette(pal)"
                class="p-3 rounded-2xl border text-left transition-all glass-subcard"
                [class.ring-2]="themeService.activePreferences().accentPalette === pal.code"
                [class.ring-sky-500]="themeService.activePreferences().accentPalette === pal.code"
                [style.border-color]="themeService.activePreferences().accentPalette === pal.code ? pal.hex : ''">
                <span class="w-6 h-6 rounded-full block mb-2 shadow-sm border border-black/10" [style.background-color]="pal.hex"></span>
                <span class="text-xs font-bold text-slate-900 dark:text-white block truncate">{{ pal.name }}</span>
              </button>
            }
          </div>
        </div>

        <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
          <div class="space-y-2">
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">Tamaño de fuente</h3>
            <div class="glass-segmented w-fit">
              <button type="button" (click)="setFontSize('small')" [class.glass-segment-active]="themeService.activePreferences().fontSize === 'small'" class="glass-segment px-3.5 py-2 text-xs font-semibold">Pequeña</button>
              <button type="button" (click)="setFontSize('medium')" [class.glass-segment-active]="themeService.activePreferences().fontSize === 'medium'" class="glass-segment px-3.5 py-2 text-xs font-semibold">Normal</button>
              <button type="button" (click)="setFontSize('large')" [class.glass-segment-active]="themeService.activePreferences().fontSize === 'large'" class="glass-segment px-3.5 py-2 text-xs font-semibold">Grande</button>
            </div>
          </div>

          <div class="space-y-2">
            <h3 class="text-sm font-bold text-slate-900 dark:text-white">Densidad de interfaz</h3>
            <div class="glass-segmented w-fit">
              <button type="button" (click)="setDensity('compact')" [class.glass-segment-active]="themeService.activePreferences().interfaceDensity === 'compact'" class="glass-segment px-3.5 py-2 text-xs font-semibold">Compacta</button>
              <button type="button" (click)="setDensity('normal')" [class.glass-segment-active]="themeService.activePreferences().interfaceDensity === 'normal'" class="glass-segment px-3.5 py-2 text-xs font-semibold">Estándar</button>
              <button type="button" (click)="setDensity('comfortable')" [class.glass-segment-active]="themeService.activePreferences().interfaceDensity === 'comfortable'" class="glass-segment px-3.5 py-2 text-xs font-semibold">Amplia</button>
            </div>
          </div>
        </div>
      </div>

      <!-- 2. Wallpapers estilo iOS por tienda -->
      <div class="glass-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-slate-200/70 dark:border-slate-700/70">
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-white">Fondo de pantalla para {{ auth.currentStore()?.organizationName || 'esta tienda' }}</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              El fondo se guarda exclusivamente para esta empresa. Al cambiar de tienda se cargará su propio wallpaper.
            </p>
          </div>
          <button
            type="button"
            (click)="resetToDefault()"
            [disabled]="saving() || uploading()"
            class="lg-btn-secondary px-4 py-2 text-xs self-start sm:self-auto">
            Restablecer fondo por defecto
          </button>
        </div>

        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          @for (preset of presets; track preset.id) {
            <button
              type="button"
              (click)="selectPreset(preset)"
              [disabled]="saving()"
              class="text-left rounded-2xl overflow-hidden border transition-all group focus:outline-none hover:-translate-y-0.5 shadow-sm hover:shadow-md"
              [class.border-sky-500]="isPresetSelected(preset.id)"
              [class.ring-2]="isPresetSelected(preset.id)"
              [class.ring-sky-500/40]="isPresetSelected(preset.id)"
              [class.border-slate-200]="!isPresetSelected(preset.id)"
              [class.dark:border-slate-700]="!isPresetSelected(preset.id)">
              <div class="h-32 w-full relative overflow-hidden" [style.background]="preset.previewBg">
                @if (preset.assetUrl) {
                  <img
                    [src]="preset.assetUrl"
                    [alt]="preset.label"
                    loading="lazy"
                    class="absolute inset-0 w-full h-full object-cover group-hover:scale-105 transition-transform duration-300" />
                }
                @if (isPresetSelected(preset.id)) {
                  <span class="relative z-10 float-right m-2.5 px-2.5 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold shadow">
                    Activo
                  </span>
                }
              </div>
              <div class="p-3.5 bg-white/90 dark:bg-slate-900/95">
                <div class="text-xs font-bold text-slate-900 dark:text-white">{{ preset.label }}</div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5 line-clamp-1">{{ preset.description }}</div>
              </div>
            </button>
          }
        </div>

        <!-- Imagen personalizada -->
        <div class="glass-subcard rounded-2xl p-5 space-y-4">
          <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 class="text-sm font-bold text-slate-900 dark:text-white">Subir wallpaper personalizado</h3>
              <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                JPG, PNG o WEBP · Máx. 25 MB · Entre 1280×720 px y 7680×4320 px (recomendado 1920×1080 px).
              </p>
            </div>
            <label class="lg-btn-primary px-4 py-2.5 text-xs font-bold cursor-pointer shrink-0 inline-flex items-center justify-center">
              <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onFileSelected($event)" [disabled]="uploading()" class="sr-only" />
              {{ uploading() ? 'Subiendo...' : 'Elegir imagen...' }}
            </label>
          </div>

          @if (customPreviewUrl()) {
            <div class="flex flex-col sm:flex-row items-start sm:items-center gap-4 p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
              <img [src]="customPreviewUrl()" alt="Vista previa" class="w-32 h-20 object-cover rounded-lg border border-slate-300 dark:border-slate-700 shrink-0" />
              <div class="text-xs space-y-1">
                <div class="font-bold text-slate-900 dark:text-white">{{ uploading() ? 'Subiendo y aplicando imagen...' : 'Imagen lista' }}</div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400">Vista previa en vivo de tu imagen seleccionada.</div>
              </div>
            </div>
          } @else if (themeService.backgroundSettings().backgroundMode === 'CUSTOM' && themeService.activeBackgroundImageUrl(); as customUrl) {
            <div class="flex items-center gap-3 p-3 rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800">
              <img [src]="customUrl" alt="Fondo personalizado activo" class="w-28 h-16 object-cover rounded-lg border border-slate-300 dark:border-slate-700 shrink-0" />
              <div class="text-xs min-w-0 flex-1">
                <div class="font-bold text-slate-900 dark:text-white">Wallpaper personalizado activo en esta tienda</div>
                <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">{{ themeService.backgroundSettings().backgroundCustomUrl }}</div>
              </div>
            </div>
          }

          @if (themeService.hasCustomBackground()) {
            <div class="pt-3 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <span class="text-xs font-bold text-slate-800 dark:text-slate-200">Velo de contraste</span>
                <p class="text-[11px] text-slate-500 dark:text-slate-400">Ajusta la opacidad del velo para mejorar la lectura sobre el wallpaper.</p>
              </div>
              <div class="flex items-center gap-3 min-w-[200px]">
                <input
                  type="range"
                  min="0"
                  max="75"
                  step="5"
                  [value]="Math.round(themeService.backgroundSettings().backgroundScrimOpacity * 100)"
                  (change)="onScrimChange($event)"
                  class="w-full accent-sky-600 cursor-pointer" />
                <span class="text-xs font-mono font-bold text-slate-800 dark:text-slate-200 tabular-nums w-10 text-right">
                  {{ Math.round(themeService.backgroundSettings().backgroundScrimOpacity * 100) }}%
                </span>
              </div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class AppearanceSettingsComponent {
  protected readonly Math = Math;
  protected readonly auth = inject(AuthService);
  protected readonly themeService = inject(ThemeService);
  private readonly toast = inject(ToastService);

  readonly presets = BACKGROUND_PRESETS;
  readonly palettes = CURATED_PALETTES;

  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly errorMsg = signal<string | null>(null);
  readonly customPreviewUrl = signal<string | null>(null);

  isPresetSelected(id: string): boolean {
    const bg = this.themeService.backgroundSettings();
    if (bg.backgroundMode === 'DEFAULT') return id === 'default';
    if (bg.backgroundMode === 'PRESET') return bg.backgroundPresetId === id;
    return false;
  }

  private ctx() {
    const uid = this.auth.currentUser()?.userId;
    const store = this.auth.currentStore();
    return {
      uid,
      orgId: store?.organizationId,
      orgCode: store?.organizationCode || store?.organizationName,
    };
  }

  setTheme(theme: 'light' | 'dark' | 'system'): void {
    const { uid, orgId, orgCode } = this.ctx();
    this.themeService.savePreferences({ theme }, uid, orgId, orgCode).subscribe({
      error: () => this.toast.error('No se pudo guardar el tema.'),
    });
  }

  setPalette(pal: CuratedPalette): void {
    const { uid, orgId, orgCode } = this.ctx();
    this.themeService
      .savePreferences({ accentPalette: pal.code, primaryColor: pal.hex, accentColor: pal.accent }, uid, orgId, orgCode)
      .subscribe({ error: () => this.toast.error('No se pudo guardar la paleta.') });
  }

  setFontSize(fontSize: 'small' | 'medium' | 'large'): void {
    const { uid, orgId, orgCode } = this.ctx();
    this.themeService.savePreferences({ fontSize }, uid, orgId, orgCode).subscribe({
      error: () => this.toast.error('No se pudo guardar el tamaño de fuente.'),
    });
  }

  setDensity(interfaceDensity: 'comfortable' | 'normal' | 'compact'): void {
    const { uid, orgId, orgCode } = this.ctx();
    this.themeService.savePreferences({ interfaceDensity }, uid, orgId, orgCode).subscribe({
      error: () => this.toast.error('No se pudo guardar la densidad.'),
    });
  }

  selectPreset(preset: BackgroundPresetOption): void {
    this.errorMsg.set(null);
    this.saving.set(true);
    const { uid, orgId, orgCode } = this.ctx();
    const mode = preset.id === 'default' ? 'DEFAULT' : 'PRESET';
    this.themeService
      .updateBackgroundSettings({ backgroundMode: mode, backgroundPresetId: preset.id }, uid, orgId, orgCode)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.toast.success(`Fondo "${preset.label}" aplicado a ${orgCode || 'la tienda'}.`),
        error: () => this.errorMsg.set('No se pudo guardar el fondo seleccionado.'),
      });
  }

  onScrimChange(event: Event): void {
    const pct = Number((event.target as HTMLInputElement).value);
    const opacity = Math.min(0.75, Math.max(0, pct / 100));
    const { uid, orgId, orgCode } = this.ctx();
    this.themeService.updateBackgroundSettings({ backgroundScrimOpacity: opacity }, uid, orgId, orgCode).subscribe({
      error: () => {},
    });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.errorMsg.set(null);
    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      this.errorMsg.set('Formato no válido. Usa JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.errorMsg.set('La imagen supera el máximo permitido de 25 MB.');
      return;
    }

    const preview = URL.createObjectURL(file);
    this.customPreviewUrl.set(preview);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      if (w < 1280 || h < 720 || w > 7680 || h > 4320) {
        this.customPreviewUrl.set(null);
        URL.revokeObjectURL(preview);
        this.errorMsg.set(
          `Resolución no admitida (${w}×${h} px). Usa una imagen entre 1280×720 px y 7680×4320 px.`
        );
        return;
      }
      this.uploadValidatedFile(file, preview);
    };
    img.onerror = () => {
      this.customPreviewUrl.set(null);
      URL.revokeObjectURL(preview);
      this.errorMsg.set('No se pudo leer la imagen seleccionada.');
    };
    img.src = preview;
  }

  private uploadValidatedFile(file: File, previewUrl: string): void {
    this.uploading.set(true);
    const { uid, orgId, orgCode } = this.ctx();
    this.themeService
      .uploadCustomBackground(file)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: backgroundUrl => {
          this.themeService
            .updateBackgroundSettings({ backgroundMode: 'CUSTOM', backgroundCustomUrl: backgroundUrl }, uid, orgId, orgCode)
            .subscribe({
              next: () => {
                this.customPreviewUrl.set(null);
                URL.revokeObjectURL(previewUrl);
                this.toast.success('Wallpaper personalizado guardado para esta tienda.');
              },
              error: () => this.errorMsg.set('La imagen se subió pero no se pudo guardar en preferencias.'),
            });
        },
        error: err => {
          this.customPreviewUrl.set(null);
          URL.revokeObjectURL(previewUrl);
          this.errorMsg.set(err?.error?.error?.message || err?.message || 'Error al subir la imagen.');
        },
      });
  }

  resetToDefault(): void {
    this.errorMsg.set(null);
    this.saving.set(true);
    const { uid, orgId, orgCode } = this.ctx();
    this.themeService
      .resetBackground(uid, orgId, orgCode)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.toast.success('Fondo restablecido al predeterminado limpio.'),
        error: () => this.errorMsg.set('No se pudo restablecer el fondo.'),
      });
  }
}
