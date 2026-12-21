import {
 Component,
 ElementRef,
 EventEmitter,
 HostListener,
 Input,
 Output,
 ViewChild,
 forwardRef,
 signal,
 computed,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { ControlValueAccessor, NG_VALUE_ACCESSOR } from '@angular/forms';

export interface AppSelectOption {
 value: string | number;
 label: string;
 disabled?: boolean;
}

/**
 * Fase B (B7): select moderno como ControlValueAccessor.
 *
 * Sin librerías UI pesadas. Soporta reactive forms (formControlName),
 * disabled (setDisabledState), required (validadores del padre),
 * placeholder, label personalizada, búsqueda (>8 opciones o [searchable]),
 * teclado completo (ArrowDown/Up, Enter, Escape, Tab) y ARIA combobox
 * (aria-expanded/controls/activedescendant).
 *
 * El panel usa posicionamiento absoluto con z-index 1000 (por encima de
 * modales z-50), ancho alineado al trigger, abre hacia arriba si no hay
 * espacio y tiene scroll interno. Nunca provoca scroll horizontal.
 */
@Component({
 selector: 'app-select',
 standalone: true,
 imports: [CommonModule],
 providers: [
 {
 provide: NG_VALUE_ACCESSOR,
 useExisting: forwardRef(() => AppSelectComponent),
 multi: true,
 },
 ],
 template: `
 @if (label) {
 <label class="form-label" [for]="triggerId">
 {{ label }}
 @if (required) {
 <span class="text-red-500" aria-hidden="true"> *</span>
 }
 </label>
 }

 <div class="app-select" [class.open]="open()" [class.is-invalid]="invalid">
 <button
 #trigger
 type="button"
 class="app-select-trigger"
 [id]="triggerId"
 role="combobox"
 [attr.aria-haspopup]="'listbox'"
 [attr.aria-expanded]="open()"
 [attr.aria-controls]="open() ? listboxId : null"
 [attr.aria-activedescendant]="open() && activeIndex() >= 0 ? optionId(activeIndex()) : null"
 [attr.aria-label]="ariaLabel || label || placeholder"
 [disabled]="disabledState()"
 (click)="toggle($event)"
 (blur)="onTriggerBlur()"
 (keydown)="onTriggerKeydown($event)">
 <span class="app-select-value" [class.is-placeholder]="!hasValue()">
 {{ displayValue() }}
 </span>
 <svg class="app-select-chevron w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
 <path stroke-linecap="round" stroke-linejoin="round" d="M19.5 8.25l-7.5 7.5-7.5-7.5" />
 </svg>
 </button>

 @if (open()) {
 <div class="app-select-panel" [class.open-up]="openUp()">
 @if (searchEnabled()) {
 <div class="app-select-search">
 <input
 #searchInput
 type="text"
 [placeholder]="searchPlaceholder"
 [attr.aria-label]="searchPlaceholder"
 [value]="query()"
 (input)="onSearchInput($event)"
 (keydown)="onSearchKeydown($event)" />
 </div>
 }

 <ul class="app-select-options" role="listbox" [id]="listboxId" [attr.aria-label]="ariaLabel || label || placeholder">
 @for (opt of filteredOptions(); track opt.value; let i = $index) {
 <li
 [id]="optionId(i)"
 class="app-select-option"
 role="option"
 [attr.aria-selected]="isSelected(opt)"
 [attr.aria-disabled]="opt.disabled ? 'true' : null"
 [class.active]="i === activeIndex()"
 (click)="select(opt)"
 (mouseenter)="setActive(i)">
 <span class="truncate">{{ opt.label }}</span>
 @if (isSelected(opt)) {
 <svg class="w-4 h-4 shrink-0" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2" aria-hidden="true">
 <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
 </svg>
 }
 </li>
 } @empty {
 <li class="app-select-empty" role="presentation">
 @if (query()) {
 Sin resultados para "{{ query() }}"
 } @else {
 No hay opciones disponibles
 }
 </li>
 }
 </ul>
 </div>
 }
 </div>
 `,
})
export class AppSelectComponent implements ControlValueAccessor {
 // ── Inputs ────────────────────────────────────────────────────
 readonly optionsSignal = signal<AppSelectOption[]>([]);

 @Input()
 set options(val: AppSelectOption[] | null | undefined) {
 this.optionsSignal.set(val ?? []);
 }
 get options(): AppSelectOption[] {
 return this.optionsSignal();
 }

 @Input() label: string | null = null;
 @Input() placeholder = 'Seleccione una opción';
 @Input() searchPlaceholder = 'Buscar...';
 /** Número mínimo de opciones para mostrar búsqueda (si searchable no está forzado). */
 @Input() searchThreshold = 8;
 /** null = automático (> searchThreshold). true/false fuerza. */
 @Input() searchable: boolean | null = null;
 @Input() required = false;
 @Input() ariaLabel: string | null = null;
 @Input() invalid = false;

 @Input()
 set disabled(val: boolean) {
 this.setDisabledState(val);
 }
 get disabled(): boolean {
 return this.disabledState();
 }

 readonly disabledState = signal(false);

 /** Emite cuando el usuario selecciona una opción (no emite writeValue). */
 @Output() valueChange = new EventEmitter<string | number>();

 // ── Estado ────────────────────────────────────────────────────
 readonly open = signal(false);
 readonly openUp = signal(false);
 readonly query = signal('');
 readonly activeIndex = signal(-1);

 private internalValue: string | number | null = null;

 readonly value = signal<string | number | null>(null);

 readonly hasValue = computed(() => this.value() !== null && this.value() !== undefined && this.value() !== '');

 readonly searchEnabled = computed(() => {
 if (this.searchable !== null) {
 return this.searchable;
 }
 return this.optionsSignal().length > this.searchThreshold;
 });

 readonly filteredOptions = computed<AppSelectOption[]>(() => {
 const q = this.query().trim().toLowerCase();
 const list = this.optionsSignal();
 if (!q) {
 return list;
 }
 return list.filter(o => o.label.toLowerCase().includes(q));
 });

 readonly displayValue = computed(() => {
 const v = this.value();
 if (v === null || v === undefined || v === '') {
 return this.placeholder;
 }
 const found = this.optionsSignal().find(o => this.same(o.value, v));
 return found ? found.label : String(v);
 });

 @ViewChild('trigger') private trigger?: ElementRef<HTMLButtonElement>;
 @ViewChild('searchInput') private searchInput?: ElementRef<HTMLInputElement>;

 private uid = `asel-${Math.random().toString(36).slice(2, 9)}`;
 readonly triggerId = `${this.uid}-trigger`;
 readonly listboxId = `${this.uid}-listbox`;

 constructor(
 private readonly elementRef: ElementRef<HTMLElement>,
 ) {}

 // ── ControlValueAccessor ──────────────────────────────────────
 private onChange: (value: string | number | null) => void = () => {};
 private onTouched: () => void = () => {};

 writeValue(value: string | number | null): void {
 this.internalValue = value ?? null;
 this.value.set(this.internalValue);
 }

 registerOnChange(fn: (value: string | number | null) => void): void {
 this.onChange = fn;
 }

 registerOnTouched(fn: () => void): void {
 this.onTouched = fn;
 }

 setDisabledState(isDisabled: boolean): void {
 this.disabledState.set(isDisabled);
 if (isDisabled && this.open()) {
 this.close(false);
 }
 }

 onTriggerBlur(): void {
 if (!this.open()) {
 this.onTouched();
 }
 }

 // ── Interacción ───────────────────────────────────────────────
 toggle(event?: Event): void {
 event?.stopPropagation();
 if (this.disabledState()) {
 return;
 }
 if (this.open()) {
 this.close();
 } else {
 this.openPanel();
 }
 }

 openPanel(): void {
 if (this.disabledState()) {
 return;
 }
 this.query.set('');
 this.computePlacement();
 this.open.set(true);

 const selectedIndex = this.options.findIndex(o => this.same(o.value, this.value()));
 this.activeIndex.set(selectedIndex >= 0 ? selectedIndex : 0);

 // Foco: al campo de búsqueda si existe, si no al trigger
 setTimeout(() => {
 if (this.searchEnabled()) {
 this.searchInput?.nativeElement.focus();
 } else {
 this.trigger?.nativeElement.focus();
 }
 this.scrollActiveIntoView();
 });
 }

 close(restoreFocus = true): void {
 if (!this.open()) {
 return;
 }
 this.open.set(false);
 this.query.set('');
 this.activeIndex.set(-1);
 this.onTouched();
 if (restoreFocus) {
 this.trigger?.nativeElement.focus();
 }
 }

 select(option: AppSelectOption): void {
 if (option.disabled) {
 return;
 }
 this.internalValue = option.value;
 this.value.set(option.value);
 this.onChange(option.value);
 this.onTouched();
 this.close();
 this.valueChange.emit(option.value);
 }

 setActive(index: number): void {
 const list = this.filteredOptions();
 if (index < 0 || index >= list.length) {
 return;
 }
 this.activeIndex.set(index);
 this.scrollActiveIntoView();
 }

 onSearchInput(event: Event): void {
 const text = (event.target as HTMLInputElement).value;
 this.query.set(text);
 this.activeIndex.set(this.filteredOptions().length > 0 ? 0 : -1);
 }

 // ── Teclado ───────────────────────────────────────────────────
 onTriggerKeydown(event: KeyboardEvent): void {
 switch (event.key) {
 case 'ArrowDown':
 event.preventDefault();
 if (!this.open()) {
 this.openPanel();
 } else {
 this.moveActive(1);
 }
 break;
 case 'ArrowUp':
 event.preventDefault();
 if (!this.open()) {
 this.openPanel();
 this.activeIndex.set(Math.max(this.filteredOptions().length - 1, 0));
 } else {
 this.moveActive(-1);
 }
 break;
 case 'Enter':
 case ' ':
 event.preventDefault();
 if (!this.open()) {
 this.openPanel();
 } else {
 this.selectActive();
 }
 break;
 case 'Escape':
 if (this.open()) {
 event.preventDefault();
 event.stopPropagation();
 this.close();
 }
 break;
 case 'Tab':
 // Tab cierra y deja continuar la navegación natural
 if (this.open()) {
 this.close(false);
 }
 break;
 }
 }

 onSearchKeydown(event: KeyboardEvent): void {
 switch (event.key) {
 case 'ArrowDown':
 event.preventDefault();
 this.moveActive(1);
 break;
 case 'ArrowUp':
 event.preventDefault();
 this.moveActive(-1);
 break;
 case 'Enter':
 event.preventDefault();
 this.selectActive();
 break;
 case 'Escape':
 event.preventDefault();
 event.stopPropagation();
 this.close();
 break;
 case 'Tab':
 if (this.open()) {
 this.close(false);
 }
 break;
 }
 }

 private moveActive(delta: number): void {
 const list = this.filteredOptions();
 if (list.length === 0) {
 return;
 }
 let next = this.activeIndex() + delta;
 if (next < 0) {
 next = list.length - 1;
 } else if (next >= list.length) {
 next = 0;
 }
 this.setActive(next);
 }

 private selectActive(): void {
 const list = this.filteredOptions();
 const index = this.activeIndex();
 if (index >= 0 && index < list.length) {
 this.select(list[index]);
 }
 }

 // ── Cierre por clic externo / resize ──────────────────────────
 @HostListener('document:keydown', ['$event'])
 onDocumentKeydown(event: KeyboardEvent): void {
 if (event.key === 'Escape' && this.open()) {
 // Respaldo si el foco quedó fuera del componente
 this.close();
 }
 }

 @HostListener('document:click', ['$event'])
 onDocumentClick(event: MouseEvent): void {
 if (!this.open()) {
 return;
 }
 const target = event.target as Node | null;
 if (target && !this.elementRef.nativeElement.contains(target)) {
 this.close(false);
 }
 }

 @HostListener('window:resize')
 onWindowResize(): void {
 if (this.open()) {
 this.close(false);
 }
 }

 // ── Utilidades ────────────────────────────────────────────────
 optionId(index: number): string {
 return `${this.uid}-opt-${index}`;
 }

 isSelected(option: AppSelectOption): boolean {
 return this.value() !== null && this.value() !== undefined && this.same(option.value, this.value());
 }

 private same(a: string | number | null | undefined, b: string | number | null | undefined): boolean {
 if (a === null || a === undefined || b === null || b === undefined) {
 return a === b;
 }
 return String(a) === String(b);
 }

 private computePlacement(): void {
 const el = this.trigger?.nativeElement;
 if (!el) {
 this.openUp.set(false);
 return;
 }
 const rect = el.getBoundingClientRect();
 const spaceBelow = window.innerHeight - rect.bottom;
 const spaceAbove = rect.top;
 const needed = 240; // altura aproximada del panel
 this.openUp.set(spaceBelow < needed && spaceAbove > spaceBelow);
 }

 private scrollActiveIntoView(): void {
 const index = this.activeIndex();
 if (index < 0) {
 return;
 }
 const el = document.getElementById(this.optionId(index));
 el?.scrollIntoView({ block: 'nearest' });
 }
}