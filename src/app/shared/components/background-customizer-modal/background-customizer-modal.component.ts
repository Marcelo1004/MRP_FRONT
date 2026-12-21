import { Component, EventEmitter, Output, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../../auth/auth.service';
import {
  BACKGROUND_PRESETS,
  BackgroundPresetOption,
  ThemeService,
} from '../../../core/services/theme.service';
import { ToastService } from '../../toast/toast.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-background-customizer-modal',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div
      class="fixed inset-0 z-[80] lg-backdrop flex items-center justify-center p-4 modal-enter"
      (click)="closeModal.emit()">
      <div
        class="glass-modal w-full max-w-2xl max-h-[90vh] rounded-2xl overflow-hidden flex flex-col"
        (click)="$event.stopPropagation()">
        <!-- Header -->
        <div class="px-6 py-4 border-b border-slate-200/70 dark:border-slate-700/70 flex items-center justify-between gap-4">
          <div class="flex items-center gap-3">
            <div class="w-9 h-9 rounded-xl bg-sky-100 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 flex items-center justify-center shrink-0">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="1.8">
                <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
              </svg>
            </div>
            <div>
              <h2 class="text-base font-bold text-slate-900 dark:text-white">Personalizar Fondo y Tema</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Configura el tema visual y fondo de pantalla de tu sesión (estilo escritorio)
              </p>
            </div>
          </div>
          <button
            type="button"
            (click)="closeModal.emit()"
            class="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-200/50 dark:hover:bg-slate-700/60 transition-colors"
            aria-label="Cerrar personalización">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <!-- Body -->
        <div class="flex-1 overflow-y-auto p-6 space-y-6">
          @if (errorMsg()) {
            <div role="alert" class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-xs text-rose-800 dark:text-rose-200 flex items-start justify-between gap-2">
              <span>{{ errorMsg() }}</span>
              <button type="button" (click)="errorMsg.set(null)" class="font-bold underline shrink-0">Cerrar</button>
            </div>
          }

          <!-- Tema Claro / Oscuro -->
          <div class="flex flex-wrap items-center justify-between gap-3 glass-subcard p-4">
            <div>
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">Modo de color</h3>
              <p class="text-xs text-slate-500 dark:text-slate-400 mt-0.5">Alterna entre interfaz clara o modo oscuro de alto contraste</p>
            </div>
            <div class="glass-segmented">
              <button
                type="button"
                (click)="setThemeMode('light')"
                [class.glass-segment-active]="themeService.activePreferences().theme === 'light'"
                class="glass-segment px-3 py-1.5 text-xs">
                Claro
              </button>
              <button
                type="button"
                (click)="setThemeMode('dark')"
                [class.glass-segment-active]="themeService.activePreferences().theme === 'dark'"
                class="glass-segment px-3 py-1.5 text-xs">
                Oscuro
              </button>
            </div>
          </div>

          <!-- Galería de Fondos Predeterminados -->
          <div class="space-y-3">
            <div class="flex items-center justify-between gap-2">
              <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                Fondos predeterminados nítidos
              </h3>
              <span class="text-[11px] text-slate-500 dark:text-slate-400">6 estilos corporativos</span>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              @for (preset of presets; track preset.id) {
                <button
                  type="button"
                  (click)="selectPreset(preset)"
                  [disabled]="saving()"
                  class="text-left rounded-xl overflow-hidden border transition-all group focus:outline-none"
                  [class.border-sky-500]="isPresetSelected(preset.id)"
                  [class.ring-2]="isPresetSelected(preset.id)"
                  [class.ring-sky-500/40]="isPresetSelected(preset.id)"
                  [class.border-slate-200]="!isPresetSelected(preset.id)"
                  [class.dark:border-slate-700]="!isPresetSelected(preset.id)">
                  <div
                    class="h-20 w-full relative overflow-hidden border-b border-slate-200/70 dark:border-slate-700/70"
                    [style.background]="preset.previewBg">
                    @if (preset.assetUrl) {
                      <img
                        [src]="preset.assetUrl"
                        [alt]="preset.label"
                        class="absolute inset-0 w-full h-full object-cover" />
                    }
                    @if (isPresetSelected(preset.id)) {
                      <span class="relative z-10 float-right m-2 px-2 py-0.5 rounded-full bg-sky-600 text-white text-[10px] font-bold shadow">
                        Activo
                      </span>
                    }
                  </div>
                  <div class="p-2.5 bg-white/80 dark:bg-slate-900/90">
                    <div class="text-xs font-semibold text-slate-900 dark:text-white">{{ preset.label }}</div>
                    <div class="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">{{ preset.description }}</div>
                  </div>
                </button>
              }
            </div>
          </div>

          <!-- Subida de Imagen Personalizada -->
          <div class="glass-subcard p-4 space-y-3">
            <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h3 class="text-xs font-bold uppercase tracking-wider text-slate-800 dark:text-slate-100">
                  Subir imagen personalizada
                </h3>
                <p class="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">
                  Formatos: JPG, PNG o WEBP · Máx. 25 MB · Resolución mínima 1280×720 px (recomendado 1920×1080 px, máx. 7680×4320 px).
                </p>
              </div>
              <label class="lg-btn-secondary px-3.5 py-2 text-xs cursor-pointer shrink-0">
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  (change)="onFileSelected($event)"
                  [disabled]="uploading()"
                  class="sr-only" />
                <span>{{ uploading() ? 'Validando y subiendo...' : 'Elegir imagen...' }}</span>
              </label>
            </div>

            @if (themeService.backgroundSettings().backgroundMode === 'CUSTOM' && themeService.activeBackgroundImageUrl(); as customUrl) {
              <div class="flex items-center gap-3 p-2.5 rounded-xl bg-sky-50/70 dark:bg-sky-950/40 border border-sky-200 dark:border-sky-800/70">
                <img [src]="customUrl" alt="Fondo personalizado activo" class="w-16 h-10 object-cover rounded-lg border border-slate-300 dark:border-slate-700 shrink-0" />
                <div class="text-xs min-w-0 flex-1">
                  <div class="font-semibold text-slate-900 dark:text-white">Imagen personalizada activa</div>
                  <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">{{ themeService.backgroundSettings().backgroundCustomUrl }}</div>
                </div>
              </div>
            }

            <!-- Control de velo para legibilidad -->
            @if (themeService.hasCustomBackground()) {
              <div class="pt-2 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <span class="text-xs font-semibold text-slate-800 dark:text-slate-200">Velo de contraste sobre la imagen</span>
                  <p class="text-[11px] text-slate-500 dark:text-slate-400">Suaviza el contraste detrás de los paneles para mantener legibilidad total</p>
                </div>
                <div class="flex items-center gap-3 min-w-[180px]">
                  <input
                    type="range"
                    min="0"
                    max="75"
                    step="5"
                    [value]="Math.round(themeService.backgroundSettings().backgroundScrimOpacity * 100)"
                    (change)="onScrimChange($event)"
                    class="w-full accent-sky-600 cursor-pointer" />
                  <span class="text-xs font-mono font-semibold text-slate-700 dark:text-slate-200 tabular-nums w-10 text-right">
                    {{ Math.round(themeService.backgroundSettings().backgroundScrimOpacity * 100) }}%
                  </span>
                </div>
              </div>
            }
          </div>
        </div>

        <!-- Footer -->
        <div class="px-6 py-4 border-t border-slate-200/70 dark:border-slate-700/70 flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            (click)="resetToDefault()"
            [disabled]="saving() || uploading()"
            class="lg-btn-secondary px-4 py-2 text-xs">
            Restablecer fondo por defecto
          </button>
          <button
            type="button"
            (click)="closeModal.emit()"
            class="lg-btn-primary px-5 py-2 text-xs">
            Listo
          </button>
        </div>
      </div>
    </div>
  `,
})
export class BackgroundCustomizerModalComponent {
  @Output() closeModal = new EventEmitter<void>();

  protected readonly Math = Math;
  protected readonly themeService = inject(ThemeService);
  private readonly auth = inject(AuthService);
  private readonly toast = inject(ToastService);

  readonly presets = BACKGROUND_PRESETS;
  readonly saving = signal(false);
  readonly uploading = signal(false);
  readonly errorMsg = signal<string | null>(null);

  isPresetSelected(id: string): boolean {
    const bg = this.themeService.backgroundSettings();
    if (bg.backgroundMode === 'DEFAULT') return id === 'default';
    if (bg.backgroundMode === 'PRESET') return bg.backgroundPresetId === id;
    return false;
  }

  setThemeMode(theme: 'light' | 'dark'): void {
    this.errorMsg.set(null);
    const uid = this.auth.currentUser()?.userId;
    const store = this.auth.currentStore();
    this.themeService
      .savePreferences({ theme }, uid, store?.organizationId, store?.organizationCode || store?.organizationName)
      .subscribe({
        error: () => this.toast.error('No se pudo guardar el modo de tema.'),
      });
  }

  selectPreset(preset: BackgroundPresetOption): void {
    this.errorMsg.set(null);
    this.saving.set(true);
    const uid = this.auth.currentUser()?.userId;
    const store = this.auth.currentStore();
    const mode = preset.id === 'default' ? 'DEFAULT' : 'PRESET';
    this.themeService
      .updateBackgroundSettings(
        {
          backgroundMode: mode,
          backgroundPresetId: preset.id,
        },
        uid,
        store?.organizationId,
        store?.organizationCode || store?.organizationName
      )
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.toast.success(`Fondo "${preset.label}" aplicado.`),
        error: () => this.errorMsg.set('No se pudo guardar la selección del fondo.'),
      });
  }

  onScrimChange(event: Event): void {
    const pct = Number((event.target as HTMLInputElement).value);
    const opacity = Math.min(0.75, Math.max(0, pct / 100));
    const uid = this.auth.currentUser()?.userId;
    const store = this.auth.currentStore();
    this.themeService
      .updateBackgroundSettings(
        { backgroundScrimOpacity: opacity },
        uid,
        store?.organizationId,
        store?.organizationCode || store?.organizationName
      )
      .subscribe({ error: () => {} });
  }

  onFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.errorMsg.set(null);

    const allowedTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowedTypes.includes(file.type.toLowerCase())) {
      this.errorMsg.set('Formato no válido. Solo se permiten imágenes JPG, PNG o WEBP.');
      return;
    }

    if (file.size > 25 * 1024 * 1024) {
      this.errorMsg.set('La imagen supera el tamaño máximo permitido de 25 MB.');
      return;
    }

    // Validar dimensiones reales en cliente antes de subir (1280x720 min, 7680x4320 max)
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      const w = img.naturalWidth;
      const h = img.naturalHeight;
      URL.revokeObjectURL(objectUrl);

      if (w < 1280 || h < 720 || w > 7680 || h > 4320) {
        this.errorMsg.set(
          `Resolución no admitida (${w}×${h} px). Usa una imagen entre 1280×720 px y 7680×4320 px (recomendado 1920×1080 px).`
        );
        return;
      }

      this.uploadValidatedFile(file);
    };
    img.onerror = () => {
      URL.revokeObjectURL(objectUrl);
      this.errorMsg.set('No se pudo leer el archivo de imagen seleccionado.');
    };
    img.src = objectUrl;
  }

  private uploadValidatedFile(file: File): void {
    this.uploading.set(true);
    const uid = this.auth.currentUser()?.userId;
    const store = this.auth.currentStore();

    this.themeService
      .uploadCustomBackground(file)
      .pipe(finalize(() => this.uploading.set(false)))
      .subscribe({
        next: backgroundUrl => {
          this.themeService
            .updateBackgroundSettings(
              {
                backgroundMode: 'CUSTOM',
                backgroundCustomUrl: backgroundUrl,
              },
              uid,
              store?.organizationId,
              store?.organizationCode || store?.organizationName
            )
            .subscribe({
              next: () => this.toast.success('Fondo personalizado aplicado y guardado.'),
              error: () => this.errorMsg.set('El archivo se subió, pero no se pudo guardar en tus preferencias.'),
            });
        },
        error: err => {
          this.errorMsg.set(
            err?.error?.error?.message ||
              err?.error?.message ||
              err?.message ||
              'Error al subir la imagen de fondo.'
          );
        },
      });
  }

  resetToDefault(): void {
    this.errorMsg.set(null);
    this.saving.set(true);
    const uid = this.auth.currentUser()?.userId;
    const store = this.auth.currentStore();
    this.themeService
      .resetBackground(uid, store?.organizationId, store?.organizationCode || store?.organizationName)
      .pipe(finalize(() => this.saving.set(false)))
      .subscribe({
        next: () => this.toast.success('Fondo restablecido al modo predeterminado limpio.'),
        error: () => this.errorMsg.set('No se pudo restablecer el fondo predeterminado.'),
      });
  }
}
