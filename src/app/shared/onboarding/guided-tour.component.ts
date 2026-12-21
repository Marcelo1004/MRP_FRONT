import { Component, HostListener, computed, effect, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { GuidedTourService } from './guided-tour.service';

interface SpotlightRect {
  top: number;
  left: number;
  width: number;
  height: number;
}

@Component({
  selector: 'app-guided-tour',
  standalone: true,
  imports: [CommonModule],
  template: `
    @if (tour.isActive() && tour.currentStep(); as step) {
      <!-- Backdrop interactivo que bloquea clicks accidentales fuera del tour -->
      <div
        class="fixed inset-0 z-[90]"
        role="dialog"
        aria-modal="true"
        aria-label="Guía interactiva del sistema">

        @if (spotlight(); as rect) {
          <!-- Recorte visual sobre el elemento objetivo -->
          <div
            class="fixed rounded-2xl pointer-events-none transition-all duration-200 ring-2 ring-sky-400"
            [style.top.px]="rect.top"
            [style.left.px]="rect.left"
            [style.width.px]="rect.width"
            [style.height.px]="rect.height"
            style="box-shadow: 0 0 0 9999px rgba(15, 23, 42, 0.62);">
          </div>
        } @else {
          <div class="fixed inset-0 bg-slate-950/65 backdrop-blur-[2px]"></div>
        }

        <!-- Popover posicionado de forma segura dentro del viewport -->
        <div
          class="glass-modal fixed z-[92] w-[min(360px,calc(100vw-24px))] rounded-2xl p-5 modal-enter"
          [style.top.px]="popoverPos().top"
          [style.left.px]="popoverPos().left">

          <!-- Barra de progreso -->
          <div class="flex items-center justify-between gap-2 mb-2.5">
            <span class="text-[11px] font-semibold text-sky-700 dark:text-sky-300 bg-sky-50 dark:bg-sky-950/70 px-2.5 py-0.5 rounded-full border border-sky-200 dark:border-sky-800">
              Paso {{ tour.currentIndex() + 1 }} de {{ tour.steps().length }}
            </span>
            <button
              type="button"
              (click)="tour.skip()"
              class="text-xs font-medium text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 transition-colors">
              Omitir
            </button>
          </div>

          <div class="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden mb-3.5">
            <div
              class="h-full rounded-full bg-sky-600 transition-all duration-200"
              [style.width.%]="progressPercent()">
            </div>
          </div>

          <h3 class="text-sm font-bold text-slate-900 dark:text-white mb-1.5">
            {{ step.title }}
          </h3>
          <p class="text-xs text-slate-600 dark:text-slate-300 leading-relaxed mb-4">
            {{ step.description }}
          </p>

          <div class="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-800">
              <button
                type="button"
                [disabled]="tour.currentIndex() === 0"
                (click)="tour.prev()"
                class="lg-btn-secondary px-3 py-1.5 text-xs disabled:opacity-40">
                Anterior
              </button>

              <div class="flex items-center gap-2">
                @if (tour.currentIndex() < tour.steps().length - 1) {
                  <button
                    type="button"
                    (click)="tour.next()"
                    class="lg-btn-primary px-4 py-1.5 text-xs">
                    Siguiente
                  </button>
                } @else {
                  <button
                    type="button"
                    (click)="tour.finish()"
                    class="px-4 py-1.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold shadow-sm transition-colors">
                    Finalizar
                  </button>
                }
              </div>
          </div>
        </div>
      </div>
    }
  `,
})
export class GuidedTourComponent {
  protected readonly tour = inject(GuidedTourService);

  protected readonly spotlight = signal<SpotlightRect | null>(null);
  protected readonly popoverPos = signal<{ top: number; left: number }>({ top: 120, left: 24 });

  protected readonly progressPercent = computed(() => {
    const total = this.tour.steps().length || 1;
    return Math.round(((this.tour.currentIndex() + 1) / total) * 100);
  });

  constructor() {
    effect(() => {
      const active = this.tour.isActive();
      const step = this.tour.currentStep();
      if (!active || !step) {
        this.spotlight.set(null);
        return;
      }
      setTimeout(() => this.recalculatePosition(step.selector, step.preferredPlacement), 40);
    });
  }

  @HostListener('window:resize')
  @HostListener('window:scroll')
  onViewportChange(): void {
    const step = this.tour.currentStep();
    if (this.tour.isActive() && step) {
      this.recalculatePosition(step.selector, step.preferredPlacement);
    }
  }

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.tour.isActive()) {
      this.tour.skip();
    }
  }

  private recalculatePosition(selector: string, placement: 'bottom' | 'right' | 'left' | 'top' = 'bottom'): void {
    if (typeof window === 'undefined' || typeof document === 'undefined') return;
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const popW = Math.min(360, vw - 24);
    const popH = 220;
    const pad = 6;

    const el = document.querySelector(selector) as HTMLElement | null;
    if (!el) {
      this.spotlight.set(null);
      this.popoverPos.set({
        top: Math.max(16, Math.round((vh - popH) / 2)),
        left: Math.max(12, Math.round((vw - popW) / 2)),
      });
      return;
    }

    el.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    const raw = el.getBoundingClientRect();
    if (raw.width === 0 || raw.height === 0) {
      this.spotlight.set(null);
      this.popoverPos.set({
        top: Math.max(16, Math.round((vh - popH) / 2)),
        left: Math.max(12, Math.round((vw - popW) / 2)),
      });
      return;
    }

    const rect: SpotlightRect = {
      top: Math.max(4, raw.top - pad),
      left: Math.max(4, raw.left - pad),
      width: Math.min(vw - 8, raw.width + pad * 2),
      height: Math.min(vh - 8, raw.height + pad * 2),
    };
    this.spotlight.set(rect);

    let top = rect.top + rect.height + 12;
    let left = rect.left;

    if (placement === 'right' && rect.left + rect.width + popW + 24 <= vw) {
      left = rect.left + rect.width + 14;
      top = rect.top;
    } else if (placement === 'left' && rect.left - popW - 24 >= 0) {
      left = rect.left - popW - 14;
      top = rect.top;
    } else if (placement === 'top' && rect.top - popH - 16 >= 0) {
      top = rect.top - popH - 14;
      left = rect.left;
    } else if (top + popH > vh - 12) {
      top = Math.max(12, rect.top - popH - 14);
    }

    left = Math.min(Math.max(12, left), Math.max(12, vw - popW - 12));
    top = Math.min(Math.max(12, top), Math.max(12, vh - popH - 12));

    this.popoverPos.set({ top: Math.round(top), left: Math.round(left) });
  }
}
