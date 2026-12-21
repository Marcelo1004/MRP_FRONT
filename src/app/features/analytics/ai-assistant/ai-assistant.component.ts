import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import {
  Component,
  ElementRef,
  OnInit,
  ViewChild,
  computed,
  inject,
  signal,
} from '@angular/core';
import { finalize } from 'rxjs';
import { AnalyticsService } from '../../../core/services/analytics.service';
import { AiQueryResponse, AiStatus } from '../../../models/analytics.models';

interface ChatMessage {
  role: 'user' | 'assistant';
  text: string;
  response?: AiQueryResponse;
  timestamp: Date;
}

@Component({
  selector: 'app-ai-assistant',
  standalone: true,
  imports: [CommonModule, FormsModule],
  styles: [`
    .ai-status-badge-local {
      background-color: #e0f2fe;
      border: 1px solid #7dd3fc;
      color: #0c4a6e;
    }
    :host-context(.dark) .ai-status-badge-local,
    :host-context([data-theme="dark"]) .ai-status-badge-local {
      background-color: #082f49;
      border-color: #0284c7;
      color: #e0f2fe;
    }

    .ai-status-badge-ext {
      background-color: #dcfce7;
      border: 1px solid #86efac;
      color: #065f46;
    }
    :host-context(.dark) .ai-status-badge-ext,
    :host-context([data-theme="dark"]) .ai-status-badge-ext {
      background-color: #064e3b;
      border-color: #10b981;
      color: #ecfdf5;
    }

    .ai-quick-chip {
      background-color: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #0f172a;
      transition: background-color 150ms ease, border-color 150ms ease, color 150ms ease;
    }
    .ai-quick-chip:hover:not(:disabled) {
      background-color: #e0f2fe;
      border-color: #0284c7;
      color: #0c4a6e;
    }
    :host-context(.dark) .ai-quick-chip,
    :host-context([data-theme="dark"]) .ai-quick-chip {
      background-color: #1e293b;
      border-color: #475569;
      color: #f8fafc;
    }
    :host-context(.dark) .ai-quick-chip:hover:not(:disabled),
    :host-context([data-theme="dark"]) .ai-quick-chip:hover:not(:disabled) {
      background-color: #334155;
      border-color: #38bdf8;
      color: #ffffff;
    }

    .ai-model-badge {
      background-color: #f1f5f9;
      border: 1px solid #cbd5e1;
      color: #0f172a;
    }
    :host-context(.dark) .ai-model-badge,
    :host-context([data-theme="dark"]) .ai-model-badge {
      background-color: #1e293b;
      border-color: #475569;
      color: #f8fafc;
    }

    .ai-send-btn {
      background: linear-gradient(135deg, #4f46e5 0%, #0284c7 100%);
      color: #ffffff !important;
      border: 1px solid rgba(255, 255, 255, 0.16);
      box-shadow: 0 4px 12px -2px rgba(2, 132, 199, 0.35);
      transition: filter 150ms ease, opacity 150ms ease, transform 150ms ease;
    }
    .ai-send-btn:hover:not(:disabled) {
      filter: brightness(1.08);
    }
    .ai-send-btn:disabled {
      opacity: 0.5;
      cursor: not-allowed;
      box-shadow: none;
    }
    .ai-send-btn svg,
    .ai-send-btn span {
      color: #ffffff !important;
    }
  `],
  template: `
    <div class="space-y-5">
      <!-- ── Encabezado y Estado del Proveedor ─────────────────────────────── -->
      <div class="glass-card p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
        <div class="flex items-center gap-3">
          <div class="w-10 h-10 rounded-xl bg-violet-100 dark:bg-violet-950/70 text-violet-700 dark:text-violet-300 flex items-center justify-center shrink-0">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09zM18.259 8.715L18 9.75l-.259-1.035a3.375 3.375 0 00-2.455-2.456L14.25 6l1.036-.259a3.375 3.375 0 002.455-2.456L18 2.25l.259 1.035a3.375 3.375 0 002.456 2.456L21.75 6l-1.035.259a3.375 3.375 0 00-2.456 2.456zM16.894 20.567L16.5 21.75l-.394-1.183a2.25 2.25 0 00-1.423-1.423L13.5 18.75l1.183-.394a2.25 2.25 0 001.423-1.423l.394-1.183.394 1.183a2.25 2.25 0 001.423 1.423l1.183.394-1.183.394a2.25 2.25 0 00-1.423 1.423z" />
            </svg>
          </div>
          <div>
            <h2 class="text-base font-bold text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2">
              Asistente Analítico Inteligente
              @if (status(); as s) {
                <span
                  [class.ai-status-badge-ext]="s.configured"
                  [class.ai-status-badge-local]="!s.configured"
                  class="px-2.5 py-0.5 rounded-full text-[11px] font-semibold">
                  {{ s.configured ? 'Proveedor Externo (' + s.provider + ')' : 'Motor Analítico Local (Grounded SQL)' }}
                </span>
              }
            </h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">
              Respuestas fundamentadas sobre métricas reales e inventario de su organización activa
            </p>
          </div>
        </div>

        <div class="flex items-center gap-3 self-end sm:self-auto">
          @if (messages().length > 0) {
            <button
              type="button"
              (click)="clearConversation()"
              class="ai-quick-chip px-3 py-1.5 rounded-lg text-xs font-semibold">
              Limpiar conversación
            </button>
          }
          <div class="text-xs text-slate-500 dark:text-slate-400 flex items-center gap-2">
            <span class="inline-block w-2 h-2 rounded-full bg-emerald-500"></span>
            <span>Datos aislados por tenant</span>
          </div>
        </div>
      </div>

      <!-- ── Alerta de Error ──────────────────────────────────────────────── -->
      @if (errorMessage(); as errMsg) {
        <div role="alert" class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 flex items-center justify-between gap-3 text-xs text-rose-800 dark:text-rose-200">
          <div class="flex items-center gap-2">
            <svg class="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v3.75m9-.75a9 9 0 11-18 0 9 9 0 0118 0zm-9 3.75h.008v.008H12v-.008z" />
            </svg>
            <span>{{ errMsg }}</span>
          </div>
          <button type="button" (click)="errorMessage.set(null)" class="text-rose-700 dark:text-rose-300 hover:underline font-semibold shrink-0">
            Cerrar
          </button>
        </div>
      }

      <!-- ── Historial Multi-Turno ────────────────────────────────────────── -->
      @if (messages().length > 0 || loading()) {
        <div class="space-y-4">
          @for (msg of messages(); track $index) {
            @if (msg.role === 'user') {
              <div class="flex justify-end">
                <div class="max-w-2xl px-4 py-2.5 rounded-2xl rounded-tr-sm bg-sky-600 text-white text-xs font-medium shadow-xs">
                  {{ msg.text }}
                </div>
              </div>
            } @else if (msg.response; as resp) {
              <div class="space-y-3 page-enter">
                <div class="glass-card p-5 border-l-4 border-violet-500 space-y-3">
                  <div class="flex flex-wrap items-center justify-between gap-2">
                    <h3 class="text-xs font-bold uppercase tracking-wider text-violet-800 dark:text-violet-300 flex items-center gap-2">
                      <svg class="w-4 h-4 text-violet-600 dark:text-violet-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                        <path stroke-linecap="round" stroke-linejoin="round" d="M9.813 15.904L9 18.75l-.813-2.846a4.5 4.5 0 00-3.09-3.09L2.25 12l2.846-.813a4.5 4.5 0 003.09-3.09L9 5.25l.813 2.846a4.5 4.5 0 003.09 3.09L15.75 12l-2.846.813a4.5 4.5 0 00-3.09 3.09z" />
                      </svg>
                      Análisis Operativo
                    </h3>
                    <span class="ai-model-badge px-2.5 py-0.5 rounded-md text-[11px] font-mono font-semibold">
                      {{ resp.modelUsed }}
                    </span>
                  </div>

                  <div class="glass-subcard text-xs text-slate-800 dark:text-slate-100 leading-relaxed whitespace-pre-line p-3.5">
                    {{ resp.answer }}
                  </div>

                  @if (resp.interpretation && resp.interpretation !== resp.answer) {
                    <div class="p-3 rounded-xl bg-violet-50/80 dark:bg-violet-950/40 border border-violet-200 dark:border-violet-800/70 text-xs text-violet-950 dark:text-violet-100 space-y-1">
                      <div class="font-bold text-[11px] uppercase tracking-wider text-violet-700 dark:text-violet-300 flex items-center gap-1.5">
                        <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                          <path stroke-linecap="round" stroke-linejoin="round" d="M12 18v-5.25m0 0a6.01 6.01 0 001.5-.189m-1.5.189a6.01 6.01 0 01-1.5-.189m3.75 7.478a12.06 12.06 0 01-4.5 0m3.75 2.383a14.406 14.406 0 01-3 0M14.25 18v-.192c0-.983.658-1.823 1.508-2.316a7.5 7.5 0 10-7.516 0c.85.493 1.509 1.333 1.509 2.316V18" />
                        </svg>
                        Recomendación sugerida
                      </div>
                      <p class="leading-relaxed whitespace-pre-line">{{ resp.interpretation }}</p>
                    </div>
                  }

                  @if (resp.groundedFacts?.length) {
                    <div class="space-y-2 pt-2 border-t border-slate-200/70 dark:border-slate-800">
                      <div class="flex items-center justify-between gap-2">
                        <span class="text-[11px] font-bold uppercase tracking-wider text-sky-700 dark:text-sky-300 flex items-center gap-1.5">
                          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                            <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
                          </svg>
                          Datos verificados en vivo
                        </span>
                        <span class="text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">{{ resp.timestamp | date:'short' }}</span>
                      </div>

                      <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2">
                        @for (fact of resp.groundedFacts; track fact) {
                          <div class="p-2 rounded-lg bg-sky-50/80 dark:bg-sky-950/50 border border-sky-200 dark:border-sky-800/70 text-[11px] font-medium text-slate-800 dark:text-slate-100 flex items-start gap-2 tabular-nums">
                            <span class="w-1.5 h-1.5 rounded-full bg-sky-500 mt-1.5 shrink-0"></span>
                            <span>{{ fact }}</span>
                          </div>
                        }
                      </div>
                    </div>
                  }
                </div>
              </div>
            }
          }

          @if (loading()) {
            <div class="glass-card p-5 space-y-3 border-l-4 border-violet-400">
              <div class="skeleton-box h-4 w-44"></div>
              <div class="skeleton-box h-16 w-full"></div>
              <div class="grid grid-cols-1 sm:grid-cols-3 gap-2">
                <div class="skeleton-box h-8 w-full"></div>
                <div class="skeleton-box h-8 w-full"></div>
                <div class="skeleton-box h-8 w-full"></div>
              </div>
            </div>
          }

          <div #messagesEnd></div>
        </div>
      }

      <!-- ── Caja de Entrada y Consultas Rápidas ──────────────────────────── -->
      <form (ngSubmit)="sendQuery()" class="glass-card p-5 space-y-4">
        <label for="aiQueryInput" class="block text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-200">
          ¿Qué deseas analizar de tu organización?
        </label>

        <div>
          <textarea
            #aiInput
            id="aiQueryInput"
            name="aiQueryInput"
            [ngModel]="queryText()"
            (ngModelChange)="onQueryModelChange($event)"
            (keydown)="onTextareaKeydown($event)"
            rows="3"
            placeholder="Ejemplo: ¿Qué artículos están en stock crítico, qué recetas BOM faltan o cómo van las compras?"
            class="glass-input text-xs w-full p-3 font-normal resize-none focus:ring-2 focus:ring-violet-500"></textarea>

          <div class="mt-2.5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-2">
            <span class="text-[11px] text-slate-500 dark:text-slate-400">
              Presione Enter para enviar (Shift+Enter para salto de línea). Puedes continuar preguntando sobre cualquier módulo.
            </span>
            <button
              type="submit"
              [disabled]="!canSubmit()"
              class="ai-send-btn px-5 py-2.5 rounded-xl text-xs font-bold flex items-center gap-2 self-end sm:self-auto shrink-0">
              @if (loading()) {
                <span class="w-3.5 h-3.5 border-2 border-white/40 border-t-white rounded-full animate-spin"></span>
                <span>Analizando...</span>
              } @else {
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M6 12L3.269 3.126A59.768 59.768 0 0121.485 12 59.77 59.77 0 013.27 20.876L5.999 12zm0 0h7.5" />
                </svg>
                <span>Analizar con IA</span>
              }
            </button>
          </div>
        </div>

        <div class="space-y-2 pt-3 border-t border-slate-200/70 dark:border-slate-800">
          <span class="text-[11px] font-semibold text-slate-600 dark:text-slate-300 uppercase tracking-wider block">
            Consultas rápidas en 1 clic:
          </span>
          <div class="flex flex-wrap gap-2">
            @for (sug of suggestions; track sug) {
              <button
                type="button"
                (click)="applySuggestion(sug)"
                [disabled]="loading()"
                class="ai-quick-chip px-3 py-1.5 text-xs font-medium rounded-lg text-left disabled:opacity-50">
                {{ sug }}
              </button>
            }
          </div>
        </div>
      </form>
    </div>
  `,
})
export class AiAssistantComponent implements OnInit {
  private readonly analyticsService = inject(AnalyticsService);

  @ViewChild('messagesEnd') private messagesEnd?: ElementRef<HTMLDivElement>;
  @ViewChild('aiInput') private aiInput?: ElementRef<HTMLTextAreaElement>;

  readonly status = signal<AiStatus | null>(null);
  readonly messages = signal<ChatMessage[]>([]);
  readonly loading = signal<boolean>(false);
  readonly errorMessage = signal<string | null>(null);
  readonly queryText = signal<string>('');
  readonly canSubmit = computed(() => this.queryText().trim().length > 0 && !this.loading());

  readonly suggestions: string[] = [
    '¿Cuál es la situación actual del inventario y qué artículos están en stock crítico?',
    '¿Cómo está el estado de los pedidos de clientes y cuál es el porcentaje de cumplimiento?',
    '¿Qué órdenes de compra están pendientes y cuántos proveedores activos tenemos?',
    '¿Cuál es el estado de la producción, MPS, MRP y cobertura BOM?',
    '¿Qué lotes de inventario están próximos a vencer o requieren revisión?',
    'Dame un resumen general con almacenes, movimientos Kardex y valuación actual',
  ];

  ngOnInit(): void {
    this.loadStatus();
  }

  loadStatus(): void {
    this.analyticsService.getAiStatus().subscribe({
      next: s => this.status.set(s),
      error: err => {
        if (err?.status === 403) {
          this.errorMessage.set(
            err?.error?.error?.message ||
              err?.error?.message ||
              'Tu rol o plan actual no tiene habilitado el módulo de Analítica e IA (REPORTS).'
          );
        }
      },
    });
  }

  onQueryModelChange(val: string): void {
    this.queryText.set(val ?? '');
  }

  clearConversation(): void {
    this.messages.set([]);
    this.errorMessage.set(null);
  }

  applySuggestion(text: string): void {
    this.sendQuery(text);
  }

  onTextareaKeydown(event: KeyboardEvent): void {
    if (event.key === 'Enter' && !event.shiftKey && !event.isComposing) {
      event.preventDefault();
      this.sendQuery();
    }
  }

  sendQuery(customText?: string): void {
    const fallbackElValue = this.aiInput?.nativeElement?.value ?? '';
    const raw = customText !== undefined ? customText : (this.queryText() || fallbackElValue);
    const trimmed = raw.trim();
    if (!trimmed || this.loading()) return;

    this.errorMessage.set(null);
    this.queryText.set('');
    if (this.aiInput?.nativeElement) {
      this.aiInput.nativeElement.value = '';
    }
    this.messages.update(prev => [
      ...prev,
      { role: 'user', text: trimmed, timestamp: new Date() },
    ]);
    this.loading.set(true);
    this.scrollToBottom();

    this.analyticsService
      .askAssistant({ query: trimmed, scope: 'OVERVIEW' })
      .pipe(
        finalize(() => {
          this.loading.set(false);
          this.scrollToBottom();
        })
      )
      .subscribe({
        next: res => {
          this.messages.update(prev => [
            ...prev,
            { role: 'assistant', text: res.answer, response: res, timestamp: new Date() },
          ]);
        },
        error: err => {
          const msg =
            err?.error?.error?.message ||
            err?.error?.message ||
            err?.message ||
            `No se pudo obtener respuesta del asistente analítico (HTTP ${err?.status || 'error'}).`;
          this.errorMessage.set(msg);
        },
      });
  }

  private scrollToBottom(): void {
    setTimeout(() => {
      this.messagesEnd?.nativeElement?.scrollIntoView({ behavior: 'smooth', block: 'end' });
    }, 30);
  }
}
