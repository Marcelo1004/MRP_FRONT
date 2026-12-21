import { Component, HostListener, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive } from '@angular/router';
import { ThemeService } from '../../core/services/theme.service';
import { AuthService } from '../../auth/auth.service';
import { ClientOrderService } from '../../core/services/client-order.service';
import { resolveMediaUrl } from '../../core/utils/media.utils';

@Component({
  selector: 'app-public-navbar',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive],
  template: `
    <header class="fixed top-0 left-0 right-0 z-50 px-4 sm:px-6 lg:px-8 pt-4 pb-2 pointer-events-none">
      <div class="max-w-6xl mx-auto flex items-center justify-between public-navbar-surface px-4 sm:px-5 py-3 pointer-events-auto rounded-2xl">
        <!-- Brand / Logo -->
        <a routerLink="/" class="flex items-center gap-2.5 group shrink-0">
          <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-800 to-sky-600 flex items-center justify-center text-white shadow-sm group-hover:scale-105 transition-transform duration-200">
            <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M6.429 9.75L2.25 12l4.179 2.25m0-4.5l5.571 3 5.571-3m-11.142 0L2.25 7.5 12 2.25l9.75 5.25-4.179 2.25m0 0L21.75 12l-4.179 2.25m0 0l4.179 2.25L12 21.75 2.25 16.5l4.179-2.25m11.142 0l-5.571 3-5.571-3"/>
            </svg>
          </div>
          <div>
            <span class="text-sm sm:text-base font-bold text-slate-900 dark:text-white tracking-tight block leading-tight">MRP Core</span>
            <span class="text-[10px] font-semibold text-sky-700 dark:text-sky-400 uppercase tracking-widest block">SaaS Platform</span>
          </div>
        </a>

        <!-- Desktop Navigation Links -->
        <nav class="hidden lg:flex items-center gap-1">
          <a routerLink="/"
             [routerLinkActiveOptions]="{ exact: true }"
             routerLinkActive="bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-200 font-semibold"
             class="px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            Inicio
          </a>
          <a routerLink="/planes"
             routerLinkActive="bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-200 font-semibold"
             class="px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            Planes
          </a>
          <a routerLink="/negocios"
             routerLinkActive="bg-sky-100 text-sky-900 dark:bg-sky-900/50 dark:text-sky-200 font-semibold"
             class="px-3.5 py-2 text-sm text-slate-700 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors">
            Negocios
          </a>
        </nav>

        <!-- Right Actions -->
        <div class="hidden sm:flex items-center gap-2">
          <button
            type="button"
            (click)="toggleTheme()"
            [title]="publicTheme() === 'dark' ? 'Cambiar a modo claro' : 'Cambiar a modo oscuro'"
            class="p-2 rounded-xl border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
            aria-label="Alternar tema claro y oscuro">
            @if (publicTheme() === 'dark') {
              <svg class="w-4 h-4 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            } @else {
              <svg class="w-4 h-4 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            }
          </button>

          @if (auth.isLoggedIn() && auth.isClient()) {
            <a routerLink="/cliente/pedidos"
               class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap">
              Mis Pedidos
            </a>
            <a routerLink="/cliente/carrito"
               class="relative inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-sky-900 dark:text-sky-200 bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-800 transition-colors whitespace-nowrap">
              <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
              </svg>
              <span>Carrito</span>
              @if (cartService.cartCount() > 0) {
                <span class="min-w-[18px] h-[18px] px-1 rounded-full bg-sky-700 text-white text-[10px] font-bold flex items-center justify-center tabular-nums">
                  {{ cartService.cartCount() }}
                </span>
              }
            </a>

            <!-- Client Profile Dropdown -->
            <div class="relative" data-public-user-menu>
              <button
                type="button"
                (click)="toggleUserMenu()"
                class="flex items-center gap-2 pl-1.5 pr-3 py-1 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 transition-colors">
                @if (auth.currentUser()?.avatarUrl) {
                  <img
                    [src]="resolveMediaUrl(auth.currentUser()?.avatarUrl)"
                    alt="Avatar"
                    class="w-7 h-7 rounded-lg object-cover border border-slate-200 dark:border-slate-600" />
                } @else {
                  <div class="w-7 h-7 rounded-lg bg-sky-700 text-white text-xs font-bold flex items-center justify-center">
                    {{ userInitial() }}
                  </div>
                }
                <span class="text-xs font-semibold text-slate-800 dark:text-slate-100 max-w-[120px] truncate">
                  {{ auth.currentUser()?.fullName || auth.currentUser()?.username }}
                </span>
                <svg class="w-3.5 h-3.5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M19 9l-7 7-7-7" />
                </svg>
              </button>

              @if (userMenuOpen()) {
                <div class="absolute right-0 mt-2 w-56 rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-2 z-[70]">
                  <div class="px-3 py-2 border-b border-slate-100 dark:border-slate-800">
                    <div class="text-xs font-bold text-slate-900 dark:text-white truncate">{{ auth.currentUser()?.fullName || auth.currentUser()?.username }}</div>
                    <div class="text-[11px] text-slate-500 dark:text-slate-400 truncate">{{ auth.currentUser()?.email }}</div>
                  </div>
                  <div class="py-1 space-y-0.5 text-xs">
                    <a routerLink="/cliente/perfil" (click)="userMenuOpen.set(false)" class="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium">
                      Mi Perfil
                    </a>
                    <a routerLink="/cliente/pedidos" (click)="userMenuOpen.set(false)" class="flex items-center gap-2 px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium">
                      Mis Pedidos
                    </a>
                    <a routerLink="/cliente/carrito" (click)="userMenuOpen.set(false)" class="flex items-center justify-between px-3 py-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 font-medium">
                      <span>Mi Carrito</span>
                      @if (cartService.cartCount() > 0) {
                        <span class="px-1.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-900 text-sky-800 dark:text-sky-200 text-[10px] font-bold">{{ cartService.cartCount() }}</span>
                      }
                    </a>
                  </div>
                  <div class="pt-1 border-t border-slate-100 dark:border-slate-800">
                    <button type="button" (click)="logout()" class="w-full text-left px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 dark:hover:bg-rose-950/40">
                      Cerrar sesión
                    </button>
                  </div>
                </div>
              }
            </div>
          } @else if (auth.isLoggedIn()) {
            <a [routerLink]="auth.isPlatformUser() ? '/platform' : '/dashboard'"
               class="px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 shadow-sm transition-colors whitespace-nowrap">
              Ir a mi Panel
            </a>
          } @else {
            <a routerLink="/login"
               class="px-3.5 py-2 rounded-xl text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-200 dark:border-slate-700 transition-colors whitespace-nowrap">
              Iniciar sesión
            </a>
            <a routerLink="/cliente/registro"
               class="px-3.5 py-2 rounded-xl text-xs font-semibold text-sky-800 dark:text-sky-200 bg-sky-50 dark:bg-sky-900/40 hover:bg-sky-100 dark:hover:bg-sky-900/60 border border-sky-200 dark:border-sky-700 transition-colors whitespace-nowrap">
              Registrarse como Cliente
            </a>
            <a routerLink="/register"
               class="px-3.5 py-2 rounded-xl text-xs font-bold text-white bg-sky-700 hover:bg-sky-800 shadow-sm transition-colors whitespace-nowrap">
              Crear cuenta Empresa
            </a>
          }
        </div>

        <!-- Mobile Menu Toggle -->
        <div class="flex items-center gap-1.5 sm:hidden">
          @if (auth.isLoggedIn() && auth.isClient()) {
            <a routerLink="/cliente/carrito" class="relative p-2 rounded-xl text-sky-700 dark:text-sky-300">
              <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 3h1.386c.51 0 .955.343 1.087.835l.383 1.437M7.5 14.25a3 3 0 00-3 3h15.75m-12.75-3h11.218c1.121-2.3 2.1-4.684 2.924-7.138a60.114 60.114 0 00-16.536-1.84M7.5 14.25L5.106 5.272M6 20.25a.75.75 0 11-1.5 0 .75.75 0 011.5 0zm12.75 0a.75.75 0 11-1.5 0 .75.75 0 011.5 0z" />
              </svg>
              @if (cartService.cartCount() > 0) {
                <span class="absolute -top-0.5 -right-0.5 min-w-[16px] h-4 px-1 rounded-full bg-sky-700 text-white text-[9px] font-bold flex items-center justify-center">
                  {{ cartService.cartCount() }}
                </span>
              }
            </a>
          }
          <button
            type="button"
            (click)="toggleTheme()"
            class="p-2 rounded-xl text-slate-700 dark:text-slate-200"
            aria-label="Alternar tema">
            @if (publicTheme() === 'dark') {
              <svg class="w-5 h-5 text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
              </svg>
            } @else {
              <svg class="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                <path stroke-linecap="round" stroke-linejoin="round" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
              </svg>
            }
          </button>
          <button
            type="button"
            (click)="toggleMobileMenu()"
            class="p-2 rounded-xl text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800"
            aria-label="Abrir menú">
            <svg class="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              @if (!mobileMenuOpen()) {
                <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
              } @else {
                <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
              }
            </svg>
          </button>
        </div>
      </div>

      @if (mobileMenuOpen()) {
        <div class="max-w-6xl mx-auto mt-2 p-4 public-card-surface rounded-2xl pointer-events-auto sm:hidden shadow-xl">
          <nav class="flex flex-col gap-1.5">
            <a routerLink="/" (click)="closeMobileMenu()" class="px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">Inicio</a>
            <a routerLink="/planes" (click)="closeMobileMenu()" class="px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">Planes</a>
            <a routerLink="/negocios" (click)="closeMobileMenu()" class="px-4 py-2.5 text-sm font-medium text-slate-800 dark:text-slate-100 rounded-xl hover:bg-slate-100 dark:hover:bg-slate-800">Negocios</a>
            <div class="h-px bg-slate-200 dark:bg-slate-700 my-1.5"></div>
            @if (auth.isLoggedIn() && auth.isClient()) {
              <a routerLink="/cliente/perfil" (click)="closeMobileMenu()" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 bg-slate-100 dark:bg-slate-800">Mi Perfil ({{ auth.currentUser()?.fullName || auth.currentUser()?.username }})</a>
              <a routerLink="/cliente/pedidos" (click)="closeMobileMenu()" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-800 dark:text-slate-100 border border-slate-200 dark:border-slate-700">Mis Pedidos</a>
              <a routerLink="/cliente/carrito" (click)="closeMobileMenu()" class="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-700 text-center">Carrito ({{ cartService.cartCount() }})</a>
              <button type="button" (click)="logout()" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-rose-600 border border-rose-200 dark:border-rose-800">Cerrar sesión</button>
            } @else if (auth.isLoggedIn()) {
              <a [routerLink]="auth.isPlatformUser() ? '/platform' : '/dashboard'" (click)="closeMobileMenu()" class="px-4 py-2.5 rounded-xl text-xs font-bold text-center bg-sky-700 text-white">Ir a mi Panel</a>
            } @else {
              <a routerLink="/login" (click)="closeMobileMenu()" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-center border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100">Iniciar sesión</a>
              <a routerLink="/cliente/registro" (click)="closeMobileMenu()" class="px-4 py-2.5 rounded-xl text-xs font-semibold text-center bg-sky-50 dark:bg-sky-900/50 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-700">Registrarse como Cliente</a>
              <a routerLink="/register" (click)="closeMobileMenu()" class="px-4 py-2.5 rounded-xl text-xs font-bold text-center bg-sky-700 text-white">Crear cuenta como Empresa</a>
            }
          </nav>
        </div>
      }
    </header>
  `,
})
export class PublicNavbarComponent {
  private readonly themeService = inject(ThemeService);
  protected readonly auth = inject(AuthService);
  protected readonly cartService = inject(ClientOrderService);
  protected readonly resolveMediaUrl = resolveMediaUrl;

  protected readonly publicTheme = this.themeService.publicTheme;
  protected readonly mobileMenuOpen = signal(false);
  protected readonly userMenuOpen = signal(false);

  @HostListener('document:click', ['$event'])
  onDocumentClick(event: MouseEvent): void {
    const target = event.target as HTMLElement | null;
    if (target && !target.closest('[data-public-user-menu]')) {
      this.userMenuOpen.set(false);
    }
  }

  protected userInitial(): string {
    const name = this.auth.currentUser()?.fullName || this.auth.currentUser()?.username || 'C';
    return name.charAt(0).toUpperCase();
  }

  toggleTheme(): void {
    this.themeService.togglePublicTheme();
  }

  toggleUserMenu(): void {
    this.userMenuOpen.update(v => !v);
  }

  toggleMobileMenu(): void {
    this.mobileMenuOpen.update(v => !v);
  }

  closeMobileMenu(): void {
    this.mobileMenuOpen.set(false);
  }

  logout(): void {
    this.userMenuOpen.set(false);
    this.mobileMenuOpen.set(false);
    this.auth.logout();
  }
}
