import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from '../../auth/auth.service';
import { ClientOrderService } from '../../core/services/client-order.service';
import { ThemeService } from '../../core/services/theme.service';
import { resolveMediaUrl } from '../../core/utils/media.utils';

@Component({
  selector: 'app-client-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div
      class="client-app-shell min-h-screen relative flex flex-col font-sans transition-colors"
      [class.dark]="themeService.publicTheme() === 'dark'"
      [attr.data-theme]="themeService.publicTheme()">
      <header class="glass-shell mx-3 mt-3 rounded-2xl sticky top-3 z-[55]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-3">
          <div class="flex items-center gap-6 min-w-0">
            <a routerLink="/" class="flex items-center gap-2.5 shrink-0">
              <div class="w-8 h-8 rounded-lg lg-btn-primary text-white font-bold flex items-center justify-center">
                M
              </div>
              <span class="font-bold text-slate-900 dark:text-white text-sm tracking-tight">MRP Core</span>
            </a>

            <nav class="hidden md:flex items-center gap-1">
              <a routerLink="/negocios" routerLinkActive="bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-200 font-semibold"
                 class="px-3 py-1.5 rounded-xl text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors">
                Negocios
              </a>
              <a routerLink="/cliente/pedidos" routerLinkActive="bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-200 font-semibold"
                 class="px-3 py-1.5 rounded-xl text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors">
                Mis Pedidos
              </a>
              <a routerLink="/cliente/perfil" routerLinkActive="bg-sky-100 dark:bg-sky-900/60 text-sky-900 dark:text-sky-200 font-semibold"
                 class="px-3 py-1.5 rounded-xl text-xs text-slate-700 dark:text-slate-300 hover:bg-slate-200/70 dark:hover:bg-slate-800 transition-colors">
                Mi Perfil
              </a>
            </nav>
          </div>

          <div class="flex items-center gap-2.5">
            <button
              type="button"
              (click)="toggleTheme()"
              class="p-2 rounded-xl border border-slate-300/80 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-200/60 dark:hover:bg-slate-800 transition-colors"
              [title]="themeService.publicTheme() === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
              aria-label="Cambiar tema">
              @if (themeService.publicTheme() === 'dark') {
                <svg class="w-4 h-4 text-amber-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v2.25m6.364.386l-1.591 1.591M21 12h-2.25m-.386 6.364l-1.591-1.591M12 18.75V21m-4.773-4.227l-1.591 1.591M5.25 12H3m4.227-4.773L5.636 5.636M15.75 12a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0z" />
                </svg>
              } @else {
                <svg class="w-4 h-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M21.752 15.002A9.718 9.718 0 0118 15.75c-5.385 0-9.75-4.365-9.75-9.75 0-1.33.266-2.597.748-3.752A9.753 9.753 0 003 11.25C3 16.635 7.365 21 12.75 21a9.753 9.753 0 009.002-5.998z" />
                </svg>
              }
            </button>

            <a routerLink="/cliente/carrito"
               class="relative flex items-center gap-1.5 px-3 py-1.5 rounded-xl border border-slate-300/80 dark:border-slate-600 bg-white/80 dark:bg-slate-800/80 text-slate-800 dark:text-slate-100 hover:bg-white dark:hover:bg-slate-700 text-xs font-semibold transition-colors">
              <svg class="w-4 h-4 text-sky-700 dark:text-sky-300" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
              </svg>
              <span>Carrito</span>
              @if (clientOrderService.cartCount() > 0) {
                <span class="bg-sky-700 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full min-w-[18px] text-center tabular-nums">
                  {{ clientOrderService.cartCount() }}
                </span>
              }
            </a>

            <div class="flex items-center gap-2 pl-2.5 border-l border-slate-200 dark:border-slate-700">
              <a routerLink="/cliente/perfil" class="flex items-center gap-2 group" title="Ver mi perfil">
                @if (auth.currentUser()?.avatarUrl) {
                  <img
                    [src]="resolveMediaUrl(auth.currentUser()?.avatarUrl)"
                    alt="Avatar"
                    class="w-8 h-8 rounded-xl object-cover border border-slate-200 dark:border-slate-600" />
                } @else {
                  <div class="w-8 h-8 rounded-xl bg-sky-700 text-white text-xs font-bold flex items-center justify-center">
                    {{ (auth.currentUser()?.fullName || auth.currentUser()?.username || 'C').charAt(0).toUpperCase() }}
                  </div>
                }
                <div class="text-left hidden sm:block">
                  <div class="text-xs font-semibold text-slate-900 dark:text-white group-hover:text-sky-700 dark:group-hover:text-sky-300 leading-tight max-w-[140px] truncate">
                    {{ auth.currentUser()?.fullName || auth.currentUser()?.username }}
                  </div>
                  <div class="text-[10px] text-slate-500 dark:text-slate-400">Mi Perfil</div>
                </div>
              </a>
              <button
                type="button"
                (click)="auth.logout()"
                class="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
                title="Cerrar sesión">
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15m3 0l3-3m0 0l-3-3m3 3H9" />
                </svg>
              </button>
            </div>
          </div>
        </div>
      </header>

      <main class="relative z-10 flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8 page-enter">
        <router-outlet></router-outlet>
      </main>
    </div>
  `,
})
export class ClientShellComponent implements OnInit {
  protected readonly auth = inject(AuthService);
  protected readonly clientOrderService = inject(ClientOrderService);
  protected readonly resolveMediaUrl = resolveMediaUrl;
  protected readonly themeService = inject(ThemeService);

  ngOnInit(): void {
    this.themeService.syncPublicThemeToDom();
  }

  protected toggleTheme(): void {
    this.themeService.togglePublicTheme();
  }
}
