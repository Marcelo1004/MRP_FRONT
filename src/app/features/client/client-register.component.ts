import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { FormBuilder, ReactiveFormsModule, Validators } from '@angular/forms';
import { PublicBusinessService } from '../../core/services/public-business.service';
import { AuthService } from '../../auth/auth.service';

@Component({
  selector: 'app-client-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="min-h-[75vh] flex items-center justify-center p-4">
      <div class="max-w-lg w-full public-card-surface rounded-2xl p-6 sm:p-8 space-y-6 page-enter shadow-xl">
        <div class="text-center space-y-1.5">
          <div class="w-12 h-12 rounded-2xl bg-sky-700 text-white font-bold flex items-center justify-center mx-auto text-xl shadow-sm">
            C
          </div>
          <h1 class="text-xl font-extrabold text-slate-900 dark:text-white tracking-tight">Registrarse como Cliente</h1>
          <p class="text-xs text-slate-600 dark:text-slate-400">
            Crea tu cuenta única de comprador. Podrás explorar cualquier negocio y te vincularás automáticamente al realizar tu primera compra.
          </p>
        </div>

        @if (errorMsg()) {
          <div class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-200 text-xs">
            {{ errorMsg() }}
          </div>
        }

        <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-4">
          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="firstName" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Nombre *</label>
              <input id="firstName" type="text" formControlName="firstName" placeholder="Ej. Ana"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
              <label for="lastName" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Apellido *</label>
              <input id="lastName" type="text" formControlName="lastName" placeholder="Ej. Pérez"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
          </div>

          <div>
            <label for="email" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Correo Electrónico *</label>
            <input id="email" type="email" formControlName="email" (blur)="syncUsernameFromEmail()" placeholder="cliente@correo.com"
                   class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="username" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Usuario *</label>
              <input id="username" type="text" formControlName="username" placeholder="Ej. ana.perez"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
              <label for="phone" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Teléfono (opcional)</label>
              <input id="phone" type="text" formControlName="phone" placeholder="+591 70000000"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="documentId" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">CI / NIT (opcional)</label>
              <input id="documentId" type="text" formControlName="documentId" placeholder="Ej. 8456123 SC"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
              <label for="city" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Ciudad (opcional)</label>
              <input id="city" type="text" formControlName="city" placeholder="Ej. Santa Cruz de la Sierra"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
          </div>

          <div>
            <label for="address" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Dirección de entrega habitual (opcional)</label>
            <input id="address" type="text" formControlName="address" placeholder="Ej. Av. Banzer Km 5, Condominio..."
                   class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
          </div>

          <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label for="password" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Contraseña *</label>
              <input id="password" type="password" formControlName="password" placeholder="Mínimo 8 caracteres"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
            <div>
              <label for="confirmPassword" class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Confirmar *</label>
              <input id="confirmPassword" type="password" formControlName="confirmPassword" placeholder="Repite contraseña"
                     class="w-full text-xs p-2.5 rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 text-slate-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
            </div>
          </div>

          <button
            type="submit"
            [disabled]="loading() || form.invalid || form.value.password !== form.value.confirmPassword"
            class="w-full py-3 px-4 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow transition-colors disabled:opacity-40 flex items-center justify-center gap-2">
            @if (loading()) {
              <span class="inline-block animate-spin rounded-full h-3.5 w-3.5 border-2 border-white border-t-transparent"></span>
              Creando cuenta...
            } @else {
              Registrarme como Cliente
            }
          </button>
        </form>

        <div class="text-center pt-3 border-t border-slate-200 dark:border-slate-700 space-y-1.5 text-xs text-slate-600 dark:text-slate-400">
          <div>
            ¿Ya tienes cuenta?
            <a routerLink="/login" [queryParams]="{ roleHint: 'client', org: originOrg() || null }" class="text-sky-700 dark:text-sky-400 font-bold hover:underline">Iniciar sesión</a>
          </div>
          <div>
            ¿Tienes un negocio y quieres vender aquí?
            <a routerLink="/register" class="text-slate-800 dark:text-slate-200 font-semibold hover:underline">Crear cuenta como Empresa</a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class ClientRegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly businessService = inject(PublicBusinessService);
  private readonly auth = inject(AuthService);

  protected readonly loading = signal(false);
  protected readonly errorMsg = signal<string | null>(null);
  protected readonly redirectTarget = signal<string | null>(null);
  protected readonly originOrg = signal<string | null>(null);

  protected readonly form = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    phone: ['', [Validators.maxLength(40)]],
    documentId: ['', [Validators.maxLength(40)]],
    city: ['', [Validators.maxLength(100)]],
    address: ['', [Validators.maxLength(500)]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  ngOnInit(): void {
    const qp = this.route.snapshot.queryParams;
    if (qp['redirect']) {
      this.redirectTarget.set(String(qp['redirect']));
    } else if (qp['returnUrl']) {
      this.redirectTarget.set(String(qp['returnUrl']));
    }
    if (qp['org']) {
      this.originOrg.set(String(qp['org']));
    }
  }

  protected syncUsernameFromEmail(): void {
    const email = (this.form.value.email || '').trim().toLowerCase();
    if (!this.form.value.username && email.includes('@')) {
      const candidate = email.split('@')[0].replace(/[^a-z0-9._-]/g, '').slice(0, 40);
      if (candidate.length >= 3) {
        this.form.patchValue({ username: candidate });
      }
    }
  }

  protected submit(): void {
    if (this.form.invalid) return;
    if (this.form.value.password !== this.form.value.confirmPassword) {
      this.errorMsg.set('Las contraseñas no coinciden.');
      return;
    }

    this.loading.set(true);
    this.errorMsg.set(null);

    const formVal = this.form.value;
    const payload = {
      firstName: formVal.firstName!.trim(),
      lastName: formVal.lastName!.trim(),
      username: formVal.username!.trim(),
      email: formVal.email!.trim().toLowerCase(),
      password: formVal.password!,
      phone: formVal.phone?.trim() || undefined,
      documentId: formVal.documentId?.trim() || undefined,
      city: formVal.city?.trim() || undefined,
      address: formVal.address?.trim() || undefined,
    };

    this.businessService.registerClientGlobal(payload).subscribe({
      next: authRes => {
        this.loading.set(false);
        if (authRes?.accessToken) {
          this.auth.applyAuthSession({
            accessToken: authRes.accessToken,
            tokenType: authRes.tokenType || 'Bearer',
            expiresInSeconds: authRes.expiresIn || 3600,
            user: {
              id: authRes.user?.id || 0,
              uuid: authRes.user?.uuid || '',
              username: authRes.user?.username || payload.username,
              firstName: authRes.user?.firstName || payload.firstName,
              lastName: authRes.user?.lastName || payload.lastName,
              fullName: authRes.user?.fullName || `${payload.firstName} ${payload.lastName}`,
              email: authRes.user?.email || payload.email,
              isActive: authRes.user?.isActive ?? true,
              roles: authRes.user?.roles?.length ? authRes.user.roles : ['ROLE_CLIENT'],
              phone: payload.phone,
              documentId: payload.documentId,
              city: payload.city,
              address: payload.address,
              avatarUrl: authRes.user?.avatarUrl,
              organizationId: undefined,
              organizationCode: undefined,
              organizationName: undefined,
            },
          });
        }

        const hasPending = typeof sessionStorage !== 'undefined' && sessionStorage.getItem('mrp_pending_order_item');
        if (hasPending) {
          this.router.navigate(['/cliente/carrito']);
        } else if (this.redirectTarget()) {
          this.router.navigateByUrl(this.redirectTarget()!);
        } else if (this.originOrg()) {
          this.router.navigate(['/negocios', this.originOrg()!]);
        } else {
          this.router.navigate(['/negocios']);
        }
      },
      error: (err: any) => {
        this.loading.set(false);
        const msg = err.error?.error?.message || err.error?.message || err.message || 'Error al registrar cliente.';
        this.errorMsg.set(msg);
      },
    });
  }
}
