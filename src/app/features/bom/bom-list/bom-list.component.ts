import { Component, inject, signal, OnInit, HostListener } from '@angular/core';
import { CommonModule, DecimalPipe } from '@angular/common';
import { FormBuilder, FormArray, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { BomService } from '../../../core/services/bom.service';
import { ItemService } from '../../../core/services/item.service';
import { BomResponseDTO, BomCreateRequest, BomItemRequestDTO } from '../../../models/bom.models';
import { Item } from '../../../models/item.models';
import { PageResponse } from '../../../models/api.models';
import { AppSelectComponent, AppSelectOption } from '../../../shared/app-select/app-select.component';
import { ErrorModalService } from '../../../shared/error-modal/error-modal.service';
import { ToastService } from '../../../shared/toast/toast.service';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-bom-list',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule, DecimalPipe, AppSelectComponent],
  templateUrl: './bom-list.component.html',
})
export class BomListComponent implements OnInit {
  private readonly bomService = inject(BomService);
  private readonly itemService = inject(ItemService);
  private readonly fb = inject(FormBuilder);
  private readonly errorModal = inject(ErrorModalService);
  private readonly toast = inject(ToastService);
  protected readonly auth = inject(AuthService);

  // Data signals
  protected readonly page = signal<PageResponse<BomResponseDTO> | null>(null);
  protected readonly loading = signal<boolean>(true);
  protected readonly error = signal<string | null>(null);

  // Catalogs for creation
  protected readonly finishedGoods = signal<Item[]>([]);
  protected readonly rawMaterials = signal<Item[]>([]);
  protected readonly allItems = signal<Item[]>([]);

  // Modal and detail signals
  protected readonly isCreateModalOpen = signal<boolean>(false);
  protected readonly isDetailModalOpen = signal<boolean>(false);
  protected readonly selectedBomDetail = signal<BomResponseDTO | null>(null);
  protected readonly loadingDetail = signal<boolean>(false);
  protected readonly isSaving = signal<boolean>(false);
  protected readonly saveError = signal<string | null>(null);
  protected readonly editingBomId = signal<number | null>(null);

  // Reactive Form
  protected readonly bomForm: FormGroup = this.fb.group({
    code: ['', [Validators.required, Validators.maxLength(60)]],
    name: ['', [Validators.required, Validators.maxLength(200)]],
    finishedItemId: [null as number | null, [Validators.required]],
    version: ['1.0', [Validators.required, Validators.maxLength(20)]],
    baseQuantity: [1, [Validators.required, Validators.min(0.0001)]],
    notes: [''],
    items: this.fb.array([]),
  });

  get itemsArray(): FormArray {
    return this.bomForm.get('items') as FormArray;
  }

  get componentOptions(): Item[] {
    const finishedId = Number(this.bomForm.get('finishedItemId')?.value);
    return this.allItems().filter(
      item => item.id !== finishedId &&
              item.moderationStatus !== 'BLOCKED_BY_PLATFORM' &&
              item.moderationStatus !== 'BLOCKED_BY_DEPENDENCY'
    );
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

  get componentSelectOptions(): AppSelectOption[] {
    return this.componentOptions.map(item => ({
      value: item.id,
      label: `[${item.code}] ${item.name} (${item.itemType} / ${item.uom})`,
    }));
  }

  ngOnInit(): void {
    this.loadBoms();
    this.loadCatalogs();
  }

  loadBoms(page = 0): void {
    this.loading.set(true);
    this.error.set(null);
    this.bomService.getAll(page, 20).subscribe({
      next: (response) => {
        this.page.set(response);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(err.message || 'Error al cargar las recetas / BOMs');
        this.loading.set(false);
      },
    });
  }

  private loadCatalogs(): void {
    this.itemService.getAll(0, 200, 'RAW_MATERIAL').subscribe({
      next: (res) => {
        this.rawMaterials.set(res.content || []);
      },
      error: () => {},
    });

    this.itemService.getAll(0, 500).subscribe({
      next: (res) => {
        const items = res.content || [];
        this.allItems.set(items);
        this.finishedGoods.set(
          items.filter(it => it.itemType === 'FINISHED_GOOD' || it.itemType === 'WORK_IN_PROGRESS')
        );
      },
      error: () => {},
    });
  }

  openCreateModal(): void {
    this.editingBomId.set(null);
    this.bomForm.reset({
      code: '',
      name: '',
      finishedItemId: null,
      version: '1.0',
      baseQuantity: 1,
      notes: '',
    });
    this.itemsArray.clear();
    this.addItemRow(); // Start with 1 line
    this.saveError.set(null);
    this.isCreateModalOpen.set(true);
  }

  closeCreateModal(): void {
    this.isCreateModalOpen.set(false);
    this.saveError.set(null);
    this.editingBomId.set(null);
  }

  addItemRow(preset?: {
    componentItemId?: number;
    quantityRequired?: number;
    scrapPercentage?: number;
    notes?: string | null;
  }): void {
    const row = this.fb.group({
      componentItemId: [preset?.componentItemId ?? null as number | null, [Validators.required]],
      quantityRequired: [preset?.quantityRequired ?? 1, [Validators.required, Validators.min(0.0001)]],
      scrapPercentage: [preset?.scrapPercentage ?? 0, [Validators.required, Validators.min(0), Validators.max(99.99)]],
      notes: [preset?.notes ?? ''],
    });
    this.itemsArray.push(row);
  }

  removeItemRow(index: number): void {
    if (this.itemsArray.length > 1) {
      this.itemsArray.removeAt(index);
    }
  }

  onFinishedValueChange(value: string | number | null): void {
    const itemId = Number(value);
    if (!itemId) return;

    const item = this.finishedGoods().find(fg => fg.id === itemId);
    if (item && !this.bomForm.get('code')?.value) {
      this.bomForm.patchValue({
        code: `BOM-${item.code}-01`,
        name: `Receta Estándar - ${item.name}`,
      });
    }
  }

  saveBom(): void {
    this.bomForm.markAllAsTouched();
    if (this.bomForm.invalid) {
      return;
    }

    if (this.itemsArray.length === 0) {
      this.saveError.set('La receta debe contener al menos un insumo o materia prima.');
      return;
    }

    const formValue = this.bomForm.value;
    const request: BomCreateRequest = {
      code: formValue.code.trim(),
      name: formValue.name.trim(),
      finishedItemId: Number(formValue.finishedItemId),
      version: formValue.version.trim(),
      baseQuantity: Number(formValue.baseQuantity),
      notes: formValue.notes?.trim() || null,
      items: formValue.items.map((it: any): BomItemRequestDTO => ({
        componentItemId: Number(it.componentItemId),
        quantityRequired: Number(it.quantityRequired),
        scrapPercentage: Number(it.scrapPercentage || 0),
        notes: it.notes?.trim() || null,
      })),
    };

    this.isSaving.set(true);
    this.saveError.set(null);

    const editingId = this.editingBomId();
    const response = editingId != null
      ? this.bomService.update(editingId, request)
      : this.bomService.create(request);

    response.subscribe({
      next: () => {
        this.isSaving.set(false);
        this.closeCreateModal();
        this.loadBoms(this.page()?.pageNumber ?? this.page()?.number ?? 0);
        this.toast.success(editingId != null ? 'Receta actualizada correctamente.' : 'BOM creada correctamente.');
      },
      error: (err) => {
        this.isSaving.set(false);
        // El formulario permanece abierto con todos los datos cargados;
        // el modal de error solo informa para que el usuario corrija.
        this.errorModal.show(err, 'No se pudo guardar la receta');
      },
    });
  }

  openBomDetail(bom: BomResponseDTO): void {
    this.loadingDetail.set(true);
    this.selectedBomDetail.set(bom);
    this.isDetailModalOpen.set(true);

    this.bomService.getById(bom.id).subscribe({
      next: (full) => {
        this.selectedBomDetail.set(full);
        this.loadingDetail.set(false);
      },
      error: () => {
        this.loadingDetail.set(false);
      },
    });
  }

  closeDetailModal(): void {
    this.isDetailModalOpen.set(false);
    this.selectedBomDetail.set(null);
  }

  openEditModal(bom: BomResponseDTO): void {
    this.saveError.set(null);
    this.isDetailModalOpen.set(false);
    this.loadingDetail.set(true);

    this.bomService.getById(bom.id).subscribe({
      next: (full) => {
        this.editingBomId.set(full.id);
        this.bomForm.reset({
          code: full.code,
          name: full.name,
          finishedItemId: full.finishedItemId ?? full.finishedItem?.id ?? null,
          version: full.version,
          baseQuantity: full.baseQuantity,
          notes: full.notes ?? '',
        });
        this.itemsArray.clear();
        for (const comp of full.components || []) {
          this.addItemRow({
            componentItemId: comp.componentItemId,
            quantityRequired: comp.quantityRequired,
            scrapPercentage: comp.scrapPercentage,
            notes: comp.notes,
          });
        }
        if (this.itemsArray.length === 0) {
          this.addItemRow();
        }
        this.loadingDetail.set(false);
        this.isCreateModalOpen.set(true);
      },
      error: (err) => {
        this.loadingDetail.set(false);
        this.error.set(err.error?.message || 'No se pudo cargar la receta para editar.');
      },
    });
  }

  deleteBom(bom: BomResponseDTO): void {
    const confirmed = window.confirm(
      `¿Desactivar la receta "${bom.code}"? Dejará de estar disponible para producción (baja lógica, no borra el historial).`
    );
    if (!confirmed) return;

    this.bomService.deactivate(bom.id).subscribe({
      next: () => {
        if (this.isDetailModalOpen()) {
          this.closeDetailModal();
        }
        this.loadBoms(this.page()?.pageNumber ?? this.page()?.number ?? 0);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'No se pudo desactivar la receta.');
      },
    });
  }

  toggleBomStatus(bom: BomResponseDTO): void {
    this.bomService.toggleStatus(bom.id).subscribe({
      next: () => {
        this.loadBoms(this.page()?.pageNumber ?? this.page()?.number ?? 0);
      },
      error: (err) => {
        this.error.set(err.error?.message || 'No se pudo cambiar el estado de la receta.');
      },
    });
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
