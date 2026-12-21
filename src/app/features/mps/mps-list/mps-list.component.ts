import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, FormArray, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { MpsService } from '../../../core/services/mps.service';
import { ItemService } from '../../../core/services/item.service';
import { MpsResponseDTO, MpsCreateRequest, MpsDetailRequestDTO, MpsStatus } from '../../../models/mps.models';
import { Item } from '../../../models/item.models';
import { PageResponse } from '../../../models/api.models';
import { AppSelectComponent, AppSelectOption } from '../../../shared/app-select/app-select.component';
import { ErrorModalService } from '../../../shared/error-modal/error-modal.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-mps-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DecimalPipe, AppSelectComponent],
  templateUrl: './mps-list.component.html',
})
export class MpsListComponent implements OnInit {
  private readonly mpsService = inject(MpsService);
  private readonly itemService = inject(ItemService);
  private readonly fb = inject(FormBuilder);
  private readonly errorModal = inject(ErrorModalService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  protected readonly page = signal<PageResponse<MpsResponseDTO> | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);

  protected readonly finishedGoods = signal<Item[]>([]);

  protected readonly isCreateModalOpen = signal<boolean>(false);
  protected readonly isDetailModalOpen = signal<boolean>(false);
  protected readonly selectedMps = signal<MpsResponseDTO | null>(null);
  protected readonly loadingDetail = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly editingId = signal<number | null>(null);
  protected readonly actionError = signal<string | null>(null);

  protected readonly mpsForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(60)]],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    startDate: ['', [Validators.required]],
    endDate: ['', [Validators.required]],
    status: ['DRAFT' as MpsStatus],
    details: this.fb.array([]),
  });

  get detailsArray(): FormArray {
    return this.mpsForm.get('details') as FormArray;
  }

  get finishedItemSelectOptions(): AppSelectOption[] {
    return this.finishedGoods()
      .filter(
        item => item.moderationStatus !== 'BLOCKED_BY_PLATFORM' &&
                item.moderationStatus !== 'BLOCKED_BY_DEPENDENCY'
      )
      .map(item => ({
        value: item.id,
        label: `[${item.code}] ${item.name} (${item.uom})`,
      }));
  }

  ngOnInit(): void {
    this.loadMps();
    this.itemService.getAll(0, 500, 'FINISHED_GOOD').subscribe({
      next: (res) => this.finishedGoods.set(res.content || []),
      error: () => {},
    });
  }

  loadMps(page = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.mpsService.getAll(page, 20).subscribe({
      next: (response) => {
        this.page.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.message || 'Error al cargar el plan de producción (MPS)');
        this.loading.set(false);
      },
    });
  }

  private defaultPeriod(): { start: string; end: string } {
    const start = new Date();
    const end = new Date();
    end.setDate(end.getDate() + 89);
    const iso = (d: Date) => d.toISOString().slice(0, 10);
    return { start: iso(start), end: iso(end) };
  }

  openCreateModal(): void {
    const period = this.defaultPeriod();
    this.editingId.set(null);
    this.mpsForm.reset({
      code: '',
      name: '',
      startDate: period.start,
      endDate: period.end,
      status: 'DRAFT',
    });
    this.detailsArray.clear();
    this.addDetailRow();
    this.saveError.set(null);
    this.isCreateModalOpen.set(true);
  }

  openEditModal(mps: MpsResponseDTO): void {
    this.saveError.set(null);
    this.isDetailModalOpen.set(false);
    this.loadingDetail.set(true);

    this.mpsService.getById(mps.id).subscribe({
      next: (full) => {
        this.editingId.set(full.id);
        this.mpsForm.reset({
          code: full.code,
          name: full.name,
          startDate: full.startDate,
          endDate: full.endDate,
          status: full.status === 'CLOSED' ? 'DRAFT' : full.status,
        });
        this.detailsArray.clear();
        for (const detail of full.details || []) {
          this.detailsArray.push(this.buildDetailRow(detail));
        }
        if (this.detailsArray.length === 0) {
          this.addDetailRow();
        }
        this.loadingDetail.set(false);
        this.isCreateModalOpen.set(true);
      },
      error: (err) => {
        this.loadingDetail.set(false);
        this.actionError.set(err.error?.message || 'No se pudo cargar el MPS para editar.');
      },
    });
  }

  closeCreateModal(): void {
    this.isCreateModalOpen.set(false);
    this.saveError.set(null);
    this.editingId.set(null);
  }

  private buildDetailRow(detail?: MpsDetailRequestDTO): FormGroup {
    return this.fb.group({
      itemId: [detail ? detail.itemId : null as number | null, [Validators.required]],
      plannedQuantity: [detail ? detail.plannedQuantity : 1, [Validators.required, Validators.min(0.0001)]],
      requiredDate: [detail ? detail.requiredDate : '', [Validators.required]],
    });
  }

  addDetailRow(): void {
    this.detailsArray.push(this.buildDetailRow());
  }

  removeDetailRow(index: number): void {
    if (this.detailsArray.length > 1) {
      this.detailsArray.removeAt(index);
    }
  }

  get periodInvalid(): boolean {
    const start = this.mpsForm.get('startDate')?.value;
    const end = this.mpsForm.get('endDate')?.value;
    return !!start && !!end && start > end;
  }

  saveMps(): void {
    this.mpsForm.markAllAsTouched();
    if (this.mpsForm.invalid || this.periodInvalid) {
      return;
    }
    if (this.detailsArray.length === 0) {
      this.saveError.set('El plan debe contener al menos una línea de detalle.');
      return;
    }

    const formValue = this.mpsForm.value;
    const start: string = formValue.startDate;
    const end: string = formValue.endDate;

    const details: MpsDetailRequestDTO[] = formValue.details.map((d: any) => ({
      itemId: Number(d.itemId),
      plannedQuantity: Number(d.plannedQuantity),
      requiredDate: d.requiredDate,
    }));

    for (const detail of details) {
      if (!detail.requiredDate || detail.requiredDate < start || detail.requiredDate > end) {
        this.saveError.set(`La fecha requerida de cada línea debe estar dentro del período del plan (${start} - ${end}).`);
        return;
      }
    }

    const request: MpsCreateRequest = {
      code: formValue.code.trim(),
      name: formValue.name.trim(),
      startDate: start,
      endDate: end,
      status: (formValue.status as MpsStatus) || 'DRAFT',
      details,
    };

    this.isSaving.set(true);
    this.saveError.set(null);

    const editing = this.editingId();
    const response = editing != null
      ? this.mpsService.update(editing, request)
      : this.mpsService.create(request);

    response.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeCreateModal();
        this.loadMps(this.page()?.pageNumber ?? this.page()?.number ?? 0);
        this.toast.success(editing != null ? 'Plan MPS actualizado correctamente.' : 'Plan MPS guardado.');
      },
      error: (err) => {
        this.isSaving.set(false);
        // El formulario permanece abierto con todas las líneas cargadas;
        // el modal de error solo informa para que el usuario corrija.
        this.errorModal.show(err, 'No se pudo guardar el plan');
      },
    });
  }

  openMpsDetail(mps: MpsResponseDTO): void {
    this.loadingDetail.set(true);
    this.selectedMps.set(mps);
    this.isDetailModalOpen.set(true);
    this.actionError.set(null);

    this.mpsService.getById(mps.id).subscribe({
      next: (full) => {
        this.selectedMps.set(full);
        this.loadingDetail.set(false);
      },
      error: () => this.loadingDetail.set(false),
    });
  }

  closeDetailModal(): void {
    this.isDetailModalOpen.set(false);
    this.selectedMps.set(null);
  }

  closeMps(mps: MpsResponseDTO): void {
    const confirmed = window.confirm(
      `¿Cerrar el plan "${mps.code}"? Se marcará como CLOSED y quedará como registro histórico (no se puede reabrir).`
    );
    if (!confirmed) return;

    this.actionError.set(null);
    this.mpsService.close(mps.id).subscribe({
      next: () => {
        if (this.isDetailModalOpen()) {
          this.closeDetailModal();
        }
        this.loadMps(this.page()?.pageNumber ?? this.page()?.number ?? 0);
      },
      error: (err) => {
        this.actionError.set(err.error?.message || 'No se pudo cerrar el plan.');
      },
    });
  }

  statusLabel(status: MpsStatus): string {
    switch (status) {
      case 'DRAFT': return 'Borrador';
      case 'ACTIVE': return 'Activo';
      case 'CLOSED': return 'Cerrado';
      default: return status;
    }
  }

  totalPlanned(mps: MpsResponseDTO | null): number {
    if (!mps?.details?.length) return 0;
    return mps.details.reduce((acc, d) => acc + (Number(d.plannedQuantity) || 0), 0);
  }

  @HostListener('keydown.escape')
  onEscape(): void {
    if (this.isCreateModalOpen()) {
      this.closeCreateModal();
    } else if (this.isDetailModalOpen()) {
      this.closeDetailModal();
    }
  }
}
