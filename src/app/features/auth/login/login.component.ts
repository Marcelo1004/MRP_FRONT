import { Component, inject, signal, OnInit } from '@angular/core';
import { FormBuilder, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { StoreMembershipItemDTO } from '../../../models/auth.models';
import { DEFAULT_AVATARS, DEFAULT_BANNERS } from '../../../core/utils/store-presets';
import { resolveMediaUrl } from '../../../core/utils/media.utils';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [ReactiveFormsModule, RouterLink],
  templateUrl: './login.component.html',
  styleUrl: './login.component.css',
})
export class LoginComponent implements OnInit {
  protected readonly resolveMediaUrl = resolveMediaUrl;
  private readonly fb     = inject(FormBuilder);
  private readonly auth   = inject(AuthService);
  private readonly router = inject(Router);
  private readonly route  = inject(ActivatedRoute);

  protected readonly loading                = signal(false);
  protected readonly selectingStore          = signal(false);
  protected readonly errorMsg               = signal<string | null>(null);
  protected readonly showPwd                = signal(false);
  protected readonly requiresStoreSelection = signal(false);
  protected readonly selectionToken         = signal<string>('');
  protected readonly availableStores        = signal<StoreMembershipItemDTO[]>([]);
  protected readonly isClientIntent         = signal(false);
  protected readonly clientOrgCode          = signal<string | null>(null);

  protected readonly form = this.fb.nonNullable.group({
    username: ['', [Validators.required, Validators.minLength(3)]],
    password: ['', [Validators.required, Validators.minLength(4)]],
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParams;
    if (qp['user']) {
      this.form.controls.username.setValue(qp['user']);
    }
    const ret = String(qp['returnUrl'] || '');
    if (qp['roleHint'] === 'client' || ret.startsWith('/cliente')) {
      this.isClientIntent.set(true);
    }
    if (qp['org']) {
      this.clientOrgCode.set(String(qp['org']));
    }
  }

  protected submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }

    this.loading.set(true);
    this.errorMsg.set(null);

    this.auth.login(this.form.getRawValue()).subscribe({
      next: (res) => {
        this.loading.set(false);
        if (res.requiresStoreSelection && res.selectionToken) {
          this.requiresStoreSelection.set(true);
          this.selectionToken.set(res.selectionToken);
          this.availableStores.set(res.availableStores || []);
          return;
        }

        this.navigateAfterLogin();
      },
      error: (err: any) => {
        this.loading.set(false);
        const errCode = err.error?.error?.code;
        if (errCode === 'SUBSCRIPTION_INACTIVE') {
          this.errorMsg.set('⚠️ Suscripción Inactiva: ' + (err.error?.error?.message || 'La suscripción de la empresa no se encuentra activa o ha vencido. Contacte al Administrador.'));
          return;
        }
        const msg = err.error?.error?.message 
          ?? (err.status === 401 ? 'Usuario o contraseña incorrectos' : null)
          ?? err.message 
          ?? 'Error al iniciar sesión';
        this.errorMsg.set(msg);
      },
    });
  }

  protected selectStore(store: StoreMembershipItemDTO): void {
    this.selectingStore.set(true);
    this.errorMsg.set(null);

    this.auth.selectOrganization({ organizationId: store.organizationId }, this.selectionToken()).subscribe({
      next: () => {
        this.selectingStore.set(false);
        this.navigateAfterLogin();
      },
      error: (err: any) => {
        this.selectingStore.set(false);
        this.errorMsg.set(err.error?.error?.message || err.error?.message || 'Error al conectar con la tienda seleccionada');
      }
    });
  }

  protected cancelStoreSelection(): void {
    this.requiresStoreSelection.set(false);
    this.selectionToken.set('');
    this.availableStores.set([]);
  }

  private navigateAfterLogin(): void {
    const returnUrl = this.route.snapshot.queryParams['returnUrl'];
    const isClient = this.auth.currentUser()?.roles.includes('ROLE_CLIENT');

    if (this.auth.isPlatformUser()) {
      this.router.navigate([returnUrl && returnUrl.startsWith('/platform') ? returnUrl : '/platform']);
    } else if (isClient) {
      const hasPending = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mrp_pending_order_item');
      if (hasPending || returnUrl === '/cliente/carrito') {
        this.router.navigate(['/cliente/carrito']);
      } else {
        this.router.navigate(['/cliente/pedidos']);
      }
    } else {
      this.router.navigate([returnUrl && !returnUrl.startsWith('/cliente') ? returnUrl : '/items']);
    }
  }

  protected formatRole(role?: string): string {
    if (!role) return 'Usuario';
    switch (role) {
      case 'ROLE_ADMIN': return 'Administrador';
      case 'ROLE_PLANNER': return 'Planificador';
      case 'ROLE_WAREHOUSE': return 'Almacén';
      case 'ROLE_CLIENT': return 'Cliente';
      default: return role.replace('ROLE_', '');
    }
  }

  protected getFallbackLogo(index: number): string {
    return DEFAULT_AVATARS[index % DEFAULT_AVATARS.length].url;
  }

  protected getFallbackBanner(index: number): string {
    return DEFAULT_BANNERS[index % DEFAULT_BANNERS.length].url;
  }

  protected togglePassword(): void {
    this.showPwd.update(v => !v);
  }

  protected get usernameCtrl() { return this.form.controls.username; }
  protected get passwordCtrl() { return this.form.controls.password; }
}
