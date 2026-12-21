import { Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { UserService } from '../../core/services/user.service';
import { AuthService } from '../../auth/auth.service';
import { resolveMediaUrl } from '../../core/utils/media.utils';

const PASSWORD_COMPLEXITY_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const newPassword = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  if (!newPassword || !confirmPassword) return null;
  return newPassword === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-client-profile',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  template: `
    <div class="max-w-4xl mx-auto space-y-6">
      <div class="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-slate-200 dark:border-slate-700 pb-4">
        <div>
          <h1 class="text-2xl font-extrabold text-slate-900 dark:text-white tracking-tight">Mi Perfil</h1>
          <p class="text-xs text-slate-600 dark:text-slate-400 mt-1">
            Administra tu foto, datos personales y dirección de entrega para agilizar tus compras.
          </p>
        </div>
        <a routerLink="/cliente/pedidos" class="text-xs font-semibold text-sky-700 dark:text-sky-400 hover:underline">
          Ver mis pedidos
        </a>
      </div>

      @if (loading()) {
        <div class="glass-card rounded-2xl p-12 text-center text-xs text-slate-500">
          <div class="w-8 h-8 border-4 border-slate-200 border-t-sky-700 rounded-full animate-spin mx-auto mb-3"></div>
          Cargando información de tu cuenta...
        </div>
      } @else {
        <!-- Tarjeta de Datos Personales y Avatar -->
        <div class="glass-card rounded-2xl p-6 sm:p-8 space-y-6">
          <div class="flex flex-col sm:flex-row items-start sm:items-center gap-5 pb-6 border-b border-slate-200/70 dark:border-slate-700/70">
            <div class="relative shrink-0">
              @if (avatarPreviewUrl()) {
                <img
                  [src]="resolveAvatar(avatarPreviewUrl())"
                  alt="Foto de perfil"
                  class="w-24 h-24 rounded-2xl object-cover border-2 border-white dark:border-slate-700 shadow-lg bg-slate-100 dark:bg-slate-800" />
              } @else {
                <div class="w-24 h-24 rounded-2xl bg-sky-700 text-white text-3xl font-extrabold flex items-center justify-center shadow-lg">
                  {{ initials() }}
                </div>
              }
            </div>
            <div class="space-y-2 flex-1 min-w-0">
              <h2 class="text-base font-bold text-slate-900 dark:text-white">{{ auth.currentUser()?.fullName || auth.currentUser()?.username }}</h2>
              <p class="text-xs text-slate-500 dark:text-slate-400">
                Foto de perfil en formato JPG, PNG o WEBP (máximo 25 MB). Se mostrará al instante antes de guardar.
              </p>
              <div class="flex flex-wrap items-center gap-2 pt-1">
                <label class="px-3.5 py-2 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold cursor-pointer transition-colors">
                  <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onAvatarSelected($event)" class="sr-only" />
                  {{ selectedAvatarFile() ? 'Cambiar foto seleccionada' : 'Subir foto de perfil' }}
                </label>
                @if (selectedAvatarFile()) {
                  <button
                    type="button"
                    (click)="discardAvatarSelection()"
                    class="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800">
                    Cancelar cambio
                  </button>
                  <span class="text-[11px] font-medium text-amber-700 dark:text-amber-300">
                    Pendiente de guardar
                  </span>
                }
              </div>
            </div>
          </div>

          @if (profileSuccess()) {
            <div class="p-3.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
              {{ profileSuccess() }}
            </div>
          }
          @if (profileError()) {
            <div class="p-3.5 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
              {{ profileError() }}
            </div>
          }

          <form [formGroup]="profileForm" (ngSubmit)="saveProfile()" class="space-y-4">
            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Nombre *</label>
                <input type="text" formControlName="firstName" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Apellido *</label>
                <input type="text" formControlName="lastName" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Correo electrónico *</label>
                <input type="email" formControlName="email" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Teléfono</label>
                <input type="text" formControlName="phone" placeholder="+591 70000000" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
              </div>
            </div>

            <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">CI / NIT</label>
                <input type="text" formControlName="documentId" placeholder="Ej. 8456123 SC" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
              </div>
              <div>
                <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Ciudad</label>
                <input type="text" formControlName="city" placeholder="Ej. Santa Cruz de la Sierra" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
              </div>
            </div>

            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Dirección de entrega</label>
              <textarea formControlName="address" rows="2" placeholder="Calle, número, zona, referencias..." class="glass-input w-full text-xs px-3 py-2.5 rounded-xl"></textarea>
            </div>

            <div class="pt-2 flex justify-end">
              <button
                type="submit"
                [disabled]="savingProfile() || profileForm.invalid"
                class="px-6 py-2.5 rounded-xl bg-sky-700 hover:bg-sky-800 text-white text-xs font-bold shadow-sm transition-colors disabled:opacity-50">
                {{ savingProfile() ? 'Guardando...' : 'Guardar cambios' }}
              </button>
            </div>
          </form>
        </div>

        <!-- Cambio de contraseña -->
        <div class="glass-card rounded-2xl p-6 sm:p-8 space-y-5">
          <div class="border-b border-slate-200/70 dark:border-slate-700/70 pb-3">
            <h2 class="text-base font-bold text-slate-900 dark:text-white">Seguridad</h2>
            <p class="text-xs text-slate-500 dark:text-slate-400">Actualiza tu contraseña de acceso.</p>
          </div>

          @if (securitySuccess()) {
            <div class="p-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-800 dark:text-emerald-200 text-xs font-semibold">
              {{ securitySuccess() }}
            </div>
          }
          @if (securityError()) {
            <div class="p-3 rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 text-rose-800 dark:text-rose-200 text-xs font-semibold">
              {{ securityError() }}
            </div>
          }

          <form [formGroup]="securityForm" (ngSubmit)="changePassword()" class="grid grid-cols-1 sm:grid-cols-3 gap-4 items-end">
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Contraseña actual</label>
              <input type="password" formControlName="currentPassword" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Nueva contraseña</label>
              <input type="password" formControlName="newPassword" placeholder="Mín. 8, A-Z, a-z, 0-9" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
            </div>
            <div>
              <label class="block text-xs font-semibold text-slate-700 dark:text-slate-200 mb-1">Confirmar nueva</label>
              <input type="password" formControlName="confirmPassword" class="glass-input w-full text-xs px-3 py-2.5 rounded-xl" />
            </div>
            <div class="sm:col-span-3 flex justify-end">
              <button
                type="submit"
                [disabled]="savingSecurity() || securityForm.invalid"
                class="px-5 py-2 rounded-xl border border-slate-300 dark:border-slate-600 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-bold disabled:opacity-50">
                {{ savingSecurity() ? 'Actualizando...' : 'Actualizar contraseña' }}
              </button>
            </div>
          </form>
        </div>
      }
    </div>
  `,
})
export class ClientProfileComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  protected readonly auth = inject(AuthService);

  protected readonly loading = signal(true);
  protected readonly savingProfile = signal(false);
  protected readonly savingSecurity = signal(false);
  protected readonly profileSuccess = signal<string | null>(null);
  protected readonly profileError = signal<string | null>(null);
  protected readonly securitySuccess = signal<string | null>(null);
  protected readonly securityError = signal<string | null>(null);

  protected readonly originalAvatarUrl = signal<string | null>(null);
  protected readonly avatarPreviewUrl = signal<string | null>(null);
  protected readonly selectedAvatarFile = signal<File | null>(null);

  protected readonly profileForm = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    phone: ['', [Validators.maxLength(40)]],
    documentId: ['', [Validators.maxLength(40)]],
    city: ['', [Validators.maxLength(100)]],
    address: ['', [Validators.maxLength(500)]],
  });

  protected readonly securityForm = this.fb.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.pattern(PASSWORD_COMPLEXITY_PATTERN)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator }
  );

  ngOnInit(): void {
    this.userService.getMyProfile().subscribe({
      next: profile => {
        this.loading.set(false);
        this.profileForm.patchValue({
          firstName: profile.firstName || '',
          lastName: profile.lastName || '',
          email: profile.email || '',
          phone: profile.phone || '',
          documentId: profile.documentId || '',
          city: profile.city || '',
          address: profile.address || '',
        });
        this.originalAvatarUrl.set(profile.avatarUrl || null);
        this.avatarPreviewUrl.set(profile.avatarUrl || null);
        this.auth.updateCurrentUserProfilePatch({
          fullName: profile.fullName,
          email: profile.email,
          avatarUrl: profile.avatarUrl || undefined,
          phone: profile.phone || undefined,
          address: profile.address || undefined,
          city: profile.city || undefined,
          documentId: profile.documentId || undefined,
        });
      },
      error: () => {
        this.loading.set(false);
        this.profileError.set('No se pudo cargar tu perfil.');
      },
    });
  }

  protected initials(): string {
    const fn = (this.profileForm.value.firstName || this.auth.currentUser()?.username || 'C').trim();
    return fn.charAt(0).toUpperCase();
  }

  protected resolveAvatar(url: string | null): string {
    if (!url) return '';
    if (url.startsWith('blob:') || url.startsWith('data:')) return url;
    return resolveMediaUrl(url);
  }

  protected onAvatarSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      this.profileError.set('Formato de imagen no válido. Usa JPG, PNG o WEBP.');
      return;
    }
    if (file.size > 25 * 1024 * 1024) {
      this.profileError.set('La imagen supera el límite máximo de 25 MB.');
      return;
    }
    this.profileError.set(null);
    this.selectedAvatarFile.set(file);
    this.avatarPreviewUrl.set(URL.createObjectURL(file));
  }

  protected discardAvatarSelection(): void {
    this.selectedAvatarFile.set(null);
    this.avatarPreviewUrl.set(this.originalAvatarUrl());
  }

  protected saveProfile(): void {
    if (this.profileForm.invalid) return;
    this.savingProfile.set(true);
    this.profileSuccess.set(null);
    this.profileError.set(null);

    const v = this.profileForm.getRawValue();
    const avatarFile = this.selectedAvatarFile();

    const updateDetails = (uploadedAvatarUrl?: string | null) => {
      this.userService.updateMyProfile({
        firstName: v.firstName?.trim() || '',
        lastName: v.lastName?.trim() || '',
        email: v.email?.trim().toLowerCase() || '',
        phone: v.phone?.trim() || null,
        documentId: v.documentId?.trim() || null,
        city: v.city?.trim() || null,
        address: v.address?.trim() || null,
      }).subscribe({
        next: updated => {
          this.savingProfile.set(false);
          const finalAvatar = uploadedAvatarUrl ?? updated.avatarUrl ?? this.originalAvatarUrl();
          this.originalAvatarUrl.set(finalAvatar || null);
          this.avatarPreviewUrl.set(finalAvatar || null);
          this.selectedAvatarFile.set(null);
          this.auth.updateCurrentUserProfilePatch({
            fullName: updated.fullName,
            email: updated.email,
            avatarUrl: finalAvatar || undefined,
            phone: updated.phone || undefined,
            documentId: updated.documentId || undefined,
            city: updated.city || undefined,
            address: updated.address || undefined,
          });
          this.profileSuccess.set('Perfil actualizado correctamente.');
        },
        error: err => {
          this.savingProfile.set(false);
          this.profileError.set(err?.error?.error?.message || 'Error al guardar los datos del perfil.');
        },
      });
    };

    if (avatarFile) {
      this.userService.uploadMyAvatar(avatarFile).subscribe({
        next: res => updateDetails(res.avatarUrl || null),
        error: err => {
          this.savingProfile.set(false);
          this.profileError.set(err?.error?.error?.message || 'Error al subir la foto de perfil.');
        },
      });
    } else {
      updateDetails();
    }
  }

  protected changePassword(): void {
    if (this.securityForm.invalid) return;
    this.savingSecurity.set(true);
    this.securitySuccess.set(null);
    this.securityError.set(null);

    const v = this.securityForm.getRawValue();
    this.userService.changeMyPassword({
      currentPassword: v.currentPassword!,
      newPassword: v.newPassword!,
    }).subscribe({
      next: () => {
        this.savingSecurity.set(false);
        this.securityForm.reset();
        this.securitySuccess.set('Contraseña actualizada correctamente.');
      },
      error: err => {
        this.savingSecurity.set(false);
        this.securityError.set(err?.error?.error?.message || 'No se pudo actualizar la contraseña.');
      },
    });
  }
}
