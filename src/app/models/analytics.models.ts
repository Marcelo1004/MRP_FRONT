export interface BiTimeseriesPoint {
  label: string;
  value: number;
  category?: string;
}

export interface BiInventoryKpi {
  totalItems: number;
  activeItems: number;
  totalPhysicalStock: number;
  totalAllocatedStock?: number;
  totalAvailableStock: number;
  lowStockCount: number;
  zeroStockCount: number;
  expiringBatchesCount?: number;
  inventoryValuationCost: number;
  itemsByType: Record<string, number>;
  topStockItems: BiTimeseriesPoint[];
}

export interface BiProductionKpi {
  totalMps: number;
  activeMps: number;
  completedMps: number;
  totalMrpRuns: number;
  successfulMrpRuns: number;
  pendingPurchaseOrders?: number;
  activeWorkOrders?: number;
  activeBoms?: number;
  finishedGoodsWithBom?: number;
  totalFinishedGoods?: number;
  totalPlannedQuantity: number;
  mpsByStatus: Record<string, number>;
}

export interface BiOrdersKpi {
  totalOrders: number;
  pendingOrders: number;
  deliveredOrders: number;
  completedOrders?: number;
  cancelledOrders: number;
  fulfillmentRate?: number;
  ordersByStatus: Record<string, number>;
  ordersTimeline: BiTimeseriesPoint[];
}

export interface BiOperationsKpi {
  totalBranches: number;
  activeBranches: number;
  totalWarehouses: number;
  activeWarehouses: number;
  totalSuppliers?: number;
  activeSuppliers?: number;
  linkedSuppliers?: number;
  totalMovementsPeriod: number;
  inboundMovementsPeriod?: number;
  outboundMovementsPeriod?: number;
  movementsByType: Record<string, number>;
}

export interface BiExecutiveKpis {
  salesRevenuePaid: number;
  paidOrdersCount: number;
  salesVariationPct: number;
  receivablesAmount: number;
  receivablesOrdersCount: number;
  averageTicket: number;
  grossMarginAmount: number | null;
  grossMarginPct: number | null;
  marginVisible: boolean;
  otifRatePct: number;
  otifOnTimeCount: number;
  otifEvaluatedCount: number;
  backlogOrdersCount: number;
  backlogAmount: number;
  overdueBacklogOrdersCount: number;
  disputesCount: number;
  disputesRatePct: number;
  outOfStockCount: number;
  lowStockCount: number;
  estimatedRestockCost: number;
  inventoryValuationCost: number;
  openPoAmount: number;
  openPoCount: number;
  overduePoCount: number;
  activeWoCount: number;
  avgWoProgressPct: number;
  overdueWoCount: number;
  expiringBatchesCount: number;
  expiredBatchesCount: number;
  expiringBatchesValue: number;
}

export interface BiOverview {
  range: string;
  baseCurrency?: string;
  calculatedAt: string;
  executive?: BiExecutiveKpis;
  inventory: BiInventoryKpi;
  production: BiProductionKpi;
  orders: BiOrdersKpi;
  operations: BiOperationsKpi;
}

export type QbeOperator =
  | 'EQ'
  | 'NE'
  | 'CONTAINS'
  | 'STARTS_WITH'
  | 'ENDS_WITH'
  | 'GT'
  | 'GTE'
  | 'LT'
  | 'LTE'
  | 'BETWEEN'
  | 'IN'
  | 'IS_NULL'
  | 'IS_NOT_NULL';

export interface QbeFieldMetadata {
  field: string;
  label: string;
  dataType: 'STRING' | 'NUMBER' | 'BOOLEAN' | 'DATE' | 'ENUM';
  allowedOperators: QbeOperator[];
  enumOptions?: string[];
}

export interface QbeEntityMetadata {
  entity: string;
  label: string;
  description: string;
  fields: QbeFieldMetadata[];
}

export interface QbeFilterCondition {
  field: string;
  operator: QbeOperator;
  value: any;
  secondaryValue?: any;
}

export interface QbeSortOrder {
  field: string;
  direction: 'ASC' | 'DESC';
}

export interface QbeQueryRequest {
  entity: string;
  filters: QbeFilterCondition[];
  sort: QbeSortOrder[];
  page: number;
  size: number;
}

export interface QbePageResult {
  entity: string;
  totalElements: number;
  totalPages: number;
  page: number;
  size: number;
  columns: string[];
  content: Record<string, any>[];
}

export interface SavedQuery {
  id: number;
  name: string;
  entityName: string;
  queryPayload: string;
  createdAt: string;
  updatedAt: string;
}

export interface SaveQueryRequest {
  name: string;
  entity: string;
  queryRequest: QbeQueryRequest;
}

export interface AiQueryRequest {
  query: string;
  scope?: string;
}

export interface AiQueryResponse {
  answer: string;
  groundedFacts: string[];
  interpretation: string;
  modelUsed: string;
  configured: boolean;
  timestamp: string;
}

export interface AiStatus {
  enabled: boolean;
  configured: boolean;
  provider: string;
  model: string;
  message: string;
}
