import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { PublicPlanService } from '../../../core/services/public-plan.service';
import { BusinessRegistrationService } from '../../../core/services/business-registration.service';
import { AuthService } from '../../../auth/auth.service';
import { PublicPlan, BusinessRegistrationRequest, BusinessRegistrationResponse } from '../../../models/public.models';

type Step = 1 | 2 | 3;

@Component({
  selector: 'app-business-registration',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, RouterLink],
  templateUrl: './business-registration.component.html',
})
export class BusinessRegistrationComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly planService = inject(PublicPlanService);
  private readonly registrationService = inject(BusinessRegistrationService);
  private readonly auth = inject(AuthService);

  protected readonly currentStep = signal<Step>(1);
  protected readonly plans = signal<PublicPlan[]>([]);
  protected readonly loadingPlans = signal(true);
  protected readonly submitting = signal(false);
  protected readonly errorMessage = signal<string | null>(null);
  protected readonly successData = signal<BusinessRegistrationResponse | null>(null);
  protected readonly copiedLink = signal(false);

  protected readonly categories = [
    'Panificación & Alimentos',
    'Manufactura & Industria',
    'Textil & Confección',
    'Química & Farmacéutica',
    'Muebles & Carpintería',
    'Metalmecánica',
    'Electrónica & Ensamblaje',
    'Comercio & Distribución',
    'Otro Rubro Industrial',
  ];

  // Forms
  protected readonly orgForm: FormGroup = this.fb.group({
    name: ['', [Validators.required, Validators.maxLength(180)]],
    code: ['', [
      Validators.required,
      Validators.minLength(3),
      Validators.maxLength(50),
      Validators.pattern('^[a-z0-9]+(?:-[a-z0-9]+)*$'),
    ]],
    businessCategory: ['Panificación & Alimentos', [Validators.required]],
    shortDescription: ['', [Validators.maxLength(300)]],
    contactEmail: ['', [Validators.email, Validators.maxLength(255)]],
    contactPhone: ['', [Validators.maxLength(50)]],
    address: [''],
    logoUrl: ['', [Validators.maxLength(500)]],
    bannerUrl: ['', [Validators.maxLength(500)]],
  });

  protected readonly adminForm: FormGroup = this.fb.group({
    firstName: ['', [Validators.required, Validators.maxLength(100)]],
    lastName: ['', [Validators.required, Validators.maxLength(100)]],
    username: ['', [Validators.required, Validators.minLength(3), Validators.maxLength(80)]],
    email: ['', [Validators.required, Validators.email, Validators.maxLength(255)]],
    password: ['', [Validators.required, Validators.minLength(8), Validators.maxLength(100)]],
    confirmPassword: ['', [Validators.required]],
  });

  protected readonly planForm: FormGroup = this.fb.group({
    planCode: ['BASIC', [Validators.required]],
  });

  ngOnInit(): void {
    // Escuchar cambios en el nombre del negocio para sugerir slug en 'code' si está limpio
    this.orgForm.get('name')?.valueChanges.subscribe(name => {
      const codeControl = this.orgForm.get('code');
      if (codeControl && !codeControl.dirty && name) {
        const slug = this.generateSlug(name);
        codeControl.setValue(slug, { emitEvent: false });
      }
    });

    // Cargar planes
    this.planService.getPlans().subscribe({
      next: (data) => {
        this.plans.set(data);
        this.loadingPlans.set(false);

        // Preseleccionar si viene por query param ?plan=...
        const paramPlan = this.route.snapshot.queryParamMap.get('plan');
        if (paramPlan && data.some(p => p.code.toUpperCase() === paramPlan.toUpperCase())) {
          this.planForm.patchValue({ planCode: paramPlan.toUpperCase() });
        }
      },
      error: () => this.loadingPlans.set(false),
    });
  }

  protected generateSlug(text: string): string {
    return text
      .toString()
      .toLowerCase()
      .normalize('NFD').replace(/[\u0300-\u036f]/g, '') // remove accents
      .replace(/[^a-z0-9\s-]/g, '')                     // remove invalid chars
      .trim()
      .replace(/\s+/g, '-')                            // collapse whitespace
      .replace(/-+/g, '-')                             // collapse dashes
      .substring(0, 50);
  }

  protected goToStep(step: Step): void {
    this.errorMessage.set(null);
    if (step === 2) {
      if (this.orgForm.invalid) {
        this.orgForm.markAllAsTouched();
        return;
      }
    } else if (step === 3) {
      if (this.adminForm.invalid) {
        this.adminForm.markAllAsTouched();
        return;
      }
      if (this.adminForm.value.password !== this.adminForm.value.confirmPassword) {
        this.errorMessage.set('Las contraseñas no coinciden. Por favor verifíquelas.');
        return;
      }
    }
    this.currentStep.set(step);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  protected selectedPlanInfo(): PublicPlan | undefined {
    const code = this.planForm.value.planCode;
    return this.plans().find(p => p.code === code);
  }

  protected isInvalid(form: FormGroup, field: string): boolean {
    const c = form.get(field);
    return !!(c && c.invalid && (c.dirty || c.touched));
  }

  protected onSubmit(): void {
    if (this.orgForm.invalid || this.adminForm.invalid || this.planForm.invalid) {
      this.errorMessage.set('Hay campos con errores. Por favor revise los pasos anteriores.');
      return;
    }

    if (this.adminForm.value.password !== this.adminForm.value.confirmPassword) {
      this.errorMessage.set('Las contraseñas no coinciden.');
      return;
    }

    this.submitting.set(true);
    this.errorMessage.set(null);

    const orgVal = this.orgForm.value;
    const adminVal = this.adminForm.value;
    const planVal = this.planForm.value;

    const request: BusinessRegistrationRequest = {
      organization: {
        name: orgVal.name.trim(),
        code: orgVal.code.trim().toLowerCase(),
        shortDescription: orgVal.shortDescription ? orgVal.shortDescription.trim() : undefined,
        businessCategory: orgVal.businessCategory ? orgVal.businessCategory.trim() : undefined,
        contactEmail: orgVal.contactEmail ? orgVal.contactEmail.trim() : undefined,
        contactPhone: orgVal.contactPhone ? orgVal.contactPhone.trim() : undefined,
        address: orgVal.address ? orgVal.address.trim() : undefined,
        logoUrl: orgVal.logoUrl ? orgVal.logoUrl.trim() : undefined,
        bannerUrl: orgVal.bannerUrl ? orgVal.bannerUrl.trim() : undefined,
      },
      admin: {
        firstName: adminVal.firstName.trim(),
        lastName: adminVal.lastName.trim(),
        username: adminVal.username.trim(),
        email: adminVal.email.trim().toLowerCase(),
        password: adminVal.password,
      },
      planCode: planVal.planCode,
    };

    this.registrationService.register(request).subscribe({
      next: (response) => {
        this.submitting.set(false);
        this.successData.set(response);
        window.scrollTo({ top: 0, behavior: 'smooth' });
      },
      error: (err) => {
        this.submitting.set(false);
        this.errorMessage.set(this.extractError(err));
      },
    });
  }

  protected copyLoginLink(): void {
    const data = this.successData();
    if (!data) return;
    const url = `${window.location.origin}/login?user=${encodeURIComponent(data.adminUsername)}`;
    navigator.clipboard.writeText(url).then(() => {
      this.copiedLink.set(true);
      setTimeout(() => this.copiedLink.set(false), 3000);
    });
  }

  protected loginNow(): void {
    const data = this.successData();
    if (!data) return;
    const pwd = this.adminForm.value.password;
    if (pwd) {
      this.submitting.set(true);
      this.auth.login({ username: data.adminUsername, password: pwd }).subscribe({
        next: () => {
          this.submitting.set(false);
          this.router.navigate(['/items']);
        },
        error: () => {
          this.submitting.set(false);
          this.router.navigate(['/login'], { queryParams: { user: data.adminUsername } });
        }
      });
    } else {
      this.router.navigate(['/login'], { queryParams: { user: data.adminUsername } });
    }
  }

  private extractError(err: any): string {
    if (!err) return 'Ocurrió un error inesperado al procesar el registro.';
    const apiError = err.error?.error;
    if (apiError) {
      if (Array.isArray(apiError.details) && apiError.details.length > 0) {
        return apiError.details.join('. ');
      }
      if (apiError.message) return apiError.message;
    }
    if (err.error?.message) return err.error.message;
    return err.message || 'Error al comunicarse con el servidor.';
  }
}
