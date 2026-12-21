import { Supplier } from './supplier.models';

// ── Enums ─────────────────────────────────────────────────────────
export type ItemType = 'RAW_MATERIAL' | 'WORK_IN_PROGRESS' | 'FINISHED_GOOD';
export type ItemUom = 'KG' | 'G' | 'L' | 'ML' | 'M' | 'CM' | 'UNIT';
export type CurrencyCode = 'BOB' | 'USD' | 'EUR' | 'GBP' | 'BRL' | 'ARS' | 'CLP' | 'PEN' | 'MXN' | 'CNY';

export interface CurrencyOption {
  code: CurrencyCode;
  symbol: string;
  label: string;
}

export const SUPPORTED_CURRENCIES: CurrencyOption[] = [
  { code: 'BOB', symbol: 'Bs', label: 'BOB (Bs) — Boliviano' },
  { code: 'USD', symbol: '$', label: 'USD ($) — Dólar estadounidense' },
  { code: 'EUR', symbol: '€', label: 'EUR (€) — Euro' },
  { code: 'GBP', symbol: '£', label: 'GBP (£) — Libra esterlina' },
  { code: 'BRL', symbol: 'R$', label: 'BRL (R$) — Real brasileño' },
  { code: 'ARS', symbol: '$', label: 'ARS ($) — Peso argentino' },
  { code: 'CLP', symbol: '$', label: 'CLP ($) — Peso chileno' },
  { code: 'PEN', symbol: 'S/', label: 'PEN (S/) — Sol peruano' },
  { code: 'MXN', symbol: '$', label: 'MXN ($) — Peso mexicano' },
  { code: 'CNY', symbol: '¥', label: 'CNY (¥) — Yuan chino' },
];

export function formatItemCurrency(amount: number | null | undefined, currencyCode?: string | null): string {
  const code = (currencyCode || 'BOB').toUpperCase() as CurrencyCode;
  const opt = SUPPORTED_CURRENCIES.find(c => c.code === code) || SUPPORTED_CURRENCIES[0];
  const value = Number(amount ?? 0).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 4 });
  return `${opt.symbol} ${value}`;
}

export interface ItemStockDetail {
  warehouseId: number;
  warehouseCode: string;
  warehouseName: string;
  physicalStock: number;
  allocatedStock: number;
  availableStock: number;
}

// ── DTOs ──────────────────────────────────────────────────────────
export interface Item {
  id: number;
  uuid: string;
  code: string;
  name: string;
  description: string | null;
  itemType: ItemType;
  uom: ItemUom;
  safetyStock: number;
  leadTimeDays: number;
  standardCost: number;
  costCurrency?: string;
  salePrice?: number | null;
  saleCurrency?: string;
  expirationDate?: string | null;
  allowBackorder?: boolean;
  preferredSupplier: Supplier | null;
  totalPhysicalStock: number;
  totalAvailableStock: number;
  stocks?: ItemStockDetail[];
  imageUrl?: string | null;
  moderationStatus?: string | null;
  moderationReason?: string | null;
  imageModerationStatus?: string | null;
  imageModerationReason?: string | null;
  isActive: boolean;
  active?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateItemRequest {
  code?: string;
  name: string;
  description?: string | null;
  itemType: ItemType;
  uom: ItemUom;
  safetyStock: number;
  leadTimeDays: number;
  standardCost: number;
  costCurrency?: string;
  salePrice?: number | null;
  saleCurrency?: string;
  expirationDate?: string | null;
  allowBackorder?: boolean;
  preferredSupplierId?: number | null;
}

export interface UpdateItemRequest extends CreateItemRequest {}

export const ITEM_TYPE_LABELS: Record<ItemType, string> = {
  RAW_MATERIAL:  'Materia Prima',
  FINISHED_GOOD: 'Producto Terminado',
  WORK_IN_PROGRESS: 'Producto en Proceso (WIP)',
};

export const ITEM_UOM_LABELS: Record<ItemUom, string> = {
  KG:   'Kilogramos (KG)',
  G:    'Gramos (G)',
  L:    'Litros (L)',
  ML:   'Mililitros (ML)',
  M:    'Metros (M)',
  CM:   'Centímetros (CM)',
  UNIT: 'Unidades (UNIT)',
};
