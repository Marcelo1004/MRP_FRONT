import { Component, EventEmitter, HostListener, inject, OnInit, Output, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../auth/auth.service';
import { UserResponseDTO, UserRole } from '../../../models/user.models';
import { PASSWORD_COMPLEXITY_PATTERN, ROLE_OPTIONS } from '../users-list/users-list.component';

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
  const newPassword = control.get('newPassword')?.value;
  const confirmPassword = control.get('confirmPassword')?.value;
  if (!newPassword || !confirmPassword) {
    return null;
  }
  return newPassword === confirmPassword ? null : { passwordMismatch: true };
}

@Component({
  selector: 'app-profile-modal',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './profile-modal.component.html',
})
export class ProfileModalComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly userService = inject(UserService);
  private readonly authService = inject(AuthService);

  @Output() closeModal = new EventEmitter<void>();

  // Tab state
  protected readonly activeTab = signal<'profile' | 'security'>('profile');

  // Loading & feedback states
  protected readonly loading = signal(true);
  protected readonly savingProfile = signal(false);
  protected readonly savingSecurity = signal(false);
  protected readonly profileSuccess = signal<string | null>(null);
  protected readonly profileError = signal<string | null>(null);
  protected readonly securitySuccess = signal<string | null>(null);
  protected readonly securityError = signal<string | null>(null);

  // Password visibility
  protected readonly showCurrentPass = signal(false);
  protected readonly showNewPass = signal(false);
  protected readonly showConfirmPass = signal(false);

  // User details
  protected readonly currentUserData = signal<UserResponseDTO | null>(null);

  protected profileForm: FormGroup = this.fb.group({
    username: [{ value: '', disabled: true }],
    roleLabel: [{ value: '', disabled: true }],
    fullName: ['', [Validators.required, Validators.minLength(2)]],
    email: ['', [Validators.required, Validators.email]],
  });

  protected securityForm: FormGroup = this.fb.group(
    {
      currentPassword: ['', [Validators.required]],
      newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(PASSWORD_COMPLEXITY_PATTERN)]],
      confirmPassword: ['', [Validators.required]],
    },
    { validators: passwordMatchValidator }
  );

  @HostListener('document:keydown.escape')
  onEscape(): void {
    this.close();
  }

  ngOnInit(): void {
    this.loadProfile();
  }

  protected setTab(tab: 'profile' | 'security'): void {
    this.activeTab.set(tab);
    this.profileError.set(null);
    this.securityError.set(null);
  }

  protected loadProfile(): void {
    this.loading.set(true);
    this.profileError.set(null);

    this.userService.getMyProfile().subscribe({
      next: (user) => {
        this.currentUserData.set(user);
        this.profileForm.patchValue({
          username: user.username,
          roleLabel: this.getRoleLabel(user.role),
          fullName: user.fullName,
          email: user.email,
        });
        this.loading.set(false);
      },
      error: (err) => {
        this.profileError.set(err?.error?.message ?? 'No se pudo cargar la información del perfil.');
        this.loading.set(false);
      },
    });
  }

  protected submitProfile(): void {
    if (this.profileForm.invalid) {
      this.profileForm.markAllAsTouched();
      return;
    }

    this.savingProfile.set(true);
    this.profileSuccess.set(null);
    this.profileError.set(null);

    const { fullName, email } = this.profileForm.getRawValue();

    this.userService.updateMyProfile({ fullName, email }).subscribe({
      next: (updated) => {
        this.currentUserData.set(updated);
        this.authService.updateCurrentUserProfile(updated.fullName, updated.email);
        this.profileSuccess.set('Perfil actualizado exitosamente.');
        this.savingProfile.set(false);
      },
      error: (err) => {
        this.profileError.set(err?.error?.message ?? 'Ocurrió un error al actualizar el perfil.');
        this.savingProfile.set(false);
      },
    });
  }

  protected submitSecurity(): void {
    if (this.securityForm.invalid) {
      this.securityForm.markAllAsTouched();
      return;
    }

    this.savingSecurity.set(true);
    this.securitySuccess.set(null);
    this.securityError.set(null);

    const { currentPassword, newPassword } = this.securityForm.getRawValue();

    this.userService.changeMyPassword({ currentPassword, newPassword }).subscribe({
      next: () => {
        this.securitySuccess.set('Contraseña modificada exitosamente.');
        this.securityForm.reset();
        this.savingSecurity.set(false);
      },
      error: (err) => {
        this.securityError.set(err?.error?.message ?? 'Ocurrió un error al cambiar la contraseña.');
        this.savingSecurity.set(false);
      },
    });
  }

  protected close(): void {
    this.closeModal.emit();
  }

  protected getRoleLabel(role: UserRole): string {
    const found = ROLE_OPTIONS.find((r) => r.value === role);
    return found ? found.label : role;
  }

  protected getRoleBadgeClass(role?: UserRole): string {
    if (!role) return 'bg-slate-100 text-slate-700 border border-slate-200';
    const found = ROLE_OPTIONS.find((r) => r.value === role);
    return found ? found.badgeClass : 'bg-slate-100 text-slate-700 border border-slate-200';
  }

  // Password criteria helper
  protected get hasMinLength(): boolean {
    const val = this.securityForm.get('newPassword')?.value || '';
    return val.length >= 8;
  }

  protected get hasUppercase(): boolean {
    const val = this.securityForm.get('newPassword')?.value || '';
    return /[A-Z]/.test(val);
  }

  protected get hasLowercase(): boolean {
    const val = this.securityForm.get('newPassword')?.value || '';
    return /[a-z]/.test(val);
  }

  protected get hasNumber(): boolean {
    const val = this.securityForm.get('newPassword')?.value || '';
    return /\d/.test(val);
  }

  protected get hasSpecial(): boolean {
    const val = this.securityForm.get('newPassword')?.value || '';
    return /[^a-zA-Z0-9]/.test(val);
  }
}
