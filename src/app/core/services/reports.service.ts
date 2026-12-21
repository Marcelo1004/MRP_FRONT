import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { map, Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { ApiResponse } from '../../models/api.models';

export type StaticReportType =
  | 'SALES_ORDERS'
  | 'PRODUCT_PROFITABILITY'
  | 'INVENTORY_VALUATION'
  | 'KARDEX_MOVEMENTS'
  | 'PURCHASE_ORDERS'
  | 'WORK_ORDERS'
  | 'BATCHES_EXPIRATION';

export interface ReportKpi {
  label: string;
  value: string;
  hint: string;
  tone: 'info' | 'success' | 'warning' | 'danger' | 'neutral';
}

export interface ReportChartDataset {
  label: string;
  data: number[];
  color: string;
}

export interface ReportChartData {
  defaultType: 'bar' | 'line' | 'doughnut';
  labels: string[];
  datasets: ReportChartDataset[];
}

export interface ReportColumnOption {
  key: string;
  label: string;
  numeric: boolean;
  currency: boolean;
  essential: boolean;
  summable: boolean;
}

export interface ReportPreviewResponse {
  reportType: string;
  title: string;
  subtitle: string;
  organizationName: string;
  generatedAt: string;
  appliedFilters: Record<string, string>;
  kpis: ReportKpi[];
  chart: ReportChartData;
  headers: string[];
  rows: string[][];
  totalsRow: string[];
  availableColumns?: ReportColumnOption[];
  selectedColumns?: string[];
  numericColumns?: boolean[];
  summableColumns?: boolean[];
  totalRecordsMatched?: number;
  appliedRowLimit?: number | null;
  truncated?: boolean;
  truncationNotice?: string | null;
}

export interface StaticReportRequest {
  dateFrom?: string | null;
  dateTo?: string | null;
  status?: string | null;
  selectedColumns?: string[] | null;
  rowLimit?: number | null;
}

export interface DynamicColumnDef {
  key: string;
  label: string;
  numeric: boolean;
  defaultSelected: boolean;
}

export interface DynamicEntityDef {
  key: string;
  label: string;
  description: string;
  columns: DynamicColumnDef[];
  statusOptions: string[];
  supportedGroupBy: string[];
}

export interface DynamicReportMetadata {
  entities: DynamicEntityDef[];
  groupByOptions: { key: string; label: string }[];
}

export interface DynamicReportRequest {
  entity: string;
  columns: string[];
  selectedColumns?: string[];
  dateFrom?: string | null;
  dateTo?: string | null;
  groupBy?: string | null;
  status?: string | null;
  search?: string | null;
  rowLimit?: number | null;
}

export type VoiceReportAction = 'PREVIEW' | 'EXPORT_PDF' | 'EXPORT_XLSX';

export interface VoiceReportResolution {
  originalTranscript: string;
  normalizedTranscript: string;
  reportType: StaticReportType;
  reportLabel: string;
  action: VoiceReportAction;
  dateFrom: string | null;
  dateTo: string | null;
  dateRangeLabel: string;
  rowLimit: number | null;
  spokenSummary: string;
  preview: ReportPreviewResponse;
}

const BASE = `${environment.apiUrl}/reports`;

@Injectable({ providedIn: 'root' })
export class ReportsService {
  private readonly http = inject(HttpClient);

  executeVoiceCommand(transcript: string): Observable<VoiceReportResolution> {
    return this.http
      .post<ApiResponse<VoiceReportResolution>>(`${BASE}/voice-command`, { transcript })
      .pipe(map(res => res.data!));
  }

  previewStatic(type: StaticReportType, filters: StaticReportRequest): Observable<ReportPreviewResponse> {
    const body: StaticReportRequest = {
      dateFrom: filters.dateFrom || null,
      dateTo: filters.dateTo || null,
      status: filters.status && filters.status !== 'ALL' ? filters.status : null,
      selectedColumns: filters.selectedColumns && filters.selectedColumns.length > 0 ? filters.selectedColumns : null,
      rowLimit: filters.rowLimit ?? null,
    };

    return this.http
      .post<ApiResponse<ReportPreviewResponse>>(`${BASE}/static/${type}/preview`, body)
      .pipe(map(res => res.data!));
  }

  exportStatic(
    type: StaticReportType,
    filters: StaticReportRequest,
    format: 'pdf' | 'xlsx'
  ): Observable<Blob> {
    const params = new HttpParams().set('format', format);
    const body: StaticReportRequest = {
      dateFrom: filters.dateFrom || null,
      dateTo: filters.dateTo || null,
      status: filters.status && filters.status !== 'ALL' ? filters.status : null,
      selectedColumns: filters.selectedColumns && filters.selectedColumns.length > 0 ? filters.selectedColumns : null,
      rowLimit: filters.rowLimit ?? null,
    };

    return this.http.post(`${BASE}/static/${type}/export`, body, { params, responseType: 'blob' });
  }

  getDynamicMetadata(): Observable<DynamicReportMetadata> {
    return this.http
      .get<ApiResponse<DynamicReportMetadata>>(`${BASE}/dynamic/metadata`)
      .pipe(map(res => res.data!));
  }

  previewDynamic(payload: DynamicReportRequest): Observable<ReportPreviewResponse> {
    return this.http
      .post<ApiResponse<ReportPreviewResponse>>(`${BASE}/dynamic/preview`, payload)
      .pipe(map(res => res.data!));
  }

  exportDynamic(payload: DynamicReportRequest, format: 'pdf' | 'xlsx'): Observable<Blob> {
    const params = new HttpParams().set('format', format);
    return this.http.post(`${BASE}/dynamic/export`, payload, { params, responseType: 'blob' });
  }

  triggerDownload(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
