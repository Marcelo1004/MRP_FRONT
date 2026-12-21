import { Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterOutlet } from '@angular/router';
import { PublicNavbarComponent } from './public-navbar.component';
import { PublicFooterComponent } from './public-footer.component';
import { ThemeService } from '../../core/services/theme.service';

@Component({
  selector: 'app-public-layout',
  standalone: true,
  imports: [CommonModule, RouterOutlet, PublicNavbarComponent, PublicFooterComponent],
  template: `
    <div
      class="public-app-shell min-h-screen flex flex-col relative transition-colors duration-200"
      [class.public-theme-dark]="themeService.publicTheme() === 'dark'"
      [class.dark]="themeService.publicTheme() === 'dark'"
      [attr.data-theme]="themeService.publicTheme()"
      [attr.data-public-theme]="themeService.publicTheme()">
      <!-- Navbar Pública -->
      <app-public-navbar></app-public-navbar>

      <!-- Main Public Content -->
      <main class="flex-1 relative z-10 pt-28 lg:pt-32 pb-16 px-4 sm:px-6 lg:px-8 max-w-6xl mx-auto w-full page-enter">
        <router-outlet></router-outlet>
      </main>

      <!-- Footer -->
      <app-public-footer></app-public-footer>
    </div>
  `,
})
export class PublicLayoutComponent implements OnInit {
  protected readonly themeService = inject(ThemeService);

  ngOnInit(): void {
    this.themeService.syncPublicThemeToDom();
  }
}
