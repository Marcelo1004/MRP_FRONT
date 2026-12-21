import { Component, inject, OnInit, signal, computed, effect, untracked } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AbstractControl, FormBuilder, FormGroup, ReactiveFormsModule, ValidationErrors, Validators, FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';
import { UserService } from '../../../core/services/user.service';
import { AuthService } from '../../../auth/auth.service';
import { TenantService } from '../../../core/services/tenant.service';
import { UserResponseDTO } from '../../../models/user.models';
import { StoreMembershipItemDTO } from '../../../models/auth.models';
import { ToastService } from '../../../shared/toast/toast.service';
import { PlanEntitlementService } from '../../../core/services/plan-entitlement.service';
import { ThemeService, UserPreferences, DEFAULT_PREFERENCES, CURATED_PALETTES, CuratedPalette, OFFLINE_FONT_STACKS } from '../../../core/services/theme.service';
import { BusinessImageService } from '../../../core/services/business-image.service';
import { ImageCropperModalComponent } from '../../../shared/image-cropper/image-cropper-modal.component';
import { resolveMediaUrl } from '../../../core/utils/media.utils';
import { DEFAULT_AVATARS, DEFAULT_BANNERS, BUSINESS_CATEGORIES, getRandomDefaultAvatar, getRandomDefaultBanner } from '../../../core/utils/store-presets';

const PASSWORD_COMPLEXITY_PATTERN = /^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/;

function passwordMatchValidator(control: AbstractControl): ValidationErrors | null {
 const newPassword = control.get('newPassword')?.value;
 const confirmPassword = control.get('confirmPassword')?.value;
 if (!newPassword || !confirmPassword) {
 return null;
 }
 return newPassword === confirmPassword ? null : { passwordMismatch: true };
}

export const FONT_FAMILIES = ['Inter', 'Roboto', 'Poppins', 'Outfit'];

@Component({
 selector: 'app-profile',
 standalone: true,
 imports: [CommonModule, ReactiveFormsModule, FormsModule, ImageCropperModalComponent],
 template: `
 <div class="max-w-5xl mx-auto space-y-6">
 <!-- Breadcrumb & Page Header -->
 <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 pb-4 border-b border-slate-200">
 <div>
 <span class="text-xs font-bold uppercase tracking-wider text-sky-800 mb-1 inline-block">Cuenta de Usuario</span>
 <h1 class="text-2xl sm:text-3xl font-extrabold text-slate-900 tracking-tight">Mi Perfil</h1>
 <p class="text-xs sm:text-sm text-slate-600 mt-0.5">
 Información personal global, credenciales de seguridad, gestión de tiendas y personalización visual.
 </p>
 </div>

 <!-- User Summary Pill -->
 <div class="flex items-center gap-3 glass-card px-4 py-2.5 rounded-2xl self-start sm:self-auto">
 <div class="w-10 h-10 rounded-xl bg-gradient-to-tr from-sky-800 to-sky-600 text-white font-bold flex items-center justify-center text-sm shadow-sm">
 {{ userInitials() }}
 </div>
 <div class="min-w-0">
 <span class="text-xs font-bold text-slate-900 block truncate">{{ currentUserData()?.fullName || currentUserData()?.username || 'Usuario' }}</span>
 <span class="text-[11px] text-slate-500 font-mono block truncate">{{ currentUserData()?.email }}</span>
 </div>
 </div>
 </div>

 <!-- Navigation Tabs (4 Pestañas Requeridas) -->
 <div class="flex items-center gap-2 border-b border-slate-200 overflow-x-auto pb-px">
 <button
 type="button"
 (click)="setTab('profile')"
 [class]="activeTab() === 'profile'
 ? 'px-4 py-2.5 text-xs font-bold text-sky-800 border-b-2 border-sky-800 bg-white rounded-t-xl transition-all flex items-center gap-2'
 : 'px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl transition-all flex items-center gap-2'">
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
 </svg>
 <span>Información personal</span>
 </button>

 <button
 type="button"
 (click)="setTab('security')"
 [class]="activeTab() === 'security'
 ? 'px-4 py-2.5 text-xs font-bold text-sky-800 border-b-2 border-sky-800 bg-white rounded-t-xl transition-all flex items-center gap-2'
 : 'px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl transition-all flex items-center gap-2'">
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
 </svg>
 <span>Seguridad</span>
 </button>

 <button
 type="button"
 (click)="setTab('tiendas')"
 [class]="activeTab() === 'tiendas'
 ? 'px-4 py-2.5 text-xs font-bold text-sky-800 border-b-2 border-sky-800 bg-white rounded-t-xl transition-all flex items-center gap-2'
 : 'px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl transition-all flex items-center gap-2'">
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.651V9.35m0 0a3.001 3.001 0 003.75-.614A2.993 2.993 0 009 9.35c.983-.005 1.884-.482 2.434-1.282.55.8 1.451 1.277 2.434 1.282.983-.005 1.884-.482 2.434-1.282.55.8 1.451 1.277 2.434 1.282A3.001 3.001 0 0021.64 9.35" />
 </svg>
 <span>Mis tiendas</span>
 <span class="px-1.5 py-0.2 rounded-full bg-slate-100 text-slate-700 text-[10px] font-bold">{{ auth.availableStores().length }}</span>
 </button>

 <button
 type="button"
 (click)="setTab('apariencia')"
 [class]="activeTab() === 'apariencia'
 ? 'px-4 py-2.5 text-xs font-bold text-sky-800 border-b-2 border-sky-800 bg-white rounded-t-xl transition-all flex items-center gap-2'
 : 'px-4 py-2.5 text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-t-xl transition-all flex items-center gap-2'">
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="1.8" d="M7 21a4 4 0 01-4-4V5a2 2 0 012-2h4a2 2 0 012 2v12a4 4 0 01-4 4zm0 0h12a2 2 0 002-2v-4a2 2 0 00-2-2h-2.343M11 7.343l1.657-1.657a2 2 0 012.828 0l2.829 2.829a2 2 0 010 2.828l-8.486 8.485M7 17h.01" />
 </svg>
 <span>Apariencia y Personalización</span>
 </button>
 </div>

 <!-- Loading State -->
 @if (loading()) {
 <div class="glass-card p-12 rounded-3xl text-center text-slate-500">
 <div class="animate-spin rounded-full h-8 w-8 border-2 border-sky-800 border-t-transparent mx-auto mb-3"></div>
 <p class="text-xs font-medium">Cargando información del perfil...</p>
 </div>
 } @else {

 <!-- TAB 1: INFORMACIÓN PERSONAL -->
 @if (activeTab() === 'profile') {
 <div class="glass-card p-6 sm:p-8 rounded-3xl space-y-6">
 <div class="border-b border-slate-100 pb-4">
 <h2 class="text-lg font-bold text-slate-900 tracking-tight">Datos Personales</h2>
 <p class="text-xs text-slate-500 mt-0.5">
 Estos datos corresponden a tu cuenta individual como persona y son independientes de las tiendas que administras.
 </p>
 </div>

 @if (profileSuccess()) {
 <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
 <svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
 </svg>
 <span>{{ profileSuccess() }}</span>
 </div>
 }

 @if (profileError()) {
 <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
 <svg class="w-4 h-4 text-rose-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
 </svg>
 <span>{{ profileError() }}</span>
 </div>
 }

 <form [formGroup]="profileForm" (ngSubmit)="submitProfile()" class="space-y-4 max-w-xl">
 <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
 <!-- Username (Inmutable) -->
 <div class="sm:col-span-2">
 <label class="block text-xs font-bold text-slate-700 mb-1">Nombre de Usuario (Identificador)</label>
 <input
 type="text"
 formControlName="username"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-slate-500 font-mono cursor-not-allowed" />
 <p class="text-[10px] text-slate-400 mt-1">El nombre de usuario no puede ser modificado una vez registrado.</p>
 </div>

 <!-- Nombre -->
 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Nombre</label>
 <input
 type="text"
 formControlName="firstName"
 placeholder="Ej: Kevin"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <!-- Apellido -->
 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Apellido</label>
 <input
 type="text"
 formControlName="lastName"
 placeholder="Ej: Justiniano"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <!-- Email -->
 <div class="sm:col-span-2">
 <label class="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico *</label>
 <input
 type="email"
 formControlName="email"
 placeholder="usuario@correo.com"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 @if (profileForm.get('email')?.invalid && profileForm.get('email')?.touched) {
 <p class="text-[11px] text-rose-500 mt-1">Ingrese un correo electrónico válido.</p>
 }
 </div>

 <!-- Fecha de creación de la cuenta -->
 <div class="sm:col-span-2 pt-2 border-t border-slate-100 flex items-center justify-between text-xs text-slate-500">
 <span>Cuenta registrada el:</span>
 <span class="font-medium text-slate-700 font-mono">
 {{ currentUserData()?.createdAt ? (currentUserData()?.createdAt | date:'mediumDate') : 'Fecha no registrada' }}
 </span>
 </div>
 </div>

 <div class="pt-4 flex justify-end">
 <button
 type="submit"
 [disabled]="savingProfile() || profileForm.invalid"
 class="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-800 hover:bg-sky-900 transition-colors shadow-sm disabled:opacity-50">
 {{ savingProfile() ? 'Guardando cambios...' : 'Guardar Información Personal' }}
 </button>
 </div>
 </form>
 </div>
 }

 <!-- TAB 2: SEGURIDAD (CAMBIO DE CONTRASEÑA) -->
 @if (activeTab() === 'security') {
 <div class="glass-card p-6 sm:p-8 rounded-3xl space-y-6">
 <div class="border-b border-slate-100 pb-4">
 <h2 class="text-lg font-bold text-slate-900 tracking-tight">Seguridad y Credenciales</h2>
 <p class="text-xs text-slate-500 mt-0.5">
 Actualiza tu contraseña periódicamente para proteger tu acceso a la plataforma.
 </p>
 </div>

 @if (securitySuccess()) {
 <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
 <svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
 </svg>
 <span>{{ securitySuccess() }}</span>
 </div>
 }

 @if (securityError()) {
 <div class="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs font-semibold flex items-center gap-2">
 <svg class="w-4 h-4 text-rose-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
 </svg>
 <span>{{ securityError() }}</span>
 </div>
 }

 <form [formGroup]="securityForm" (ngSubmit)="submitSecurity()" class="space-y-4 max-w-lg">
 <!-- Contraseña actual -->
 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Contraseña Actual *</label>
 <div class="relative">
 <input
 [type]="showCurrentPass() ? 'text' : 'password'"
 formControlName="currentPassword"
 placeholder="••••••••"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 pr-10" />
 <button
 type="button"
 (click)="showCurrentPass.set(!showCurrentPass())"
 class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-medium">
 {{ showCurrentPass() ? 'Ocultar' : 'Ver' }}
 </button>
 </div>
 </div>

 <!-- Nueva contraseña -->
 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Nueva Contraseña *</label>
 <div class="relative">
 <input
 [type]="showNewPass() ? 'text' : 'password'"
 formControlName="newPassword"
 placeholder="Mínimo 8 caracteres, mayúscula, minúscula y número"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 pr-10" />
 <button
 type="button"
 (click)="showNewPass.set(!showNewPass())"
 class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-medium">
 {{ showNewPass() ? 'Ocultar' : 'Ver' }}
 </button>
 </div>
 @if (securityForm.get('newPassword')?.invalid && securityForm.get('newPassword')?.touched) {
 <p class="text-[11px] text-rose-500 mt-1">
 La contraseña debe tener al menos 8 caracteres, una mayúscula, una minúscula y un número.
 </p>
 }
 </div>

 <!-- Confirmar nueva contraseña -->
 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Confirmar Nueva Contraseña *</label>
 <div class="relative">
 <input
 [type]="showConfirmPass() ? 'text' : 'password'"
 formControlName="confirmPassword"
 placeholder="Repita la nueva contraseña"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600 pr-10" />
 <button
 type="button"
 (click)="showConfirmPass.set(!showConfirmPass())"
 class="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 text-xs font-medium">
 {{ showConfirmPass() ? 'Ocultar' : 'Ver' }}
 </button>
 </div>
 @if (securityForm.hasError('passwordMismatch') && securityForm.get('confirmPassword')?.touched) {
 <p class="text-[11px] text-rose-500 mt-1">Las contraseñas no coinciden.</p>
 }
 </div>

 <div class="pt-4 flex justify-end">
 <button
 type="submit"
 [disabled]="savingSecurity() || securityForm.invalid"
 class="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-800 hover:bg-sky-900 transition-colors shadow-sm disabled:opacity-50">
 {{ savingSecurity() ? 'Actualizando contraseña...' : 'Cambiar Contraseña' }}
 </button>
 </div>
 </form>
 </div>
 }

 <!-- TAB 3: MIS TIENDAS -->
 @if (activeTab() === 'tiendas') {
 <div class="glass-card p-6 sm:p-8 rounded-3xl space-y-6">
 <div class="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 border-b border-slate-100 pb-4">
 <div>
 <h2 class="text-lg font-bold text-slate-900 tracking-tight">Mis Tiendas / Empresas</h2>
 <p class="text-xs text-slate-500 mt-0.5">
 Organizaciones vinculadas a tu cuenta. Cada tienda opera con su propio catálogo, inventario, plan y configuración de manera aislada.
 </p>
 </div>
 <button
 type="button"
 (click)="openNewStoreModal()"
 class="px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-800 hover:bg-sky-900 transition-colors shadow-sm flex items-center gap-1.5 self-start sm:self-auto">
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4.5v15m7.5-7.5h-15" />
 </svg>
 <span>+ Registrar Nueva Tienda</span>
 </button>
 </div>

 <!-- Stores Cards Grid con Banner y Logo Backdrop Completo -->
 <div class="grid grid-cols-1 md:grid-cols-2 gap-5">
 @for (st of auth.availableStores(); track st.organizationId) {
 <div
 (click)="st.organizationId !== auth.currentStore()?.organizationId ? switchStore(st) : null"
 class="relative overflow-hidden rounded-2xl border transition-all duration-200 group flex flex-col justify-between min-h-[175px] shadow-sm hover:shadow-md cursor-pointer"
 [class.border-sky-500]="st.organizationId === auth.currentStore()?.organizationId"
 [class.ring-2]="st.organizationId === auth.currentStore()?.organizationId"
 [class.ring-sky-500]="st.organizationId === auth.currentStore()?.organizationId"
 [class.border-slate-700]="st.organizationId !== auth.currentStore()?.organizationId">
 
 <!-- Backdrop Banner with directional gradient overlay -->
 <div class="absolute inset-0 z-0 bg-slate-900">
 @if (st.bannerUrl) {
 <img [src]="resolveMediaUrl(st.bannerUrl)" class="w-full h-full object-cover opacity-40 group-hover:scale-105 group-hover:opacity-50 transition-all duration-300" [alt]="st.organizationName" />
 } @else {
 <div class="w-full h-full bg-gradient-to-br from-slate-900 via-sky-950 to-slate-900 opacity-90"></div>
 }
 <div class="absolute inset-0 bg-gradient-to-t from-slate-950 via-slate-950/70 to-slate-900/30"></div>
 </div>

 <!-- Card Content Superposed -->
 <div class="relative z-10 p-5 flex flex-col justify-between h-full">
 <div class="flex items-start justify-between gap-3">
 <div class="flex items-center gap-3">
 <div class="w-13 h-13 sm:w-14 sm:h-14 rounded-2xl glass-card backdrop-blur-sm p-1 shadow-lg border border-white/80 shrink-0 flex items-center justify-center overflow-hidden">
 @if (st.logoUrl) {
 <img [src]="resolveMediaUrl(st.logoUrl)" [alt]="st.organizationName" class="w-full h-full object-contain rounded-xl" />
 } @else {
 <div class="w-full h-full rounded-xl bg-gradient-to-br from-sky-600 to-sky-800 text-white font-extrabold text-lg flex items-center justify-center">
 {{ (st.organizationName || 'T').charAt(0).toUpperCase() }}
 </div>
 }
 </div>
 <div class="min-w-0">
 <h3 class="text-sm sm:text-base font-extrabold text-white truncate drop-shadow-sm group-hover:text-sky-300 transition-colors">
 {{ st.organizationName }}
 </h3>
 <p class="text-[11px] text-slate-300 font-mono truncate">
 {{ st.organizationCode }} • {{ st.roleName || st.userRole }}
 </p>
 </div>
 </div>

 <div class="flex flex-col items-end gap-1.5 shrink-0">
 @if (st.planCode) {
 <span class="text-[10px] px-2 py-0.5 rounded-full font-bold uppercase tracking-wider bg-white/10 backdrop-blur-md text-sky-200 border border-white/20">
 {{ st.planCode }}
 </span>
 }
 @if (st.organizationId === auth.currentStore()?.organizationId) {
 <span class="text-[10px] px-2.5 py-0.5 rounded-full font-bold bg-emerald-500 text-white shadow-sm flex items-center gap-1">
 <span class="w-1.5 h-1.5 rounded-full bg-white animate-pulse"></span>
 Activa
 </span>
 }
 </div>
 </div>

 <div class="pt-4 flex items-center justify-between text-xs border-t border-white/10 mt-3">
 <div class="flex items-center gap-2">
 <span class="text-[11px] text-slate-300 flex items-center gap-1.5">
 <span class="w-2 h-2 rounded-full bg-emerald-400"></span>
 Operativa
 </span>
 <button
 type="button"
 (click)="openEditStoreIdentityModal(st, $event)"
 class="px-2 py-0.5 rounded-lg text-[10px] font-bold text-sky-200 bg-white/10 hover:bg-white/20 hover:text-white border border-white/15 transition-all flex items-center gap-1"
 title="Editar logotipo y portada de esta tienda">
 <svg class="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
 </svg>
 <span>Identidad</span>
 </button>
 </div>

 @if (st.organizationId === auth.currentStore()?.organizationId) {
 <span class="text-xs font-bold text-sky-400 flex items-center gap-1">
 <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2.5" d="M5 13l4 4L19 7" />
 </svg>
 Tienda en uso
 </span>
 } @else {
 <span class="text-xs font-bold text-sky-300 group-hover:translate-x-0.5 transition-transform flex items-center gap-1">
 Administrar tienda →
 </span>
 }
 </div>
 </div>
 </div>
 }
 </div>

 <!-- Criterios de Publicación en el Directorio SaaS (/negocios) -->
 <div class="p-5 rounded-2xl glass-subcard space-y-3">
 <div class="flex items-center gap-2">
 <svg class="w-5 h-5 text-sky-800" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
 <path stroke-linecap="round" stroke-linejoin="round" d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <h3 class="text-xs font-bold text-slate-900 uppercase tracking-wider">Criterios de Publicación en el Directorio SaaS (/negocios)</h3>
 </div>
 <p class="text-xs text-slate-600 leading-relaxed">
 Para que una empresa aparezca listada en el directorio comercial público, las reglas del backend exigen estrictamente el cumplimiento simultáneo de 5 condiciones SaaS:
 </p>
 <div class="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-2.5 pt-1 text-xs">
 <div class="p-2.5 rounded-xl glass-card flex items-start gap-2 ">
 <span class="text-emerald-600 font-bold">✓</span>
 <div>
 <span class="font-bold text-slate-800 block">1. Organización Activa</span>
 <span class="text-[11px] text-slate-500">Estado operativo activo (isActive = true).</span>
 </div>
 </div>
 <div class="p-2.5 rounded-xl glass-card flex items-start gap-2 ">
 <span class="text-emerald-600 font-bold">✓</span>
 <div>
 <span class="font-bold text-slate-800 block">2. Suscripción Vigente</span>
 <span class="text-[11px] text-slate-500">Plan vigente sin mora ni suspensión (ACTIVE).</span>
 </div>
 </div>
 <div class="p-2.5 rounded-xl glass-card flex items-start gap-2 ">
 <span class="text-emerald-600 font-bold">✓</span>
 <div>
 <span class="font-bold text-slate-800 block">3. Límites en Cumplimiento</span>
 <span class="text-[11px] text-slate-500">Sin restricciones por límites (COMPLIANT).</span>
 </div>
 </div>
 <div class="p-2.5 rounded-xl glass-card flex items-start gap-2 ">
 <span class="text-sky-600 font-bold">ℹ</span>
 <div>
 <span class="font-bold text-slate-800 block">4. Catálogo Habilitado</span>
 <span class="text-[11px] text-slate-500">publicCatalogEnabled activado para la tienda.</span>
 </div>
 </div>
 <div class="p-2.5 rounded-xl glass-card flex items-start gap-2 ">
 <span class="text-amber-600 font-bold">⏱</span>
 <div>
 <span class="font-bold text-slate-800 block">5. Moderación Aprobada</span>
 <span class="text-[11px] text-slate-500">Perfil público aprobado por moderación (APPROVED).</span>
 </div>
 </div>
 </div>
 </div>
 </div>
 }

 <!-- TAB 4: APARIENCIA Y PERSONALIZACIÓN -->
 @if (activeTab() === 'apariencia') {
 <div
 class="p-6 sm:p-8 rounded-3xl border shadow-sm space-y-8 transition-colors duration-200"
 [style.background-color]="themeService.appSurface()"
 [style.border-color]="themeService.appBorder()"
 [style.color]="themeService.appText()">
 <div class="border-b border-slate-100 pb-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
 <div>
 <h2 class="text-lg font-bold text-slate-900 tracking-tight">
 Apariencia para: <span class="text-sky-800">{{ auth.currentStore()?.organizationName || 'Mi Tienda' }}</span>
 </h2>
 <p class="text-xs text-slate-500 mt-0.5">
 Personaliza el tema, paleta de interacción, tipografía y densidad para esta tienda. Tus preferencias son exclusivas de tu usuario en esta empresa y no interfieren con la configuración de otros usuarios.
 </p>
 </div>
 <div class="shrink-0 px-3 py-1 rounded-xl bg-sky-50 border border-sky-200 text-[11px] font-bold text-sky-800 flex items-center gap-1.5 self-start sm:self-auto">
 <span class="w-2 h-2 rounded-full bg-sky-600 animate-pulse"></span>
 <span>Tienda activa</span>
 </div>
 </div>

 <!-- Feedback -->
 @if (appearanceSuccess()) {
 <div class="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold flex items-center gap-2">
 <svg class="w-4 h-4 text-emerald-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
 </svg>
 <span>{{ appearanceSuccess() }}</span>
 </div>
 }

 @if (hasUnsavedAppearanceChanges()) {
 <div class="p-3.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs font-medium flex items-center justify-between gap-3">
 <div class="flex items-center gap-2">
 <span class="w-2.5 h-2.5 rounded-full bg-amber-500 animate-pulse"></span>
 <span>Modificaciones en vista previa no guardadas todavía. Haz clic en "Guardar Preferencias" para aplicarlas a tu sesión.</span>
 </div>
 <button
 type="button"
 (click)="discardAppearanceChanges()"
 class="text-xs font-bold text-amber-800 hover:text-amber-950 underline shrink-0">
 Descartar
 </button>
 </div>
 }

 <div class="space-y-6 page-enter">
 <!-- 1. Tema de Interfaz (Claro / Oscuro / Sistema) -->
 <div class="space-y-2">
 <label class="block text-xs font-bold text-slate-800">Modo de Visualización</label>
 <div class="grid grid-cols-3 gap-3 max-w-md">
 <button
 type="button"
 (click)="updateThemeMode('light')"
 [style.borderColor]="draftPrefs().theme === 'light' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().theme === 'light' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().theme === 'light'"
 [class.bg-sky-50]="draftPrefs().theme === 'light'"
 class="p-3.5 rounded-2xl border border-slate-200 flex flex-col items-center gap-2 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().theme === 'light') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <svg class="w-5 h-5 text-amber-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 3v1m0 16v1m9-9h-1M4 12H3m15.364 6.364l-.707-.707M6.343 6.343l-.707-.707m12.728 0l-.707.707M6.343 17.657l-.707.707M16 12a4 4 0 11-8 0 4 4 0 018 0z" />
 </svg>
 <span class="text-xs font-bold text-slate-900">Claro</span>
 </button>

 <button
 type="button"
 (click)="updateThemeMode('dark')"
 [style.borderColor]="draftPrefs().theme === 'dark' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().theme === 'dark' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().theme === 'dark'"
 [class.bg-sky-50]="draftPrefs().theme === 'dark'"
 class="p-3.5 rounded-2xl border border-slate-200 flex flex-col items-center gap-2 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().theme === 'dark') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <svg class="w-5 h-5 text-slate-700" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.354 15.354A9 9 0 018.646 3.646 9.003 9.003 0 0012 21a9.003 9.003 0 008.354-5.646z" />
 </svg>
 <span class="text-xs font-bold text-slate-900">Oscuro</span>
 </button>

 <button
 type="button"
 (click)="updateThemeMode('system')"
 [style.borderColor]="draftPrefs().theme === 'system' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().theme === 'system' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().theme === 'system'"
 [class.bg-sky-50]="draftPrefs().theme === 'system'"
 class="p-3.5 rounded-2xl border border-slate-200 flex flex-col items-center gap-2 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().theme === 'system') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <svg class="w-5 h-5 text-slate-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9.75 17L9 20l-1 1h8l-1-1-.75-3M3 13h18M5 17h14a2 2 0 002-2V5a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
 </svg>
 <span class="text-xs font-bold text-slate-900">Sistema</span>
 </button>
 </div>
 </div>

 <!-- 2. Paleta de Interacción Curada (6 Opciones Coherentes) -->
 <div class="space-y-2">
 <div class="flex items-center justify-between">
 <label class="block text-xs font-bold text-slate-800">Paleta de Interacción y Marca (Curada)</label>
 <span class="text-[11px] text-slate-500">Contraste optimizado y preservación de estados</span>
 </div>
 <div class="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-6 gap-3">
 @for (pal of curatedPalettes; track pal.code) {
 <button
 type="button"
 (click)="selectPalette(pal)"
 [style.borderColor]="(draftPrefs().accentPalette === pal.code || draftPrefs().primaryColor.toLowerCase() === pal.hex.toLowerCase()) ? pal.hex : ''"
 [style.boxShadow]="(draftPrefs().accentPalette === pal.code || draftPrefs().primaryColor.toLowerCase() === pal.hex.toLowerCase()) ? ('0 0 0 2px ' + pal.hex + ', 0 6px 16px ' + pal.accentSoft) : ''"
 [class.border-2]="draftPrefs().accentPalette === pal.code || draftPrefs().primaryColor.toLowerCase() === pal.hex.toLowerCase()"
 [class.bg-sky-50]="draftPrefs().accentPalette === pal.code || draftPrefs().primaryColor.toLowerCase() === pal.hex.toLowerCase()"
 class="flex flex-col items-start p-3 rounded-2xl border border-slate-200 hover:border-slate-300 transition-all text-left shadow-xs relative">
 @if (draftPrefs().accentPalette === pal.code || draftPrefs().primaryColor.toLowerCase() === pal.hex.toLowerCase()) {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="pal.hex"></span>
 }
 <div class="flex items-center gap-1.5 mb-2">
 <span class="w-4 h-4 rounded-full shadow-sm border border-black/10" [style.backgroundColor]="pal.hex"></span>
 <span class="w-3 h-3 rounded-full shadow-sm" [style.backgroundColor]="pal.accent"></span>
 </div>
 <span class="text-xs font-bold text-slate-900 block truncate w-full">{{ pal.name }}</span>
 <span class="text-[10px] text-slate-500 font-mono">{{ pal.hex }}</span>
 </button>
 }
 </div>
 </div>

 <!-- 3. Tamaño de Fuente Base -->
 <div class="space-y-2">
 <label class="block text-xs font-bold text-slate-800">Tamaño de Fuente Base</label>
 <div class="grid grid-cols-3 gap-3 max-w-md">
 <button
 type="button"
 (click)="updateFontSize('small')"
 [style.borderColor]="draftPrefs().fontSize === 'small' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().fontSize === 'small' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().fontSize === 'small'"
 [class.bg-sky-50]="draftPrefs().fontSize === 'small'"
 class="p-3 rounded-2xl border border-slate-200 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().fontSize === 'small') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <span class="text-xs font-bold block text-slate-900">Pequeña</span>
 <span class="text-[10px] text-slate-500 font-mono">13px</span>
 </button>
 <button
 type="button"
 (click)="updateFontSize('medium')"
 [style.borderColor]="draftPrefs().fontSize === 'medium' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().fontSize === 'medium' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().fontSize === 'medium'"
 [class.bg-sky-50]="draftPrefs().fontSize === 'medium'"
 class="p-3 rounded-2xl border border-slate-200 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().fontSize === 'medium') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <span class="text-xs font-bold block text-slate-900">Mediana (Estándar)</span>
 <span class="text-[10px] text-slate-500 font-mono">14px</span>
 </button>
 <button
 type="button"
 (click)="updateFontSize('large')"
 [style.borderColor]="draftPrefs().fontSize === 'large' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().fontSize === 'large' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().fontSize === 'large'"
 [class.bg-sky-50]="draftPrefs().fontSize === 'large'"
 class="p-3 rounded-2xl border border-slate-200 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().fontSize === 'large') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <span class="text-xs font-bold block text-slate-900">Grande</span>
 <span class="text-[10px] text-slate-500 font-mono">16px</span>
 </button>
 </div>
 </div>

 <!-- 4. Tipografía General Offline -->
 <div class="space-y-2">
 <label class="block text-xs font-bold text-slate-800">Familia Tipográfica General</label>
 <div class="grid grid-cols-2 sm:grid-cols-4 gap-2.5 max-w-2xl">
 @for (f of fontFamilies; track f) {
 <button
 type="button"
 (click)="updateFontFamily(f)"
 [style.borderColor]="draftPrefs().fontFamily === f ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().fontFamily === f ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().fontFamily === f"
 [class.bg-sky-50]="draftPrefs().fontFamily === f"
 [style.fontFamily]="f"
 class="p-3 rounded-2xl border border-slate-200 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().fontFamily === f) {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <span class="text-xs font-bold block text-slate-900">{{ f }}</span>
 <span class="text-[10px] text-slate-500">Aa Bb 123</span>
 </button>
 }
 </div>
 </div>

 <!-- 5. Densidad de Interfaz -->
 <div class="space-y-2">
 <label class="block text-xs font-bold text-slate-800">Densidad de Interfaz</label>
 <div class="grid grid-cols-3 gap-3 max-w-md">
 <button
 type="button"
 (click)="updateDensity('comfortable')"
 [style.borderColor]="draftPrefs().interfaceDensity === 'comfortable' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().interfaceDensity === 'comfortable' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().interfaceDensity === 'comfortable'"
 [class.bg-sky-50]="draftPrefs().interfaceDensity === 'comfortable'"
 class="p-3 rounded-2xl border border-slate-200 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().interfaceDensity === 'comfortable') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <span class="text-xs font-bold block text-slate-900">Cómoda</span>
 <span class="text-[10px] text-slate-500">Espaciado amplio</span>
 </button>
 <button
 type="button"
 (click)="updateDensity('normal')"
 [style.borderColor]="draftPrefs().interfaceDensity === 'normal' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().interfaceDensity === 'normal' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().interfaceDensity === 'normal'"
 [class.bg-sky-50]="draftPrefs().interfaceDensity === 'normal'"
 class="p-3 rounded-2xl border border-slate-200 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().interfaceDensity === 'normal') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <span class="text-xs font-bold block text-slate-900">Normal</span>
 <span class="text-[10px] text-slate-500">Equilibrada</span>
 </button>
 <button
 type="button"
 (click)="updateDensity('compact')"
 [style.borderColor]="draftPrefs().interfaceDensity === 'compact' ? draftPalette().hex : ''"
 [style.boxShadow]="draftPrefs().interfaceDensity === 'compact' ? ('0 0 0 2px ' + draftPalette().hex + ', 0 4px 12px ' + draftPalette().accentSoft) : ''"
 [class.border-2]="draftPrefs().interfaceDensity === 'compact'"
 [class.bg-sky-50]="draftPrefs().interfaceDensity === 'compact'"
 class="p-3 rounded-2xl border border-slate-200 text-center transition-all hover:border-slate-300 relative shadow-xs">
 @if (draftPrefs().interfaceDensity === 'compact') {
 <span class="absolute top-2 right-2 w-2 h-2 rounded-full" [style.backgroundColor]="draftPalette().hex"></span>
 }
 <span class="text-xs font-bold block text-slate-900">Compacta</span>
 <span class="text-[10px] text-slate-500">Mayor densidad</span>
 </button>
 </div>
 </div>

 <!-- Vista Previa en Vivo Aislada (.theme-preview-shell) -->
 <div
 class="p-5 rounded-3xl border space-y-4 transition-colors duration-200"
 [style.background-color]="themeService.appBg()"
 [style.border-color]="themeService.appBorder()">
 <div class="flex items-center justify-between border-b pb-2" [style.border-color]="themeService.appBorder()">
 <div>
 <span class="text-[11px] font-bold uppercase tracking-wider block" [style.color]="themeService.appText()">Vista previa interactiva aislada</span>
 <span class="text-[10px]" [style.color]="themeService.appTextMuted()">Muestra fielmente tema, acento, tipografía y densidad sin alterar tu sesión activa</span>
 </div>
 <span
 class="text-[10px] px-2.5 py-0.5 rounded-full font-bold border shadow-sm"
 [style.background-color]="draftSurface()"
 [style.border-color]="draftBorder()"
 [style.color]="draftText()">
 {{ draftEffectiveTheme() === 'dark' ? 'Modo Oscuro' : 'Modo Claro' }}
 </span>
 </div>

 <!-- Mini Mockup Frame Aislado -->
 <div
 class="theme-preview-shell rounded-2xl overflow-hidden shadow-sm flex flex-col md:flex-row transition-colors duration-200"
 [attr.data-theme]="draftEffectiveTheme()"
 [class.dark]="draftEffectiveTheme() === 'dark'"
 [style.background-color]="draftBg()"
 [style.color]="draftText()"
 [style.border-color]="draftBorder()"
 [attr.data-density]="draftPrefs().interfaceDensity"
 [attr.data-font-size]="draftPrefs().fontSize"
 [style.--app-font-family]="draftFontStack()"
 [style.--app-primary]="draftPalette().hex"
 [style.--app-primary-hover]="draftPalette().accentHover"
 [style.--app-primary-soft]="draftPalette().accentSoft"
 [style.--accent]="draftPalette().accent"
 [style.--accent-hover]="draftPalette().accentHover"
 [style.--accent-soft]="draftPalette().accentSoft"
 [style.--accent-contrast]="draftPalette().accentText"
 [style.--accent-text]="draftPalette().accentText"
 [style.--focus-ring]="draftPalette().focusRing"
 [style.fontFamily]="draftFontStack()"
 [style.fontSize]="draftBaseFontSize()">
 <!-- Mini Sidebar -->
 <div
 class="preview-sidebar w-full md:w-48 p-3.5 flex flex-col justify-between shrink-0 space-y-3 border-r transition-colors duration-200"
 [style.background-color]="draftSurface()"
 [style.border-color]="draftBorder()"
 [style.color]="draftEffectiveTheme() === 'dark' ? '#cbd5e1' : '#334155'">
 <div class="space-y-3">
 <div class="flex items-center gap-2 pb-2 border-b" [style.border-color]="draftBorder()">
 <div class="w-6 h-6 rounded-lg text-white font-black text-xs flex items-center justify-center shadow-xs"
 [style.backgroundColor]="draftPalette().hex">
 M
 </div>
 <span class="text-xs font-bold truncate">MRP Admin</span>
 </div>
 <div class="space-y-1">
 <div class="px-2.5 py-1.5 rounded-lg text-[11px] font-bold flex items-center gap-2 text-white shadow-xs"
 [style.backgroundColor]="draftPalette().accent">
 <span class="w-1.5 h-1.5 rounded-full bg-white"></span>
 <span>Inventario</span>
 </div>
 <div class="preview-subtext px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-2">
 <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
 <span>Planificación</span>
 </div>
 <div class="preview-subtext px-2.5 py-1.5 rounded-lg text-[11px] flex items-center gap-2">
 <span class="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
 <span>Producción</span>
 </div>
 </div>
 </div>
 <div class="pt-2 border-t text-[10px] preview-subtext truncate" [style.border-color]="draftBorder()">
 {{ auth.currentStore()?.organizationName || 'Mi Tienda' }}
 </div>
 </div>

 <!-- Mini Body -->
 <div class="flex-1 flex flex-col min-w-0">
 <!-- Mini Header -->
 <div
 class="preview-header h-11 px-4 border-b flex items-center justify-between transition-colors duration-200">
 <div class="flex items-center gap-2">
 <span class="text-xs font-bold" [style.color]="draftText()">Catálogo de Artículos</span>
 </div>
 <div class="flex items-center gap-2">
 <div
 class="w-6 h-6 rounded-full font-bold text-[10px] flex items-center justify-center shadow-xs"
 [style.background-color]="draftPalette().hex"
 style="color: #ffffff;">
 {{ userInitials() }}
 </div>
 </div>
 </div>

 <!-- Mini Content Area -->
 <div class="p-4 space-y-3.5">
 <!-- Action Controls with Sample Glass Input & Badge -->
 <div class="flex flex-wrap items-center justify-between gap-2.5">
 <div class="flex items-center gap-2">
 <button
 type="button"
 class="px-3.5 py-1.5 rounded-xl text-xs font-bold text-white shadow-sm transition-opacity hover:opacity-90"
 [style.backgroundColor]="draftPalette().hex">
 + Nuevo Artículo
 </button>
 <button
 type="button"
 class="preview-btn-secondary px-3 py-1.5 rounded-xl text-xs font-semibold shadow-sm transition-colors">
 Exportar
 </button>
 </div>
 <div class="flex items-center gap-2 w-full sm:w-auto">
 <div class="relative w-full sm:w-44">
 <input
 type="text"
 placeholder="Buscar SKU..."
 class="preview-input text-xs px-3 py-1.5 rounded-xl border w-full transition-colors outline-hidden"
 [style.borderColor]="draftBorder()" />
 </div>
 <span
 class="px-2.5 py-0.5 rounded-full text-[10px] font-bold text-white shadow-sm shrink-0"
 [style.backgroundColor]="draftPalette().accent">
 Acento
 </span>
 </div>
 </div>

 <!-- Sample Card with Mini Table -->
 <div
 class="preview-card rounded-xl border p-3 shadow-sm space-y-2.5 transition-colors duration-200">
 <div class="flex items-center justify-between border-b pb-2" [style.border-color]="draftBorder()">
 <span class="text-xs font-bold">Existencias Registradas</span>
 <span class="text-[10px] preview-subtext font-mono">3 ítems auditados</span>
 </div>

 <!-- Mini Table with 3 Semantic Status Badges (Universal Colors Preserved) -->
 <div class="overflow-x-auto">
 <table class="glass-table w-full text-left text-xs">
 <thead>
 <tr class="preview-table-header text-[10px] font-bold uppercase tracking-wider border-b border-slate-200/50 dark:border-slate-700">
 <th class="pb-1.5 font-bold">Código SKU</th>
 <th class="pb-1.5 font-bold">Descripción</th>
 <th class="pb-1.5 font-bold text-right">Estado Semántico</th>
 </tr>
 </thead>
 <tbody class="divide-y divide-slate-100 dark:divide-slate-800 text-[11px]">
 <tr>
 <td class="preview-table-cell py-1.5 font-mono">SKU-HAR-01</td>
 <td class="preview-table-cell py-1.5 font-semibold">Harina de Trigo 000</td>
 <td class="py-1.5 text-right">
 <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-100 text-emerald-800 dark:bg-emerald-950 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-700">
 Activo
 </span>
 </td>
 </tr>
 <tr>
 <td class="preview-table-cell py-1.5 font-mono">SKU-AZU-02</td>
 <td class="preview-table-cell py-1.5 font-semibold">Azúcar Refinada</td>
 <td class="py-1.5 text-right">
 <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-100 text-amber-800 dark:bg-amber-950 dark:text-amber-300 border border-amber-300 dark:border-amber-700">
 Pendiente
 </span>
 </td>
 </tr>
 <tr>
 <td class="preview-table-cell py-1.5 font-mono">SKU-LEV-03</td>
 <td class="preview-table-cell py-1.5 font-semibold">Levadura Seca</td>
 <td class="py-1.5 text-right">
 <span class="px-2 py-0.5 rounded-full text-[10px] font-bold bg-rose-100 text-rose-800 dark:bg-rose-950 dark:text-rose-300 border border-rose-300 dark:border-rose-700">
 Cancelado
 </span>
 </td>
 </tr>
 </tbody>
 </table>
 </div>
 </div>

 <!-- Semantic Note -->
 <div class="p-2.5 rounded-xl bg-slate-100/70 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-700 text-[11px] preview-subtext flex items-center gap-2">
 <svg class="w-4 h-4 text-sky-600 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
 </svg>
 <span>Los estados semánticos (Activo, Pendiente, Cancelado) conservan sus colores estándar universales (verde, ámbar, rojo) para garantizar total seguridad y claridad operacional.</span>
 </div>
 </div>
 </div>
 </div>
 </div>

 <!-- Botones de Acción -->
 <div class="pt-4 border-t border-slate-100 flex flex-col sm:flex-row items-center justify-between gap-3">
 <button
 type="button"
 (click)="restoreDefaultAppearance()"
 class="px-4 py-2 text-xs font-medium text-slate-500 hover:text-slate-800 transition-colors self-start sm:self-auto">
 Restablecer valores por defecto
 </button>
 <div class="flex items-center gap-2.5 self-end sm:self-auto">
 @if (hasUnsavedAppearanceChanges()) {
 <button
 type="button"
 (click)="discardAppearanceChanges()"
 class="px-4 py-2.5 rounded-xl text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 transition-colors">
 Descartar cambios
 </button>
 }
 <button
 type="button"
 [disabled]="savingAppearance() || !hasUnsavedAppearanceChanges()"
 (click)="saveAppearance()"
 class="px-6 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-800 hover:bg-sky-900 transition-colors shadow-sm disabled:opacity-50">
 {{ savingAppearance() ? 'Guardando en la nube...' : 'Guardar Preferencias de Apariencia' }}
 </button>
 </div>
 </div>
 </div>
 </div>
 }
 }

 <!-- Modal: Registrar Nueva Tienda Enriquecida -->
 @if (showModalCropper() && modalCropperImageSrc()) {
 <app-image-cropper-modal
 [imageSrc]="modalCropperImageSrc()!"
 [type]="modalCropperType()"
 [title]="modalCropperTitle()"
 (cropped)="onModalImageCropped($event)"
 (cancelled)="onModalCropCancelled()">
 </app-image-cropper-modal>
 }

 @if (showNewStoreModal()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal modal-enter rounded-3xl max-w-2xl w-full p-6 sm:p-7 space-y-4 shadow-2xl max-h-[90vh] flex flex-col">
 <div class="flex items-center justify-between pb-3 border-b border-slate-100 shrink-0">
 <div>
 <h3 class="text-base font-bold text-slate-900">Registrar Nueva Tienda / Empresa</h3>
 <p class="text-xs text-slate-500 mt-0.5">Crea una nueva organización con su propio catálogo, inventario y configuración.</p>
 </div>
 <button (click)="showNewStoreModal.set(false)" class="text-slate-400 hover:text-slate-700 p-1 rounded-lg">✕</button>
 </div>

 @if (newStoreError()) {
 <div class="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs shrink-0">
 {{ newStoreError() }}
 </div>
 }

 <form (ngSubmit)="submitNewStore()" class="space-y-4 overflow-y-auto pr-1 flex-1">
 <!-- Datos de Tienda -->
 <div class="space-y-3">
 <h4 class="text-xs font-bold uppercase tracking-wider text-sky-800">1. Datos Comerciales</h4>
 <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">
 <div class="sm:col-span-2">
 <label class="block text-xs font-bold text-slate-700 mb-1">Nombre Comercial de la Tienda *</label>
 <input
 type="text"
 [(ngModel)]="newStoreForm.name"
 (ngModelChange)="onNewStoreNameChange()"
 name="storeName"
 required
 placeholder="Ej: Panificadora Central, Sucursal Norte..."
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 @if (newStoreFieldErrors()['companyName'] || newStoreFieldErrors()['name']) {
 <p class="text-[11px] text-rose-600 mt-1">{{ newStoreFieldErrors()['companyName'] || newStoreFieldErrors()['name'] }}</p>
 }
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Slug URL / Código</label>
 <input
 type="text"
 [(ngModel)]="newStoreForm.code"
 name="storeCode"
 placeholder="ej: panificadora-central"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-600 font-mono bg-slate-50 focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Rubro / Giro de Actividad</label>
 <select
 [(ngModel)]="newStoreForm.rubro"
 name="storeRubro"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600">
 @for (cat of businessCategories; track cat) {
 <option [value]="cat">{{ cat }}</option>
 }
 </select>
 </div>

 @if (newStoreForm.rubro === 'Otro') {
 <div class="sm:col-span-2">
 <label class="block text-xs font-bold text-slate-700 mb-1">Especificar Rubro *</label>
 <input
 type="text"
 [(ngModel)]="newStoreForm.customRubro"
 name="customRubro"
 placeholder="Describe el rubro comercial..."
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>
 }

 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">NIT / Identificación Fiscal</label>
 <input
 type="text"
 [(ngModel)]="newStoreForm.nit"
 name="storeNit"
 placeholder="Ej: 102938475"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <div>
 <label class="block text-xs font-bold text-slate-700 mb-1">Teléfono Comercial</label>
 <input
 type="tel"
 [(ngModel)]="newStoreForm.contactPhone"
 name="storePhone"
 placeholder="Ej: +591 70000000"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <div class="sm:col-span-2">
 <label class="block text-xs font-bold text-slate-700 mb-1">Correo Electrónico de Contacto</label>
 <input
 type="email"
 [(ngModel)]="newStoreForm.contactEmail"
 name="storeEmail"
 placeholder="contacto@mitienda.com"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <div class="sm:col-span-2">
 <label class="block text-xs font-bold text-slate-700 mb-1">Dirección Fiscal</label>
 <input
 type="text"
 [(ngModel)]="newStoreForm.address"
 name="storeAddress"
 placeholder="Av. Principal 123"
 class="w-full text-xs px-3.5 py-2.5 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600" />
 </div>

 <div class="sm:col-span-2">
 <label class="block text-xs font-bold text-slate-700 mb-1">Descripción Breve</label>
 <textarea
 [(ngModel)]="newStoreForm.shortDescription"
 name="storeDesc"
 rows="2"
 placeholder="Breve reseña del negocio..."
 class="w-full text-xs px-3.5 py-2 rounded-xl border border-slate-300 text-slate-900 bg-white focus:outline-none focus:ring-2 focus:ring-sky-600"></textarea>
 </div>
 </div>
 </div>

 <!-- Identidad Visual -->
 <div class="space-y-3 pt-3 border-t border-slate-100">
 <h4 class="text-xs font-bold uppercase tracking-wider text-sky-800">2. Identidad Visual</h4>

 <!-- Logo -->
 <div class="space-y-2">
 <label class="block text-xs font-bold text-slate-700">Logotipo / Avatar</label>
 <div class="flex items-center gap-4">
 <div class="w-14 h-14 rounded-2xl bg-slate-100 border border-slate-200 overflow-hidden flex items-center justify-center shrink-0 p-1">
 @if (newStoreForm.logoUrl) {
 <img [src]="resolveMediaUrl(newStoreForm.logoUrl)" class="w-full h-full object-contain" alt="Logo" />
 } @else {
 <span class="text-xs text-slate-400 font-bold">Logo</span>
 }
 </div>
 <div class="flex-1 space-y-2">
 <div class="flex items-center gap-2">
 <span class="text-[11px] text-slate-500">Presets:</span>
 <div class="flex items-center gap-1.5">
 @for (av of defaultAvatars; track av.id) {
 <button
 type="button"
 (click)="newStoreForm.logoUrl = av.url"
 [class.ring-2]="newStoreForm.logoUrl === av.url"
 class="w-7 h-7 rounded-lg overflow-hidden border border-slate-200 ring-sky-600 hover:scale-105 transition-all p-0.5 bg-white"
 [title]="av.name">
 <img [src]="resolveMediaUrl(av.url)" class="w-full h-full object-contain" [alt]="av.name" />
 </button>
 }
 </div>
 </div>
 <label class="inline-block px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer border border-slate-200 transition-colors">
 Subir imagen
 <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onModalLogoSelected($event)" class="hidden" />
 </label>
 </div>
 </div>
 </div>

 <!-- Banner -->
 <div class="space-y-2 pt-2">
 <label class="block text-xs font-bold text-slate-700">Banner / Portada</label>
 <div class="h-16 rounded-xl bg-slate-900 border border-slate-200 overflow-hidden relative">
 @if (newStoreForm.bannerUrl) {
 <img [src]="resolveMediaUrl(newStoreForm.bannerUrl)" class="w-full h-full object-cover" alt="Banner" />
 }
 </div>
 <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
 <div class="flex items-center gap-2">
 <span class="text-[11px] text-slate-500">Presets:</span>
 <div class="flex items-center gap-1.5">
 @for (bn of defaultBanners; track bn.id) {
 <button
 type="button"
 (click)="newStoreForm.bannerUrl = bn.url"
 [class.ring-2]="newStoreForm.bannerUrl === bn.url"
 class="w-10 h-6 rounded-md overflow-hidden border border-slate-200 ring-sky-600 hover:scale-105 transition-all bg-white"
 [title]="bn.name">
 <img [src]="resolveMediaUrl(bn.url)" class="w-full h-full object-cover" [alt]="bn.name" />
 </button>
 }
 </div>
 </div>
 <label class="inline-block px-2.5 py-1 rounded-lg text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 cursor-pointer border border-slate-200 transition-colors">
 Subir portada
 <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onModalBannerSelected($event)" class="hidden" />
 </label>
 </div>
 </div>
 </div>

 <!-- Plan -->
 <div class="space-y-2 pt-3 border-t border-slate-100">
 <h4 class="text-xs font-bold uppercase tracking-wider text-sky-800">3. Plan de Suscripción</h4>
 <div class="grid grid-cols-2 sm:grid-cols-4 gap-2">
 <button
 type="button"
 (click)="newStoreForm.planCode = 'FREE'"
 [class.border-sky-700]="newStoreForm.planCode === 'FREE'"
 [class.bg-sky-50]="newStoreForm.planCode === 'FREE'"
 class="p-2.5 rounded-xl border border-slate-200 text-left transition-all">
 <div class="text-xs font-bold text-slate-900">Gratuito</div>
 <div class="text-[10px] text-slate-500">$0 / año</div>
 </button>
 <button
 type="button"
 (click)="newStoreForm.planCode = 'BASIC'"
 [class.border-sky-700]="newStoreForm.planCode === 'BASIC'"
 [class.bg-sky-50]="newStoreForm.planCode === 'BASIC'"
 class="p-2.5 rounded-xl border border-slate-200 text-left transition-all">
 <div class="text-xs font-bold text-slate-900">Básico</div>
 <div class="text-[10px] text-slate-500">$29 / mes</div>
 </button>
 <button
 type="button"
 (click)="newStoreForm.planCode = 'PROFESSIONAL'"
 [class.border-sky-700]="newStoreForm.planCode === 'PROFESSIONAL'"
 [class.bg-sky-50]="newStoreForm.planCode === 'PROFESSIONAL'"
 class="p-2.5 rounded-xl border border-slate-200 text-left transition-all">
 <div class="text-xs font-bold text-slate-900">Profesional</div>
 <div class="text-[10px] text-slate-500">$79 / mes</div>
 </button>
 <button
 type="button"
 (click)="newStoreForm.planCode = 'ENTERPRISE'"
 [class.border-sky-700]="newStoreForm.planCode === 'ENTERPRISE'"
 [class.bg-sky-50]="newStoreForm.planCode === 'ENTERPRISE'"
 class="p-2.5 rounded-xl border border-slate-200 text-left transition-all">
 <div class="text-xs font-bold text-slate-900">Empresarial</div>
 <div class="text-[10px] text-slate-500">$199 / mes</div>
 </button>
 </div>
 </div>

 <div class="pt-3 border-t border-slate-100 flex items-center justify-end gap-3 shrink-0">
 <button
 type="button"
 (click)="showNewStoreModal.set(false)"
 class="px-4 py-2 text-xs text-slate-500 hover:text-slate-700">
 Cancelar
 </button>
 <button
 type="submit"
 [disabled]="registeringStore() || !newStoreForm.name.trim()"
 class="px-6 py-2 rounded-xl text-xs font-bold text-white bg-sky-800 hover:bg-sky-900 transition-colors shadow-sm disabled:opacity-40">
 {{ registeringStore() ? 'Registrando...' : 'Crear Tienda' }}
 </button>
 </div>
 </form>
 </div>
 </div>
 }

 <!-- Modal: Editar Identidad Visual de la Tienda -->
 @if (showEditIdentityModal() && editingStore()) {
 <div class="fixed inset-0 lg-backdrop z-[80] flex items-center justify-center p-4 ">
 <div class="glass-modal-panel glass-modal modal-enter max-w-lg w-full p-6 text-white rounded-3xl shadow-2xl flex flex-col max-h-[90vh] overflow-y-auto border border-white/20 space-y-5">
 <div class="flex items-center justify-between pb-3 border-b border-white/10">
 <div class="flex items-center gap-2">
 <span class="w-2.5 h-2.5 rounded-full bg-sky-400"></span>
 <h3 class="text-base font-bold text-white tracking-tight">
 Identidad Visual: {{ editingStore()?.organizationName }}
 </h3>
 </div>
 <button
 type="button"
 (click)="closeEditStoreIdentityModal()"
 class="text-slate-400 hover:text-white p-1 rounded-lg hover:bg-white/10">
 <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
 </svg>
 </button>
 </div>

 @if (editIdentityError()) {
 <div class="p-3 rounded-xl bg-rose-500/20 border border-rose-500/40 text-rose-200 text-xs">
 {{ editIdentityError() }}
 </div>
 }

 <!-- Logotipo 1:1 -->
 <div class="space-y-2">
 <label class="block text-xs font-bold uppercase tracking-wider text-sky-300">Logotipo (1:1)</label>
 <div class="flex items-center gap-4">
 <div class="w-16 h-16 rounded-2xl glass-card/10 border border-white/20 overflow-hidden shrink-0 flex items-center justify-center p-1">
 @if (editIdentityLogo()) {
 <img [src]="resolveMediaUrl(editIdentityLogo()!)" class="w-full h-full object-contain rounded-xl" alt="Logo preview" />
 } @else {
 <span class="text-xs text-slate-400">Sin logo</span>
 }
 </div>
 <div class="flex-1 space-y-2">
 <div class="flex items-center gap-1.5 flex-wrap">
 @for (av of defaultAvatars.slice(0, 5); track av.url) {
 <button
 type="button"
 (click)="setEditPresetLogo(av.url)"
 class="w-7 h-7 rounded-xl border border-white/20 overflow-hidden hover:scale-105 transition-transform"
 [title]="av.name">
 <img [src]="resolveMediaUrl(av.url)" class="w-full h-full object-cover" [alt]="av.name" />
 </button>
 }
 </div>
 <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/20 text-white cursor-pointer border border-white/20 transition-colors">
 <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
 </svg>
 <span>Subir Logo (Recorte 1:1)</span>
 <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onEditStoreLogoSelected($event)" class="hidden" />
 </label>
 </div>
 </div>
 </div>

 <!-- Portada 16:5 -->
 <div class="space-y-2 pt-2 border-t border-white/10">
 <label class="block text-xs font-bold uppercase tracking-wider text-sky-300">Portada Panorámica (16:5)</label>
 <div class="w-full h-24 rounded-2xl glass-card/10 border border-white/20 overflow-hidden relative">
 @if (editIdentityBanner()) {
 <img [src]="resolveMediaUrl(editIdentityBanner()!)" class="w-full h-full object-cover" alt="Banner preview" />
 } @else {
 <div class="w-full h-full flex items-center justify-center text-xs text-slate-400">Sin portada</div>
 }
 </div>
 <div class="flex items-center justify-between gap-2 pt-1">
 <div class="flex items-center gap-1.5">
 @for (bn of defaultBanners.slice(0, 4); track bn.url) {
 <button
 type="button"
 (click)="setEditPresetBanner(bn.url)"
 class="w-12 h-6 rounded-lg border border-white/20 overflow-hidden hover:scale-105 transition-transform"
 [title]="bn.name">
 <img [src]="resolveMediaUrl(bn.url)" class="w-full h-full object-cover" [alt]="bn.name" />
 </button>
 }
 </div>
 <label class="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-white/10 hover:bg-white/20 text-white cursor-pointer border border-white/20 transition-colors">
 <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
 <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" />
 </svg>
 <span>Subir Portada (16:5)</span>
 <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onEditStoreBannerSelected($event)" class="hidden" />
 </label>
 </div>
 </div>

 <!-- Botones de Acción -->
 <div class="pt-4 border-t border-white/10 flex items-center justify-end gap-3">
 <button
 type="button"
 (click)="closeEditStoreIdentityModal()"
 class="px-4 py-2 text-xs text-slate-300 hover:text-white transition-colors">
 Cancelar
 </button>
 <button
 type="button"
 (click)="saveStoreIdentity()"
 [disabled]="savingIdentity() || uploadingStoreLogo() || uploadingStoreBanner()"
 class="px-5 py-2.5 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 active:scale-95 transition-all shadow-lg shadow-sky-600/30 disabled:opacity-40">
 {{ savingIdentity() ? 'Guardando...' : 'Guardar Identidad' }}
 </button>
 </div>
 </div>
 </div>
 }

 <!-- Modal de Recorte Interactivo -->
 @if (showModalCropper() && modalCropperImageSrc()) {
 <app-image-cropper-modal
 [imageSrc]="modalCropperImageSrc()!"
 [type]="modalCropperType()"
 [title]="modalCropperTitle()"
 (cropped)="onModalImageCropped($event)"
 (cancelled)="onModalCropCancelled()" />
 }
 </div>
 `
})
export class ProfileComponent implements OnInit {
 readonly resolveMediaUrl = resolveMediaUrl;

 showModalCropper = signal(false);
 modalCropperImageSrc = signal<string | null>(null);
 modalCropperType = signal<'LOGO' | 'BANNER'>('LOGO');
 modalCropperTitle = signal<string>('');
 private readonly fb = inject(FormBuilder);
 private readonly userService = inject(UserService);
 protected readonly auth = inject(AuthService);
 private readonly route = inject(ActivatedRoute);
 private readonly router = inject(Router);
 private readonly toast = inject(ToastService);
 private readonly entitlements = inject(PlanEntitlementService);
 private readonly themeService = inject(ThemeService);
 private readonly businessImageService = inject(BusinessImageService);
 private readonly tenantService = inject(TenantService);

 uploadingStoreLogo = signal(false);
 uploadingStoreBanner = signal(false);

 showEditIdentityModal = signal(false);
 editingStore = signal<StoreMembershipItemDTO | null>(null);
 editIdentityLogo = signal<string | null>(null);
 editIdentityBanner = signal<string | null>(null);
 savingIdentity = signal(false);
 editIdentityError = signal<string | null>(null);
 cropperTarget = signal<'NEW_STORE' | 'EDIT_IDENTITY'>('NEW_STORE');

 activeTab = signal<'profile' | 'security' | 'tiendas' | 'apariencia'>('profile');
 loading = signal(true);
 savingProfile = signal(false);
 savingSecurity = signal(false);
 savingAppearance = signal(false);
 switching = signal(false);
 registeringStore = signal(false);
 showNewStoreModal = signal(false);

 showCurrentPass = signal(false);
 showNewPass = signal(false);
 showConfirmPass = signal(false);

 profileSuccess = signal<string | null>(null);
 profileError = signal<string | null>(null);
 securitySuccess = signal<string | null>(null);
 securityError = signal<string | null>(null);
 appearanceSuccess = signal<string | null>(null);

 currentUserData = signal<UserResponseDTO | null>(null);

 // Paleta y estilos curados
 readonly curatedPalettes = CURATED_PALETTES;
 readonly fontFamilies = FONT_FAMILIES;
 readonly defaultAvatars = DEFAULT_AVATARS;
 readonly defaultBanners = DEFAULT_BANNERS;
 readonly businessCategories = BUSINESS_CATEGORIES;

 currentPrefs = signal<UserPreferences>({ ...DEFAULT_PREFERENCES });
 draftPrefs = signal<UserPreferences>({ ...DEFAULT_PREFERENCES });

 readonly hasUnsavedAppearanceChanges = computed(() => {
 return JSON.stringify(this.draftPrefs()) !== JSON.stringify(this.currentPrefs());
 });

 readonly draftPalette = computed(() => {
 const code = this.draftPrefs().accentPalette;
 const hex = this.draftPrefs().primaryColor;
 return this.curatedPalettes.find(p => p.code === code || p.hex.toLowerCase() === (hex || '').toLowerCase()) || this.curatedPalettes[0];
 });

 readonly draftBaseFontSize = computed(() => {
 const s = this.draftPrefs().fontSize;
 if (s === 'small') return '13px';
 if (s === 'large') return '16px';
 return '14px';
 });

 readonly draftFontStack = computed(() => {
 return OFFLINE_FONT_STACKS[this.draftPrefs().fontFamily] || OFFLINE_FONT_STACKS['Inter'];
 });

 readonly draftEffectiveTheme = computed<'light' | 'dark'>(() => {
 const t = this.draftPrefs().theme;
 if (t === 'dark') return 'dark';
 if (t === 'light') return 'light';
 if (typeof window !== 'undefined' && window.matchMedia) {
 return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
 }
 return 'light';
 });

 readonly draftBg = computed<string>(() => this.draftEffectiveTheme() === 'dark' ? '#090d16' : '#eef4fb');
 readonly draftSurface = computed<string>(() => this.draftEffectiveTheme() === 'dark' ? '#0f172a' : '#ffffff');
 readonly draftText = computed<string>(() => this.draftEffectiveTheme() === 'dark' ? '#f8fafc' : '#0f172a');
 readonly draftBorder = computed<string>(() => this.draftEffectiveTheme() === 'dark' ? '#1e293b' : '#e2e8f0');

 // Nuevo formulario enriquecido para tiendas
 newStoreForm = {
 name: '',
 code: '',
 rubro: BUSINESS_CATEGORIES[0],
 customRubro: '',
 nit: '',
 contactEmail: '',
 contactPhone: '',
 address: '',
 shortDescription: '',
 logoUrl: DEFAULT_AVATARS[0].url,
 bannerUrl: DEFAULT_BANNERS[0].url,
 planCode: 'FREE'
 };

 newStoreError = signal<string | null>(null);
 newStoreFieldErrors = signal<Record<string, string>>({});

 profileForm: FormGroup = this.fb.group({
 username: [{ value: '', disabled: true }],
 firstName: [''],
 lastName: [''],
 email: ['', [Validators.required, Validators.email]],
 });

 securityForm: FormGroup = this.fb.group(
 {
 currentPassword: ['', [Validators.required]],
 newPassword: ['', [Validators.required, Validators.minLength(8), Validators.pattern(PASSWORD_COMPLEXITY_PATTERN)]],
 confirmPassword: ['', [Validators.required]],
 },
 { validators: passwordMatchValidator }
 );

 constructor() {
 effect(() => {
 const store = this.auth.currentStore();
 const storeId = store?.organizationId;
 const user = this.auth.currentUser();
 const userId = user?.userId;
 if (storeId && userId) {
 untracked(() => {
 console.log(`[PROFILE] Tienda activa: ${storeId} (${store?.organizationName}). Sincronizando preferencias del perfil...`);
 this.appearanceSuccess.set(null);
 this.themeService.loadPreferences(userId, storeId, store?.organizationCode || store?.organizationName).subscribe(prefs => {
 this.currentPrefs.set({ ...prefs });
 this.draftPrefs.set({ ...prefs });
 });
 });
 }
 });
 }

 ngOnInit(): void {
 this.route.queryParams.subscribe(params => {
 const tab = params['tab'];
 if (tab === 'tiendas' || tab === 'mis-tiendas') {
 this.activeTab.set('tiendas');
 } else if (tab === 'seguridad' || tab === 'security') {
 this.activeTab.set('security');
 } else if (tab === 'apariencia' || tab === 'appearance' || tab === 'personalizacion') {
 this.activeTab.set('apariencia');
 } else {
 this.activeTab.set('profile');
 }
 });

 const initialPrefs = { ...this.themeService.preferences() };
 this.currentPrefs.set(initialPrefs);
 this.draftPrefs.set(initialPrefs);
 this.loadProfile();
 }

 setTab(tab: 'profile' | 'security' | 'tiendas' | 'apariencia'): void {
 this.activeTab.set(tab);
 this.profileError.set(null);
 this.securityError.set(null);
 this.appearanceSuccess.set(null);
 }

 userInitials(): string {
 const fn = this.currentUserData()?.firstName || '';
 const ln = this.currentUserData()?.lastName || '';
 if (fn && ln) {
 return (fn.charAt(0) + ln.charAt(0)).toUpperCase();
 }
 const full = this.currentUserData()?.fullName || this.currentUserData()?.username || 'U';
 return full.charAt(0).toUpperCase();
 }

 computedFullName(): string {
 const fn = (this.profileForm.get('firstName')?.value || '').trim();
 const ln = (this.profileForm.get('lastName')?.value || '').trim();
 return (fn + ' ' + ln).trim() || this.currentUserData()?.fullName || this.currentUserData()?.username || '';
 }

 loadProfile(): void {
 this.loading.set(true);
 this.userService.getMyProfile().subscribe({
 next: (user) => {
 this.currentUserData.set(user);
 this.profileForm.patchValue({
 username: user.username,
 firstName: user.firstName || '',
 lastName: user.lastName || '',
 email: user.email,
 });
 this.loading.set(false);
 },
 error: (err) => {
 this.profileError.set(err?.error?.message ?? 'No se pudo cargar la información del perfil.');
 this.loading.set(false);
 }
 });

 const uid = this.auth.currentUser()?.userId;
 const store = this.auth.currentStore();
 const oid = store?.organizationId;
 const code = store?.organizationCode || store?.organizationName;
 this.themeService.loadPreferences(uid, oid, code).subscribe({
 next: (prefs) => {
 this.currentPrefs.set({ ...prefs });
 this.draftPrefs.set({ ...prefs });
 }
 });
 }

 submitProfile(): void {
 if (this.profileForm.invalid) {
 this.profileForm.markAllAsTouched();
 return;
 }

 this.savingProfile.set(true);
 this.profileSuccess.set(null);
 this.profileError.set(null);

 const val = this.profileForm.getRawValue();
 const req = {
 firstName: val.firstName?.trim() || undefined,
 lastName: val.lastName?.trim() || undefined,
 fullName: this.computedFullName(),
 email: val.email.trim(),
 };

 this.userService.updateMyProfile(req).subscribe({
 next: (updated) => {
 this.currentUserData.set(updated);
 this.profileSuccess.set('Información personal actualizada correctamente.');
 this.savingProfile.set(false);
 this.toast.success('Perfil actualizado');
 },
 error: (err) => {
 this.profileError.set(err?.error?.message ?? 'Error al actualizar el perfil.');
 this.savingProfile.set(false);
 }
 });
 }

 submitSecurity(): void {
 if (this.securityForm.invalid) {
 this.securityForm.markAllAsTouched();
 return;
 }

 this.savingSecurity.set(true);
 this.securitySuccess.set(null);
 this.securityError.set(null);

 const val = this.securityForm.getRawValue();
 this.userService.changeMyPassword({
 currentPassword: val.currentPassword,
 newPassword: val.newPassword,
 }).subscribe({
 next: () => {
 this.securitySuccess.set('Contraseña actualizada con éxito.');
 this.securityForm.reset();
 this.savingSecurity.set(false);
 this.toast.success('Contraseña actualizada correctamente');
 },
 error: (err) => {
 this.securityError.set(err?.error?.message ?? 'Error al cambiar la contraseña.');
 this.savingSecurity.set(false);
 }
 });
 }

 // Métodos de Apariencia (Modifican exclusivamente draftPrefs para no contaminar la shell)
 updateThemeMode(theme: 'light' | 'dark' | 'system'): void {
 this.draftPrefs.update(prev => ({ ...prev, theme }));
 }

 selectPalette(pal: CuratedPalette): void {
 this.draftPrefs.update(prev => ({
 ...prev,
 accentPalette: pal.code,
 primaryColor: pal.hex,
 accentColor: pal.accent
 }));
 }

 selectedPaletteAccent(): string {
 return this.draftPalette().accent;
 }

 updateFontSize(fontSize: 'small' | 'medium' | 'large'): void {
 this.draftPrefs.update(prev => ({ ...prev, fontSize }));
 }

 updateFontFamily(fontFamily: string): void {
 this.draftPrefs.update(prev => ({ ...prev, fontFamily }));
 }

 updateDensity(interfaceDensity: 'comfortable' | 'normal' | 'compact'): void {
 this.draftPrefs.update(prev => ({ ...prev, interfaceDensity }));
 }

 restoreDefaultAppearance(): void {
 this.draftPrefs.set({ ...DEFAULT_PREFERENCES });
 this.toast.info('Valores restablecidos en la vista previa. Haz clic en "Guardar" para aplicarlos.');
 }

 discardAppearanceChanges(): void {
 this.draftPrefs.set({ ...this.currentPrefs() });
 this.toast.info('Cambios descartados de la vista previa.');
 }

 saveAppearance(): void {
 this.savingAppearance.set(true);
 this.appearanceSuccess.set(null);

 const uid = this.auth.currentUser()?.userId;
 const store = this.auth.currentStore();
 const oid = store?.organizationId;
 const code = store?.organizationCode || store?.organizationName;
 const toSave = this.draftPrefs();

 this.themeService.savePreferences(toSave, uid, oid, code).subscribe({
 next: (saved) => {
 this.savingAppearance.set(false);
 this.currentPrefs.set({ ...saved });
 this.draftPrefs.set({ ...saved });
 this.appearanceSuccess.set(`Preferencias guardadas correctamente para ${store?.organizationName || 'la organización'}.`);
 this.toast.success('Apariencia guardada correctamente');
 },
 error: () => {
 this.savingAppearance.set(false);
 this.toast.error('Error al guardar preferencias en el servidor');
 }
 });
 }

 // Métodos de Tiendas
 switchStore(st: StoreMembershipItemDTO): void {
 if (st.organizationId === this.auth.currentStore()?.organizationId) return;
 this.switching.set(true);
 this.auth.switchOrganization({ organizationId: st.organizationId }).subscribe({
 next: () => {
 this.switching.set(false);
 this.toast.success(`Conectado a ${st.organizationName}`);
 this.entitlements.refreshEntitlements();
 },
 error: (err: any) => {
 this.switching.set(false);
 this.toast.error(err.error?.error?.message || err.error?.message || 'Error al cambiar de tienda');
 }
 });
 }

 openNewStoreModal(): void {
 this.newStoreForm = {
 name: '',
 code: '',
 rubro: BUSINESS_CATEGORIES[0],
 customRubro: '',
 nit: '',
 contactEmail: '',
 contactPhone: '',
 address: '',
 shortDescription: '',
 logoUrl: getRandomDefaultAvatar(),
 bannerUrl: getRandomDefaultBanner(),
 planCode: 'FREE'
 };
 this.newStoreError.set(null);
 this.newStoreFieldErrors.set({});
 this.showNewStoreModal.set(true);
 }

 onNewStoreNameChange(): void {
 if (this.newStoreForm.name) {
 this.newStoreForm.code = this.newStoreForm.name
 .toLowerCase()
 .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
 .replace(/[^a-z0-9\s-]/g, '')
 .trim()
 .replace(/\s+/g, '-')
 .replace(/-+/g, '-')
 .substring(0, 45);
 }
 }

 // Métodos para Editar Identidad Visual de Tiendas Existentes
 openEditStoreIdentityModal(st: StoreMembershipItemDTO, event?: Event): void {
 if (event) event.stopPropagation();

 if (st.organizationId !== this.auth.currentStore()?.organizationId) {
 this.switching.set(true);
 this.auth.switchOrganization({ organizationId: st.organizationId }).subscribe({
 next: () => {
 this.switching.set(false);
 this.entitlements.refreshEntitlements();
 this.initEditModal(st);
 },
 error: (err: any) => {
 this.switching.set(false);
 this.toast.error(err?.error?.error?.message || err?.message || 'Error al conectar a la tienda seleccionada');
 }
 });
 } else {
 this.initEditModal(st);
 }
 }

 private initEditModal(st: StoreMembershipItemDTO): void {
 this.editingStore.set(st);
 this.editIdentityLogo.set(st.logoUrl || getRandomDefaultAvatar());
 this.editIdentityBanner.set(st.bannerUrl || getRandomDefaultBanner());
 this.editIdentityError.set(null);
 this.showEditIdentityModal.set(true);
 }

 closeEditStoreIdentityModal(): void {
 this.showEditIdentityModal.set(false);
 this.editingStore.set(null);
 }

 setEditPresetLogo(url: string): void {
 this.editIdentityLogo.set(url);
 }

 setEditPresetBanner(url: string): void {
 this.editIdentityBanner.set(url);
 }

 onEditStoreLogoSelected(event: any): void {
 const file = event.target.files?.[0];
 if (!file) return;

 const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
 if (!allowed.includes(file.type.toLowerCase())) {
 this.toast.error('Formato no permitido. Usa JPG, PNG o WEBP.');
 event.target.value = '';
 return;
 }
 if (file.size > 2 * 1024 * 1024) {
 this.toast.error('La imagen supera el tamaño máximo permitido (2 MB para logotipo).');
 event.target.value = '';
 return;
 }

 const objUrl = URL.createObjectURL(file);
 this.cropperTarget.set('EDIT_IDENTITY');
 this.modalCropperImageSrc.set(objUrl);
 this.modalCropperType.set('LOGO');
 this.modalCropperTitle.set('Ajustar Logotipo de Tienda (1:1)');
 this.showModalCropper.set(true);
 event.target.value = '';
 }

 onEditStoreBannerSelected(event: any): void {
 const file = event.target.files?.[0];
 if (!file) return;

 const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
 if (!allowed.includes(file.type.toLowerCase())) {
 this.toast.error('Formato no permitido. Usa JPG, PNG o WEBP.');
 event.target.value = '';
 return;
 }
 if (file.size > 5 * 1024 * 1024) {
 this.toast.error('La imagen supera el tamaño máximo permitido (5 MB para portada).');
 event.target.value = '';
 return;
 }

 const objUrl = URL.createObjectURL(file);
 this.cropperTarget.set('EDIT_IDENTITY');
 this.modalCropperImageSrc.set(objUrl);
 this.modalCropperType.set('BANNER');
 this.modalCropperTitle.set('Ajustar Portada de Tienda (16:5)');
 this.showModalCropper.set(true);
 event.target.value = '';
 }

 saveStoreIdentity(): void {
 this.savingIdentity.set(true);
 this.editIdentityError.set(null);
 const logo = this.editIdentityLogo()?.trim() || null;
 const banner = this.editIdentityBanner()?.trim() || null;

 this.tenantService.updateSettings({
 logoUrl: logo,
 bannerUrl: banner
 }).subscribe({
 next: () => {
 this.savingIdentity.set(false);
 this.showEditIdentityModal.set(false);
 this.toast.success('Identidad visual actualizada exitosamente');
 this.auth.getMyOrganizations().subscribe();
 },
 error: (err: any) => {
 this.savingIdentity.set(false);
 const msg = err?.error?.error?.message || err?.message || 'Error al guardar la identidad visual de la tienda';
 this.editIdentityError.set(msg);
 this.toast.error(msg);
 }
 });
 }

 onModalLogoSelected(event: any): void {
 const file = event.target.files?.[0];
 if (!file) return;

 const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
 if (!allowed.includes(file.type.toLowerCase())) {
 this.toast.error('Formato no permitido. Usa JPG, PNG o WEBP.');
 event.target.value = '';
 return;
 }
 if (file.size > 2 * 1024 * 1024) {
 this.toast.error('La imagen supera el tamaño máximo permitido (2 MB para logotipo).');
 event.target.value = '';
 return;
 }

 const objUrl = URL.createObjectURL(file);
 this.cropperTarget.set('NEW_STORE');
 this.modalCropperImageSrc.set(objUrl);
 this.modalCropperType.set('LOGO');
 this.modalCropperTitle.set('Ajustar Logotipo de Tienda (1:1)');
 this.showModalCropper.set(true);
 event.target.value = '';
 }

 onModalBannerSelected(event: any): void {
 const file = event.target.files?.[0];
 if (!file) return;

 const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
 if (!allowed.includes(file.type.toLowerCase())) {
 this.toast.error('Formato no permitido. Usa JPG, PNG o WEBP.');
 event.target.value = '';
 return;
 }
 if (file.size > 5 * 1024 * 1024) {
 this.toast.error('La imagen supera el tamaño máximo permitido (5 MB para banner).');
 event.target.value = '';
 return;
 }

 const objUrl = URL.createObjectURL(file);
 this.cropperTarget.set('NEW_STORE');
 this.modalCropperImageSrc.set(objUrl);
 this.modalCropperType.set('BANNER');
 this.modalCropperTitle.set('Ajustar Portada de Tienda (16:5)');
 this.showModalCropper.set(true);
 event.target.value = '';
 }

 onModalCropCancelled(): void {
 const url = this.modalCropperImageSrc();
 if (url && url.startsWith('blob:')) {
 URL.revokeObjectURL(url);
 }
 this.showModalCropper.set(false);
 this.modalCropperImageSrc.set(null);
 }

 onModalImageCropped(croppedFile: File): void {
 const url = this.modalCropperImageSrc();
 if (url && url.startsWith('blob:')) {
 URL.revokeObjectURL(url);
 }
 this.showModalCropper.set(false);
 this.modalCropperImageSrc.set(null);

 const type = this.modalCropperType();
 const target = this.cropperTarget();

 if (target === 'EDIT_IDENTITY') {
 if (type === 'LOGO') {
 this.uploadingStoreLogo.set(true);
 this.businessImageService.uploadImage(croppedFile, 'LOGO').subscribe({
 next: (uploadedUrl) => {
 this.uploadingStoreLogo.set(false);
 this.editIdentityLogo.set(uploadedUrl);
 },
 error: (err) => {
 this.uploadingStoreLogo.set(false);
 this.toast.error(err.message || 'Error al subir logotipo');
 }
 });
 } else {
 this.uploadingStoreBanner.set(true);
 this.businessImageService.uploadImage(croppedFile, 'BANNER').subscribe({
 next: (uploadedUrl) => {
 this.uploadingStoreBanner.set(false);
 this.editIdentityBanner.set(uploadedUrl);
 },
 error: (err) => {
 this.uploadingStoreBanner.set(false);
 this.toast.error(err.message || 'Error al subir banner de portada');
 }
 });
 }
 } else {
 if (type === 'LOGO') {
 this.uploadingStoreLogo.set(true);
 this.businessImageService.uploadImage(croppedFile, 'LOGO').subscribe({
 next: (uploadedUrl) => {
 this.uploadingStoreLogo.set(false);
 this.newStoreForm.logoUrl = uploadedUrl;
 },
 error: (err) => {
 this.uploadingStoreLogo.set(false);
 this.toast.error(err.message || 'Error al subir logotipo');
 }
 });
 } else {
 this.uploadingStoreBanner.set(true);
 this.businessImageService.uploadImage(croppedFile, 'BANNER').subscribe({
 next: (uploadedUrl) => {
 this.uploadingStoreBanner.set(false);
 this.newStoreForm.bannerUrl = uploadedUrl;
 },
 error: (err) => {
 this.uploadingStoreBanner.set(false);
 this.toast.error(err.message || 'Error al subir banner de portada');
 }
 });
 }
 }
 }

 submitNewStore(): void {
 if (!this.newStoreForm.name.trim()) return;
 if (this.uploadingStoreLogo() || this.uploadingStoreBanner()) {
 this.toast.warning('Espera a que finalice la subida de imágenes');
 return;
 }
 if (this.newStoreForm.logoUrl && (this.newStoreForm.logoUrl.startsWith('blob:') || this.newStoreForm.logoUrl.startsWith('data:'))) {
 this.newStoreForm.logoUrl = getRandomDefaultAvatar();
 }
 if (this.newStoreForm.bannerUrl && (this.newStoreForm.bannerUrl.startsWith('blob:') || this.newStoreForm.bannerUrl.startsWith('data:'))) {
 this.newStoreForm.bannerUrl = getRandomDefaultBanner();
 }
 this.registeringStore.set(true);
 this.newStoreError.set(null);
 this.newStoreFieldErrors.set({});

 const resolvedRubro = this.newStoreForm.rubro === 'Otro'
 ? (this.newStoreForm.customRubro?.trim() || 'Otro')
 : (this.newStoreForm.rubro?.trim() || undefined);

 this.auth.registerOrganization({
 companyName: this.newStoreForm.name.trim(),
 name: this.newStoreForm.name.trim(),
 code: this.newStoreForm.code?.trim() || undefined,
 rubro: resolvedRubro,
 nit: this.newStoreForm.nit?.trim() || undefined,
 contactEmail: this.newStoreForm.contactEmail?.trim() || undefined,
 contactPhone: this.newStoreForm.contactPhone?.trim() || undefined,
 address: this.newStoreForm.address?.trim() || undefined,
 shortDescription: this.newStoreForm.shortDescription?.trim() || undefined,
 logoUrl: this.newStoreForm.logoUrl || getRandomDefaultAvatar(),
 bannerUrl: this.newStoreForm.bannerUrl || getRandomDefaultBanner(),
 planCode: this.newStoreForm.planCode || 'FREE',
 }).subscribe({
 next: (newStore) => {
 this.registeringStore.set(false);
 this.showNewStoreModal.set(false);
 this.toast.success(`Tienda "${newStore.organizationName}" creada exitosamente`);
 // Actualizar reactivamente la lista de tiendas en auth y perfil
 this.auth.getMyOrganizations().subscribe({
 next: () => {
 this.switchStore(newStore);
 }
 });
 },
 error: (err: any) => {
 this.registeringStore.set(false);
 const errObj = err.error?.error;
 const msg = errObj?.message || err.error?.message || 'Error al crear la tienda';
 this.newStoreError.set(msg);
 this.toast.error(msg);

 const fErrors: Record<string, string> = {};
 if (Array.isArray(errObj?.details)) {
 for (const item of errObj.details) {
 if (item && typeof item === 'object' && item.field && item.message) {
 fErrors[item.field] = item.message;
 }
 }
 }
 this.newStoreFieldErrors.set(fErrors);
 }
 });
 }
}
