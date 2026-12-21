import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { SupplierService } from '../../../core/services/supplier.service';
import { AuthService } from '../../../auth/auth.service';
import { Supplier, CreateSupplierRequest, UpdateSupplierRequest } from '../../../models/supplier.models';
import { PageResponse } from '../../../models/api.models';

@Component({
  selector: 'app-suppliers-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './suppliers-list.component.html',
})
export class SuppliersListComponent implements OnInit {
  private readonly fb = inject(FormBuilder);
  private readonly supplierSvc = inject(SupplierService);
  protected readonly auth = inject(AuthService);

  protected readonly page = signal<PageResponse<Supplier> | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal<string | null>(null);

  // Modal State
  protected readonly isModalOpen = signal(false);
  protected readonly isEditing = signal(false);
  protected readonly editingId = signal<number | null>(null);
  protected readonly submitting = signal(false);
  protected readonly formError = signal<string | null>(null);

  protected supplierForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(50)]],
    name: ['', [Validators.required, Validators.maxLength(180)]],
    legalName: [''],
    taxId: ['', [Validators.required, Validators.maxLength(50)]],
    email: ['', [Validators.email]],
    phone: [''],
    address: [''],
    contactName: [''],
  });

  @HostListener('document:keydown.escape')
  onEscape(): void {
    if (this.isModalOpen()) {
      this.closeModal();
    }
  }

  ngOnInit(): void {
    this.loadSuppliers();
  }

  protected loadSuppliers(): void {
    this.loading.set(true);
    this.error.set(null);
    this.supplierSvc.getAll().subscribe({
      next: (p) => {
        this.page.set(p);
        this.loading.set(false);
      },
      error: (e) => {
        this.error.set(e.message || 'Error al cargar los proveedores');
        this.loading.set(false);
      },
    });
  }

  protected openCreateModal(): void {
    this.isEditing.set(false);
    this.editingId.set(null);
    this.formError.set(null);
    this.supplierForm.reset({
      code: '',
      name: '',
      legalName: '',
      taxId: '',
      email: '',
      phone: '',
      address: '',
      contactName: '',
    });
    this.supplierForm.get('code')?.enable();
    this.isModalOpen.set(true);
  }

  protected openEditModal(supplier: Supplier): void {
    this.isEditing.set(true);
    this.editingId.set(supplier.id);
    this.formError.set(null);
    this.supplierForm.reset({
      code: supplier.code,
      name: supplier.name,
      legalName: supplier.legalName ?? '',
      taxId: supplier.taxId ?? '',
      email: supplier.email ?? '',
      phone: supplier.phone ?? '',
      address: supplier.address ?? '',
      contactName: supplier.contactName ?? '',
    });
    this.isModalOpen.set(true);
  }

  protected closeModal(): void {
    this.isModalOpen.set(false);
    this.submitting.set(false);
    this.formError.set(null);
    this.supplierForm.reset();
  }

  protected onSubmit(): void {
    if (this.supplierForm.invalid) {
      this.supplierForm.markAllAsTouched();
      return;
    }

    this.submitting.set(true);
    this.formError.set(null);
    const formVal = this.supplierForm.getRawValue();

    if (this.isEditing()) {
      const id = this.editingId()!;
      const updatePayload: UpdateSupplierRequest = {
        code: formVal.code.trim(),
        name: formVal.name.trim(),
        legalName: formVal.legalName?.trim() || null,
        taxId: formVal.taxId.trim(),
        email: formVal.email?.trim() || null,
        phone: formVal.phone?.trim() || null,
        address: formVal.address?.trim() || null,
        contactName: formVal.contactName?.trim() || null,
      };

      this.supplierSvc.update(id, updatePayload).subscribe({
        next: () => {
          this.submitting.set(false);
          this.closeModal();
          this.loadSuppliers();
        },
        error: (err) => {
          this.submitting.set(false);
          this.formError.set(err.error?.error?.message || err.message || 'Error al actualizar el proveedor');
        },
      });
    } else {
      const createPayload: CreateSupplierRequest = {
        code: formVal.code.trim(),
        name: formVal.name.trim(),
        legalName: formVal.legalName?.trim() || null,
        taxId: formVal.taxId.trim(),
        email: formVal.email?.trim() || null,
        phone: formVal.phone?.trim() || null,
        address: formVal.address?.trim() || null,
        contactName: formVal.contactName?.trim() || null,
      };

      this.supplierSvc.create(createPayload).subscribe({
        next: () => {
          this.submitting.set(false);
          this.closeModal();
          this.loadSuppliers();
        },
        error: (err) => {
          this.submitting.set(false);
          this.formError.set(err.error?.error?.message || err.message || 'Error al crear el proveedor');
        },
      });
    }
  }

  // Field helper getters
  protected isFieldInvalid(fieldName: string): boolean {
    const field = this.supplierForm.get(fieldName);
    return !!(field && field.invalid && (field.dirty || field.touched));
  }

  protected toggleSupplierStatus(supplier: Supplier, event?: Event): void {
    if (event) event.stopPropagation();
    this.supplierSvc.toggleStatus(supplier.id).subscribe({
      next: (updated) => {
        this.loadSuppliers();
      },
      error: (err: any) => {
        alert(err.error?.error?.message || err.message || 'Error al cambiar estado del proveedor');
      }
    });
  }

  protected deleteSupplier(supplier: Supplier, event?: Event): void {
    if (event) event.stopPropagation();
    if (!confirm(`¿Está seguro de eliminar al proveedor "${supplier.name}"? Solo se permitirá si no tiene dependencias ni artículos asociados.`)) {
      return;
    }

    this.supplierSvc.delete(supplier.id).subscribe({
      next: () => {
        this.loadSuppliers();
      },
      error: (err: any) => {
        const msg = err.error?.error?.message || err.error?.message || err.message || 'No se puede eliminar el proveedor.';
        alert(msg);
      }
    });
  }
}
