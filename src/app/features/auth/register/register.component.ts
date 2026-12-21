import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, Validators, ReactiveFormsModule, FormsModule } from '@angular/forms';
import { Router, ActivatedRoute, RouterLink } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { PublicPlanService } from '../../../core/services/public-plan.service';
import { BusinessImageService } from '../../../core/services/business-image.service';
import { ImageCropperModalComponent } from '../../../shared/image-cropper/image-cropper-modal.component';
import { resolveMediaUrl } from '../../../core/utils/media.utils';
import { RegisterRequest } from '../../../models/auth.models';
import { PublicPlan } from '../../../models/public.models';
import {
  DEFAULT_AVATARS,
  DEFAULT_BANNERS,
  BUSINESS_CATEGORIES,
  getRandomDefaultAvatar,
  getRandomDefaultBanner,
  ImagePreset
} from '../../../core/utils/store-presets';

@Component({
  selector: 'app-register',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, FormsModule, RouterLink, ImageCropperModalComponent],
  template: `
    <div class="min-h-screen lg-canvas-dark dark flex items-center justify-center p-4 relative overflow-hidden" data-theme="dark">
      <!-- Background pattern -->
      <div class="absolute inset-0 opacity-10 bg-[radial-gradient(circle_at_25px_25px,white_2px,transparent_0)] [background-size:50px_50px] pointer-events-none"></div>

      <div class="relative w-full max-w-4xl z-10 py-8">
        <!-- Return Link -->
        <div class="mb-4">
          <a routerLink="/" class="inline-flex items-center gap-1.5 text-xs font-medium text-sky-300 hover:text-white transition-colors">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
              <path stroke-linecap="round" stroke-linejoin="round" d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18" />
            </svg>
            Volver al inicio
          </a>
        </div>

        <!-- Logo & Title Block -->
        <div class="text-center mb-6">
          <div class="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-sky-600/20 border border-sky-500/30 text-sky-400 shadow-xl mb-2">
            <svg class="w-8 h-8" fill="none" viewBox="0 0 24 24" stroke-width="1.8" stroke="currentColor">
              <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 21v-7.5a.75.75 0 01.75-.75h3a.75.75 0 01.75.75V21m-4.5 0H2.36m11.14 0H18m0 0h3.64m-1.39 0V9.349m-16.5 11.651V9.35m0 0a3.001 3.001 0 003.75-.614A2.993 2.993 0 009 9.35c.983-.005 1.884-.482 2.434-1.282.55.8 1.451 1.277 2.434 1.282.983-.005 1.884-.482 2.434-1.282A3.001 3.001 0 0021.64 9.35" />
            </svg>
          </div>
          <h1 class="text-2xl sm:text-3xl font-extrabold text-white tracking-tight">Registro de Cuenta Empresarial</h1>
          <p class="text-xs sm:text-sm text-slate-400 mt-1">Configura tu negocio, personaliza su identidad visual, selecciona tu plan y comienza a operar.</p>
        </div>

        @if (showCropper() && cropperImageSrc()) {
          <app-image-cropper-modal
            [imageSrc]="cropperImageSrc()!"
            [type]="cropperType()"
            [title]="cropperTitle()"
            (cropped)="onImageCropped($event)"
            (cancelled)="onCropCancelled()">
          </app-image-cropper-modal>
        }

        <!-- Form Card -->
        <div class="glass-modal rounded-3xl p-6 sm:p-10 text-slate-200 page-enter">
          
          @if (errorMessage()) {
            <div class="mb-6 p-4 rounded-xl bg-rose-950/60 border border-rose-800/80 text-rose-300 text-xs flex items-start gap-3">
              <svg class="w-5 h-5 shrink-0 text-rose-400 mt-0.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
              </svg>
              <div>
                <strong class="font-bold">Error en el registro:</strong>
                <p class="mt-0.5">{{ errorMessage() }}</p>
                @if (errorCode() === 'ACCOUNT_ALREADY_HAS_STORES' || errorCode() === 'ACCOUNT_ALREADY_EXISTS') {
                  <div class="mt-3">
                    <a
                      routerLink="/auth/login"
                      class="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold text-white bg-sky-600 hover:bg-sky-500 shadow-md transition-all">
                      <span>Iniciar sesión</span>
                      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                      </svg>
                    </a>
                  </div>
                }
                @if (fieldErrorList().length > 0) {
                  <ul class="list-disc list-inside mt-2 space-y-0.5 text-rose-200">
                    @for (errText of fieldErrorList(); track errText) {
                      <li>{{ errText }}</li>
                    }
                  </ul>
                }
              </div>
            </div>
          }

          <form [formGroup]="form" (ngSubmit)="submit()" class="space-y-8">
            
            <!-- ── SECCIÓN 1: DATOS DEL NEGOCIO / EMPRESA ── -->
            <div class="space-y-4">
              <div class="flex items-center gap-2 pb-2 border-b border-slate-800">
                <span class="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-bold font-mono">1</span>
                <h2 class="text-sm font-bold text-white uppercase tracking-wider">Datos del Negocio / Empresa</h2>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Nombre Comercial de la Empresa / Tienda *</label>
                  <input
                    type="text"
                    formControlName="companyName"
                    (input)="onNameChange()"
                    placeholder="Ej: Panificadora San Miguel, Textil Los Andes..."
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  @if (form.controls.companyName.invalid && form.controls.companyName.touched) {
                    <p class="text-[11px] text-rose-400 mt-1">El nombre comercial es obligatorio.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Identificador / Slug URL</label>
                  <div class="flex items-center rounded-xl bg-slate-950 border border-slate-800 overflow-hidden focus-within:ring-2 focus-within:ring-sky-500">
                    <span class="text-[11px] text-slate-500 pl-3 select-none">/tienda/</span>
                    <input
                      type="text"
                      formControlName="code"
                      placeholder="panificadora-san-miguel"
                      class="w-full text-xs px-2 py-2.5 bg-transparent border-0 text-white font-mono focus:outline-none" />
                  </div>
                  <p class="text-[10px] text-slate-400 mt-0.5">Identificador único en catálogo público. Si lo dejas vacío se genera automáticamente.</p>
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Rubro / Categoría *</label>
                  <select
                    formControlName="rubro"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500">
                    @for (cat of categories; track cat) {
                      <option [value]="cat">{{ cat }}</option>
                    }
                  </select>
                </div>

                @if (form.get('rubro')?.value === 'Otro') {
                  <div class="sm:col-span-2">
                    <label class="block text-xs font-semibold text-slate-300 mb-1">Especificar rubro o giro industrial *</label>
                    <input
                      type="text"
                      formControlName="customRubro"
                      placeholder="Describe el rubro específico de tu empresa..."
                      class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  </div>
                }

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">NIT / Identificación Fiscal</label>
                  <input
                    type="text"
                    formControlName="nit"
                    placeholder="Ej: 102938475"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Teléfono Comercial</label>
                  <input
                    type="tel"
                    formControlName="contactPhone"
                    placeholder="Ej: +591 70012345"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>

                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Dirección Fiscal / Física</label>
                  <input
                    type="text"
                    formControlName="address"
                    placeholder="Ej: Av. Industrial 450, Parque Industrial..."
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                </div>

                <div class="sm:col-span-2">
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Descripción Corta para Directorio Comercial</label>
                  <textarea
                    rows="2"
                    formControlName="shortDescription"
                    placeholder="Breve reseña visible en el catálogo de proveedores y clientes..."
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500 resize-none"></textarea>
                </div>
              </div>
            </div>

            <!-- ── SECCIÓN 2: IDENTIDAD VISUAL (LOGO Y PORTADA) ── -->
            <div class="space-y-4">
              <div class="flex items-center gap-2 pb-2 border-b border-slate-800">
                <span class="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-bold font-mono">2</span>
                <h2 class="text-sm font-bold text-white uppercase tracking-wider">Identidad Visual & Personalización</h2>
              </div>

              <!-- Vista previa en vivo de la tarjeta de la tienda -->
              <div class="rounded-2xl border border-slate-800 overflow-hidden bg-slate-950 shadow-inner">
                <div class="h-28 w-full bg-slate-800 relative bg-cover bg-center"
                     [style.backgroundImage]="'url(' + resolveMediaUrl(bannerPreview() || defaultBanners[0].url) + ')'">
                  <div class="absolute -bottom-6 left-6 flex items-end gap-3">
                    <img
                      [src]="resolveMediaUrl(logoPreview() || defaultAvatars[0].url)"
                      alt="Logo Preview"
                      class="w-16 h-16 rounded-2xl border-2 border-slate-900 bg-white object-contain shadow-lg p-0.5" />
                    <div class="pb-1 bg-slate-950/80 px-2.5 py-1 rounded-lg backdrop-blur-md border border-slate-800/80">
                      <span class="font-bold text-white text-xs block leading-tight">{{ form.get('companyName')?.value || 'Nombre de tu Empresa' }}</span>
                      <span class="text-[10px] text-sky-400 font-mono block">{{ form.get('code')?.value || 'slug-de-tienda' }}</span>
                    </div>
                  </div>
                </div>
                <div class="pt-8 px-6 pb-3 flex items-center justify-between text-[11px] text-slate-400">
                  <span>Vista previa de cómo se mostrará tu tienda</span>
                  <span class="text-sky-400 font-semibold">{{ selectedPlanCode() }}</span>
                </div>
              </div>

              <div class="grid grid-cols-1 md:grid-cols-2 gap-6 pt-2">
                <!-- Selector de Avatar / Logo -->
                <div class="space-y-2">
                  <label class="block text-xs font-semibold text-slate-300">Foto de Perfil / Logo</label>
                  <div class="flex items-center gap-3">
                    <img [src]="resolveMediaUrl(logoPreview() || defaultAvatars[0].url)" class="w-12 h-12 rounded-xl border border-slate-700 bg-white p-0.5 object-contain shrink-0" />
                    <div class="flex-1 space-y-1.5">
                      <label class="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 cursor-pointer transition-colors w-full text-center">
                        <span>{{ uploadingLogo() ? 'Subiendo logotipo...' : 'Subir imagen de logo' }}</span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onLogoFileSelected($event)" class="hidden" />
                      </label>
                    </div>
                  </div>

                  <!-- Presets Avatar -->
                  <div class="pt-1">
                    <span class="text-[10px] text-slate-400 block mb-1.5">O elige un avatar temático predeterminado:</span>
                    <div class="flex items-center gap-2 overflow-x-auto pb-1">
                      @for (av of defaultAvatars; track av.id) {
                        <button
                          type="button"
                          (click)="selectPresetLogo(av.url)"
                          [title]="av.name"
                          class="w-9 h-9 rounded-xl border-2 transition-transform hover:scale-105 shrink-0 overflow-hidden bg-white p-0.5"
                          [class.border-sky-500]="selectedLogo() === av.url"
                          [class.border-slate-800]="selectedLogo() !== av.url">
                          <img [src]="resolveMediaUrl(av.url)" [alt]="av.name" class="w-full h-full object-contain" />
                        </button>
                      }
                    </div>
                  </div>
                </div>

                <!-- Selector de Portada / Banner -->
                <div class="space-y-2">
                  <label class="block text-xs font-semibold text-slate-300">Imagen de Portada / Banner</label>
                  <div class="flex items-center gap-3">
                    <div class="w-20 h-12 rounded-xl border border-slate-700 bg-slate-800 overflow-hidden shrink-0 bg-cover bg-center"
                         [style.backgroundImage]="'url(' + resolveMediaUrl(bannerPreview() || defaultBanners[0].url) + ')'"></div>
                    <div class="flex-1 space-y-1.5">
                      <label class="inline-flex items-center justify-center px-3 py-1.5 rounded-lg text-xs font-semibold bg-slate-800 hover:bg-slate-700 text-sky-300 border border-slate-700 cursor-pointer transition-colors w-full text-center">
                        <span>{{ uploadingBanner() ? 'Subiendo portada...' : 'Subir imagen de banner' }}</span>
                        <input type="file" accept="image/jpeg,image/png,image/webp" (change)="onBannerFileSelected($event)" class="hidden" />
                      </label>
                    </div>
                  </div>

                  <!-- Presets Banner -->
                  <div class="pt-1">
                    <span class="text-[10px] text-slate-400 block mb-1.5">O elige un banner predeterminado:</span>
                    <div class="grid grid-cols-5 gap-1.5">
                      @for (bn of defaultBanners; track bn.id) {
                        <button
                          type="button"
                          (click)="selectPresetBanner(bn.url)"
                          [title]="bn.name"
                          class="h-8 rounded-lg border-2 transition-transform hover:scale-105 overflow-hidden bg-cover bg-center"
                          [style.backgroundImage]="'url(' + resolveMediaUrl(bn.url) + ')'"
                          [class.border-sky-500]="selectedBanner() === bn.url"
                          [class.border-slate-800]="selectedBanner() !== bn.url">
                        </button>
                      }
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- ── SECCIÓN 3: SELECCIÓN DE PLAN Y SUSCRIPCIÓN ── -->
            <div class="space-y-4">
              <div class="flex items-center gap-2 pb-2 border-b border-slate-800">
                <span class="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-bold font-mono">3</span>
                <h2 class="text-sm font-bold text-white uppercase tracking-wider">Plan Comercial de la Tienda</h2>
              </div>
              <p class="text-xs text-slate-400">
                Cada tienda opera con su propia suscripción independiente. Puedes iniciar 100% gratis con el Plan Gratuito o seleccionar un plan avanzado.
              </p>

              <!-- Cards Grid de Planes -->
              <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
                @for (plan of availablePlans(); track plan.code) {
                  <div
                    (click)="selectPlan(plan.code)"
                    class="p-4 rounded-2xl border cursor-pointer transition-all flex flex-col justify-between space-y-3 relative group"
                    [class.border-sky-500]="selectedPlanCode() === plan.code"
                    [class.bg-sky-950/40]="selectedPlanCode() === plan.code"
                    [class.border-slate-800]="selectedPlanCode() !== plan.code"
                    [class.bg-slate-950/60]="selectedPlanCode() !== plan.code">
                    
                    @if (plan.code === 'PROFESSIONAL' || plan.code === 'PRO') {
                      <span class="absolute -top-2.5 right-4 px-2 py-0.5 rounded-full text-[9px] font-extrabold bg-sky-600 text-white uppercase tracking-wider shadow">
                        Recomendado
                      </span>
                    }

                    <div>
                      <div class="flex items-center justify-between mb-1">
                        <h3 class="font-bold text-sm text-white">{{ plan.name }}</h3>
                        <span class="w-4 h-4 rounded-full border-2 flex items-center justify-center"
                              [class.border-sky-500]="selectedPlanCode() === plan.code"
                              [class.bg-sky-500]="selectedPlanCode() === plan.code"
                              [class.border-slate-600]="selectedPlanCode() !== plan.code">
                          @if (selectedPlanCode() === plan.code) {
                            <div class="w-1.5 h-1.5 rounded-full bg-white"></div>
                          }
                        </span>
                      </div>
                      <p class="text-[11px] text-slate-400 line-clamp-2">{{ plan.description || 'Solución SaaS para gestión MRP' }}</p>

                      <!-- Precio -->
                      <div class="my-3 py-2 border-y border-slate-800/80">
                        @if (plan.code === 'FREE') {
                          <span class="text-lg font-extrabold text-white">0 USD</span>
                          <span class="text-[11px] text-slate-400 font-normal"> / para siempre</span>
                        } @else if (plan.priceOptions && plan.priceOptions.length > 0) {
                          <span class="text-lg font-extrabold text-white">{{ plan.priceOptions[0].price }} {{ plan.priceOptions[0].currency }}</span>
                          <span class="text-[11px] text-slate-400 font-normal"> / {{ formatPeriod(plan.priceOptions[0].periodUnit, plan.priceOptions[0].periodQuantity) }}</span>
                        } @else {
                          <span class="text-base font-extrabold text-white">Tarifa estándar</span>
                        }
                      </div>

                      <!-- Límites -->
                      <ul class="space-y-1 text-[11px] text-slate-300">
                        <li class="flex items-center gap-1.5">
                          <svg class="w-3.5 h-3.5 text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                          </svg>
                          <span>{{ plan.maxBranches }} Sucursal(es)</span>
                        </li>
                        <li class="flex items-center gap-1.5">
                          <svg class="w-3.5 h-3.5 text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                          </svg>
                          <span>{{ plan.maxWarehouses }} Almacén(es)</span>
                        </li>
                        <li class="flex items-center gap-1.5">
                          <svg class="w-3.5 h-3.5 text-sky-400 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 13l4 4L19 7" />
                          </svg>
                          <span>{{ plan.unlimitedProducts ? 'Productos ilimitados' : (plan.maxProducts + ' Productos máx.') }}</span>
                        </li>
                      </ul>
                    </div>

                    <!-- Duración Selector si hay varias opciones -->
                    @if (selectedPlanCode() === plan.code && plan.priceOptions && plan.priceOptions.length > 1) {
                      <div class="pt-2 border-t border-slate-800">
                        <label class="block text-[10px] font-semibold text-slate-400 mb-1">Duración del ciclo:</label>
                        <select
                          [(ngModel)]="selectedDurationId"
                          [ngModelOptions]="{standalone: true}"
                          class="w-full text-xs px-2.5 py-1.5 rounded-lg bg-slate-900 border border-slate-700 text-white">
                          @for (opt of plan.priceOptions; track opt.id) {
                            <option [value]="opt.id">
                              {{ opt.periodQuantity }} {{ opt.periodUnit }} - {{ opt.price }} {{ opt.currency }}
                            </option>
                          }
                        </select>
                      </div>
                    }
                  </div>
                }
              </div>
            </div>

            <!-- ── SECCIÓN 4: CUENTA DE USUARIO ADMINISTRADOR ── -->
            <div class="space-y-4">
              <div class="flex items-center gap-2 pb-2 border-b border-slate-800">
                <span class="w-6 h-6 rounded-full bg-sky-500/20 text-sky-400 flex items-center justify-center text-xs font-bold font-mono">4</span>
                <h2 class="text-sm font-bold text-white uppercase tracking-wider">Tu Cuenta de Administrador</h2>
              </div>

              <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Nombre *</label>
                  <input
                    type="text"
                    formControlName="firstName"
                    placeholder="Ej: Juan"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  @if (form.controls.firstName.invalid && form.controls.firstName.touched) {
                    <p class="text-[11px] text-rose-400 mt-1">El nombre es obligatorio.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Apellido *</label>
                  <input
                    type="text"
                    formControlName="lastName"
                    placeholder="Ej: Pérez"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  @if (form.controls.lastName.invalid && form.controls.lastName.touched) {
                    <p class="text-[11px] text-rose-400 mt-1">El apellido es obligatorio.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Nombre de Usuario *</label>
                  <input
                    type="text"
                    formControlName="username"
                    autocomplete="username"
                    placeholder="ej: juanperez"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white font-mono focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  @if (form.controls.username.invalid && form.controls.username.touched) {
                    <p class="text-[11px] text-rose-400 mt-1">Mínimo 3 caracteres alfanuméricos.</p>
                  }
                  @if (errorCode() === 'USERNAME_ALREADY_EXISTS' || fieldErrors()['username']) {
                    <p class="text-[11px] text-rose-400 mt-1">{{ fieldErrors()['username'] || errorMessage() }}</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Correo Electrónico Personal *</label>
                  <input
                    type="email"
                    formControlName="email"
                    autocomplete="email"
                    placeholder="juan@empresa.com"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  @if (form.controls.email.invalid && form.controls.email.touched) {
                    <p class="text-[11px] text-rose-400 mt-1">Ingrese un correo electrónico válido.</p>
                  }
                  @if (errorCode() === 'ACCOUNT_ALREADY_HAS_STORES' || errorCode() === 'ACCOUNT_ALREADY_EXISTS') {
                    <div class="mt-2 p-2.5 rounded-lg bg-rose-950/80 border border-rose-800 text-rose-300 text-[11px] space-y-1.5">
                      <p>{{ errorMessage() }}</p>
                      <a routerLink="/auth/login" class="inline-flex items-center gap-1 font-bold text-sky-400 hover:underline">
                        <span>Iniciar sesión aquí →</span>
                      </a>
                    </div>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Contraseña *</label>
                  <input
                    type="password"
                    formControlName="password"
                    autocomplete="new-password"
                    placeholder="••••••••"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  <p class="text-[10px] text-slate-400 mt-1">Mínimo 8 caracteres.</p>
                  @if (form.controls.password.invalid && form.controls.password.touched) {
                    <p class="text-[11px] text-rose-400 mt-1">La contraseña debe tener al menos 8 caracteres.</p>
                  }
                </div>

                <div>
                  <label class="block text-xs font-semibold text-slate-300 mb-1">Confirmar Contraseña *</label>
                  <input
                    type="password"
                    formControlName="confirmPassword"
                    autocomplete="new-password"
                    placeholder="••••••••"
                    class="w-full text-xs px-3.5 py-2.5 rounded-xl bg-slate-950 border border-slate-800 text-white focus:outline-none focus:ring-2 focus:ring-sky-500" />
                  @if (passwordMismatch()) {
                    <p class="text-[11px] text-rose-400 mt-1">Las contraseñas no coinciden.</p>
                  }
                </div>
              </div>
            </div>

            <!-- Submit Button (Requirement 1.1) -->
            <button
              type="submit"
              [disabled]="loading()"
              class="w-full py-3.5 px-6 rounded-2xl text-sm font-bold text-white bg-sky-600 hover:bg-sky-500 transition-all shadow-xl shadow-sky-600/30 flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed">
              @if (loading()) {
                <div class="animate-spin rounded-full h-4 w-4 border-2 border-white border-t-transparent"></div>
                <span>Creando cuenta e inicializando tienda...</span>
              } @else {
                <span>Crear cuenta como empresa</span>
                <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
                  <path stroke-linecap="round" stroke-linejoin="round" d="M13.5 4.5L21 12m0 0l-7.5 7.5M21 12H3" />
                </svg>
              }
            </button>
          </form>

          <div class="mt-6 pt-4 border-t border-slate-800/80 text-center text-xs text-slate-400">
            ¿Ya tienes una cuenta registrada?
            <a routerLink="/login" class="text-sky-400 hover:text-sky-300 font-semibold ml-1">Iniciar sesión</a>
          </div>
        </div>
      </div>
    </div>
  `
})
export class RegisterComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly auth = inject(AuthService);
  private readonly planService = inject(PublicPlanService);
  private readonly businessImageService = inject(BusinessImageService);
  private readonly router = inject(Router);
  private readonly route = inject(ActivatedRoute);

  loading = signal(false);
  uploadingLogo = signal(false);
  uploadingBanner = signal(false);
  errorMessage = signal<string | null>(null);
  fieldErrors = signal<Record<string, string>>({});
  fieldErrorList = signal<string[]>([]);

  readonly defaultAvatars = DEFAULT_AVATARS;
  readonly defaultBanners = DEFAULT_BANNERS;
  readonly categories = BUSINESS_CATEGORIES;

  selectedLogo = signal<string>(DEFAULT_AVATARS[0].url);
  selectedBanner = signal<string>(DEFAULT_BANNERS[0].url);
  logoPreview = signal<string>(DEFAULT_AVATARS[0].url);
  bannerPreview = signal<string>(DEFAULT_BANNERS[0].url);

  readonly resolveMediaUrl = resolveMediaUrl;

  showCropper = signal(false);
  cropperImageSrc = signal<string | null>(null);
  cropperType = signal<'LOGO' | 'BANNER'>('LOGO');
  cropperTitle = signal<string>('');
  errorCode = signal<string | null>(null);

  availablePlans = signal<PublicPlan[]>([]);
  selectedPlanCode = signal<string>('FREE');
  selectedDurationId = signal<number | null>(null);

  form = this.fb.group({
    companyName: ['', [Validators.required, Validators.minLength(2), Validators.maxLength(180)]],
    code: [''],
    rubro: [BUSINESS_CATEGORIES[0]],
    customRubro: [''],
    nit: [''],
    contactPhone: [''],
    address: [''],
    shortDescription: [''],
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email]],
    password: ['', [Validators.required, Validators.minLength(8)]],
    confirmPassword: ['', [Validators.required]],
  });

  ngOnInit(): void {
    // Pre-asignar avatar y banner aleatorios al inicio
    const defLogo = getRandomDefaultAvatar();
    const defBanner = getRandomDefaultBanner();
    this.selectedLogo.set(defLogo);
    this.logoPreview.set(defLogo);
    this.selectedBanner.set(defBanner);
    this.bannerPreview.set(defBanner);

    // Cargar planes disponibles
    this.planService.getPlans().subscribe({
      next: (plans) => {
        if (plans && plans.length > 0) {
          this.availablePlans.set(plans);
          // Si viene query param ?plan=...
          const paramPlan = this.route.snapshot.queryParamMap.get('plan');
          if (paramPlan && plans.some(p => p.code.toUpperCase() === paramPlan.toUpperCase())) {
            this.selectedPlanCode.set(paramPlan.toUpperCase());
          }
        } else {
          this.setFallbackPlans();
        }
      },
      error: () => {
        this.setFallbackPlans();
      }
    });
  }

  private setFallbackPlans(): void {
    this.availablePlans.set([
      {
        code: 'FREE',
        name: 'Plan Gratuito',
        description: 'Vigencia permanente sin costo para talleres artesanales y micro-producción.',
        maxBranches: 1,
        maxWarehouses: 1,
        maxProducts: 20,
        unlimitedProducts: false,
        maxInternalUsers: 2,
        unlimitedUsers: false,
        priceOptions: [],
        enabledFeatures: ['ITEMS', 'BOM', 'INVENTORY', 'MRP_CALCULATION', 'BRANCHES']
      },
      {
        code: 'BASIC',
        name: 'Plan Básico',
        description: 'Para pequeños fabricantes con múltiples líneas de producto.',
        maxBranches: 2,
        maxWarehouses: 2,
        maxProducts: 100,
        unlimitedProducts: false,
        maxInternalUsers: 5,
        unlimitedUsers: false,
        priceOptions: [
          { id: 1, periodUnit: 'MONTHS', periodQuantity: 1, price: 19.99, currency: 'USD' }
        ],
        enabledFeatures: ['ITEMS', 'BOM', 'INVENTORY', 'MRP_CALCULATION', 'BRANCHES', 'CUSTOMER_ORDERS']
      },
      {
        code: 'PROFESSIONAL',
        name: 'Plan Profesional',
        description: 'Control integral de suministros, compras y producción automatizada.',
        maxBranches: 5,
        maxWarehouses: 5,
        maxProducts: null,
        unlimitedProducts: true,
        maxInternalUsers: 15,
        unlimitedUsers: false,
        priceOptions: [
          { id: 2, periodUnit: 'MONTHS', periodQuantity: 1, price: 49.99, currency: 'USD' }
        ],
        enabledFeatures: ['ITEMS', 'BOM', 'INVENTORY', 'MRP_CALCULATION', 'BRANCHES', 'PURCHASING', 'CUSTOMER_ORDERS', 'BACKUP_RESTORE']
      }
    ]);
  }

  onNameChange(): void {
    const name = this.form.get('companyName')?.value;
    const codeCtrl = this.form.get('code');
    if (codeCtrl && !codeCtrl.dirty && name) {
      const slug = name
        .toLowerCase()
        .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
        .replace(/[^a-z0-9\s-]/g, '')
        .trim()
        .replace(/\s+/g, '-')
        .replace(/-+/g, '-')
        .substring(0, 45);
      codeCtrl.setValue(slug);
    }
  }

  selectPlan(code: string): void {
    this.selectedPlanCode.set(code);
    const plan = this.availablePlans().find(p => p.code === code);
    if (plan && plan.priceOptions && plan.priceOptions.length > 0) {
      this.selectedDurationId.set(plan.priceOptions[0].id);
    } else {
      this.selectedDurationId.set(null);
    }
  }

  formatPeriod(unit: string, qty: number): string {
    const u = unit.toLowerCase();
    if (u.includes('month') || u.includes('mes')) return qty === 1 ? 'mes' : `${qty} meses`;
    if (u.includes('year') || u.includes('año')) return qty === 1 ? 'año' : `${qty} años`;
    if (u.includes('day') || u.includes('dia')) return qty === 1 ? 'día' : `${qty} días`;
    return `${qty} ${unit}`;
  }

  selectPresetLogo(url: string): void {
    this.selectedLogo.set(url);
    this.logoPreview.set(url);
  }

  selectPresetBanner(url: string): void {
    this.selectedBanner.set(url);
    this.bannerPreview.set(url);
  }

  onLogoFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      this.errorMessage.set('Formato no permitido. Usa JPG, PNG o WEBP.');
      event.target.value = '';
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      this.errorMessage.set('La imagen supera el tamaño máximo permitido (2 MB para logotipo).');
      event.target.value = '';
      return;
    }

    this.errorMessage.set(null);
    const objUrl = URL.createObjectURL(file);
    this.cropperImageSrc.set(objUrl);
    this.cropperType.set('LOGO');
    this.cropperTitle.set('Ajustar y Recortar Logotipo (1:1)');
    this.showCropper.set(true);
    event.target.value = '';
  }

  onBannerFileSelected(event: any): void {
    const file = event.target.files?.[0];
    if (!file) return;

    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!allowed.includes(file.type.toLowerCase())) {
      this.errorMessage.set('Formato no permitido. Usa JPG, PNG o WEBP.');
      event.target.value = '';
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      this.errorMessage.set('La imagen supera el tamaño máximo permitido (5 MB para banner).');
      event.target.value = '';
      return;
    }

    this.errorMessage.set(null);
    const objUrl = URL.createObjectURL(file);
    this.cropperImageSrc.set(objUrl);
    this.cropperType.set('BANNER');
    this.cropperTitle.set('Ajustar y Recortar Portada / Banner (16:5)');
    this.showCropper.set(true);
    event.target.value = '';
  }

  onCropCancelled(): void {
    const url = this.cropperImageSrc();
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
    this.showCropper.set(false);
    this.cropperImageSrc.set(null);
  }

  onImageCropped(croppedFile: File): void {
    const url = this.cropperImageSrc();
    if (url && url.startsWith('blob:')) {
      URL.revokeObjectURL(url);
    }
    this.showCropper.set(false);
    this.cropperImageSrc.set(null);

    const type = this.cropperType();
    if (type === 'LOGO') {
      this.uploadingLogo.set(true);
      this.errorMessage.set(null);
      this.businessImageService.uploadImage(croppedFile, 'LOGO').subscribe({
        next: (uploadedUrl) => {
          this.uploadingLogo.set(false);
          this.selectedLogo.set(uploadedUrl);
          this.logoPreview.set(uploadedUrl);
        },
        error: (err) => {
          this.uploadingLogo.set(false);
          this.errorMessage.set(err.message || 'Error al subir imagen de logo');
        }
      });
    } else {
      this.uploadingBanner.set(true);
      this.errorMessage.set(null);
      this.businessImageService.uploadImage(croppedFile, 'BANNER').subscribe({
        next: (uploadedUrl) => {
          this.uploadingBanner.set(false);
          this.selectedBanner.set(uploadedUrl);
          this.bannerPreview.set(uploadedUrl);
        },
        error: (err) => {
          this.uploadingBanner.set(false);
          this.errorMessage.set(err.message || 'Error al subir imagen de banner');
        }
      });
    }
  }

  passwordMismatch(): boolean {
    const pwd = this.form.get('password')?.value;
    const confirm = this.form.get('confirmPassword')?.value;
    return !!(confirm && pwd !== confirm);
  }

  submit(): void {
    if (this.form.invalid) {
      this.form.markAllAsTouched();
      return;
    }
    if (this.passwordMismatch()) {
      return;
    }

    if (this.uploadingLogo() || this.uploadingBanner()) {
      this.errorMessage.set('Por favor espera a que finalice la subida de las imágenes antes de continuar.');
      return;
    }

    // Asegurar que no se envíe un blob: o data: URL local
    if (this.selectedLogo().startsWith('blob:') || this.selectedLogo().startsWith('data:')) {
      this.selectedLogo.set(getRandomDefaultAvatar());
    }
    if (this.selectedBanner().startsWith('blob:') || this.selectedBanner().startsWith('data:')) {
      this.selectedBanner.set(getRandomDefaultBanner());
    }

    this.loading.set(true);
    this.errorMessage.set(null);
    this.fieldErrors.set({});
    this.fieldErrorList.set([]);

    const val = this.form.getRawValue();

    // Determinar duración y precio del plan seleccionado si existe
    let periodUnit: string | undefined = undefined;
    let periodQty: number | undefined = undefined;

    const currentPlan = this.availablePlans().find(p => p.code === this.selectedPlanCode());
    if (currentPlan && currentPlan.priceOptions && currentPlan.priceOptions.length > 0) {
      const opt = currentPlan.priceOptions.find(o => o.id === this.selectedDurationId()) || currentPlan.priceOptions[0];
      periodUnit = opt.periodUnit;
      periodQty = opt.periodQuantity;
    }

    const resolvedRubro = val.rubro === 'Otro'
      ? (val.customRubro?.trim() || 'Otro')
      : (val.rubro?.trim() || undefined);

    const req: RegisterRequest = {
      username: val.username!.trim(),
      email: val.email!.trim().toLowerCase(),
      password: val.password!,
      confirmPassword: val.confirmPassword!,
      firstName: val.firstName!.trim(),
      lastName: val.lastName!.trim(),
      companyName: val.companyName!.trim(),
      organizationName: val.companyName!.trim(),
      code: val.code?.trim() || undefined,
      rubro: resolvedRubro,
      organizationRubro: resolvedRubro,
      nit: val.nit?.trim() || undefined,
      organizationNit: val.nit?.trim() || undefined,
      contactEmail: val.email!.trim().toLowerCase(),
      contactPhone: val.contactPhone?.trim() || undefined,
      address: val.address?.trim() || undefined,
      shortDescription: val.shortDescription?.trim() || undefined,
      logoUrl: this.selectedLogo() || getRandomDefaultAvatar(),
      bannerUrl: this.selectedBanner() || getRandomDefaultBanner(),
      planCode: this.selectedPlanCode(),
      billingPeriodUnit: periodUnit,
      billingPeriodQuantity: periodQty,
    };

    this.auth.register(req).subscribe({
      next: () => {
        this.loading.set(false);
        this.router.navigate(['/items']);
      },
      error: (err: any) => {
        this.loading.set(false);
        const errObj = err.error?.error;
        const code = errObj?.code || err.error?.code || null;
        this.errorCode.set(code);
        const msg = errObj?.message 
          || err.error?.message 
          || (err.status === 409 ? 'El nombre de usuario o correo ya está en uso' : 'Error al registrar la cuenta');
        this.errorMessage.set(msg);

        const fErrors: Record<string, string> = {};
        const fList: string[] = [];
        if (Array.isArray(errObj?.details)) {
          for (const item of errObj.details) {
            if (item && typeof item === 'object' && item.field && item.message) {
              fErrors[item.field] = item.message;
              fList.push(`${item.message}`);
            } else if (typeof item === 'string') {
              fList.push(item);
            }
          }
        }
        this.fieldErrors.set(fErrors);
        this.fieldErrorList.set(fList);
      }
    });
  }
}
