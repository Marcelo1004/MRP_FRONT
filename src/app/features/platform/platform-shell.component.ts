import { Component, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-platform-shell',
  standalone: true,
  imports: [CommonModule, RouterModule],
  template: `
    <div class="min-h-screen relative dark bg-[#0b1120] text-slate-100 flex flex-col font-sans" data-theme="dark">
      <!-- Top Platform Navigation Bar Flotante -->
      <header class="glass-shell mx-3 mt-3 rounded-[24px] sticky top-3 z-[55]">
        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <!-- Logo & Platform Title -->
          <div class="flex items-center gap-4">
            <a routerLink="/platform" class="flex items-center gap-2.5 group">
              <div class="w-9 h-9 rounded-xl bg-gradient-to-tr from-sky-600 to-indigo-600 flex items-center justify-center font-black text-white text-lg shadow-lg shadow-sky-600/20 group-hover:scale-105 transition-transform">
                P
              </div>
              <div>
                <span class="font-extrabold text-base tracking-tight text-white block">Platform Backoffice</span>
                <span class="text-[10px] text-sky-400 font-medium uppercase tracking-wider block -mt-0.5">Administración SaaS & Moderación</span>
              </div>
            </a>

            <nav class="hidden md:flex items-center gap-1 ml-6 pl-6 border-l border-slate-800">
              <a
                routerLink="/platform"
                routerLinkActive="bg-slate-800 text-white font-semibold"
                [routerLinkActiveOptions]="{ exact: true }"
                class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors">
                Empresas
              </a>
              @if (auth.isSuperAdmin()) {
                <a
                  routerLink="/platform/plans"
                  routerLinkActive="bg-slate-800 text-white font-semibold"
                  class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors">
                  Suscripciones
                </a>
                <a
                  routerLink="/platform/push-notifications"
                  routerLinkActive="bg-slate-800 text-white font-semibold"
                  class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors">
                  Notificaciones Push
                </a>
                <a
                  routerLink="/platform/audit-logs"
                  routerLinkActive="bg-slate-800 text-white font-semibold"
                  class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors">
                  Bitácora Global
                </a>
                <a
                  routerLink="/platform/backups"
                  routerLinkActive="bg-slate-800 text-white font-semibold"
                  class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-white hover:bg-slate-800/60 transition-colors">
                  Respaldos
                </a>
              }
              <a
                routerLink="/negocios"
                target="_blank"
                class="px-3 py-1.5 rounded-lg text-xs font-medium text-slate-400 hover:text-sky-300 hover:bg-slate-800/60 transition-colors inline-flex items-center gap-1">
                <span>Directorio Público</span>
                <svg class="w-3.5 h-3.5 text-slate-500" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
              </a>
            </nav>
          </div>

          <!-- User Badge & Actions -->
          <div class="flex items-center gap-3">
            <div class="hidden sm:flex flex-col text-right">
              <span class="text-xs font-semibold text-slate-200">{{ auth.currentUser()?.username }}</span>
              <span
                class="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.2 rounded inline-block self-end"
                [class.text-amber-400]="auth.isSuperAdmin()"
                [class.bg-amber-950/60]="auth.isSuperAdmin()"
                [class.border]="auth.isSuperAdmin()"
                [class.border-amber-800/60]="auth.isSuperAdmin()"
                [class.text-indigo-400]="auth.isModerator()"
                [class.bg-indigo-950/60]="auth.isModerator()"
                [class.border-indigo-800/60]="auth.isModerator()">
                {{ auth.isSuperAdmin() ? 'SuperAdmin' : 'Moderator' }}
              </span>
            </div>

            <button
              type="button"
              (click)="auth.logout()"
              title="Cerrar sesión"
              class="p-2 rounded-lg text-slate-400 hover:text-rose-400 hover:bg-slate-800/80 transition-colors">
              <svg class="w-5 h-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" d="M15.75 9V5.25A2.25 2.25 0 0013.5 3h-6a2.25 2.25 0 00-2.25 2.25v13.5A2.25 2.25 0 007.5 21h6a2.25 2.25 0 002.25-2.25V15M12 9l-3 3m0 0l3 3m-3-3h12.75" />
              </svg>
            </button>
          </div>
        </div>
      </header>

      <!-- Main Platform Content -->
      <main class="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        <router-outlet></router-outlet>
      </main>

      <!-- Platform Footer -->
      <footer class="border-t border-slate-800/80 bg-slate-950/50 py-4 text-center text-xs text-slate-500">
        <span>MRP SaaS Platform Administration &copy; 2026 &middot; Panel Seguro para SuperAdmin y Moderadores</span>
      </footer>
    </div>
  `
})
export class PlatformShellComponent {
  protected readonly auth = inject(AuthService);
}
