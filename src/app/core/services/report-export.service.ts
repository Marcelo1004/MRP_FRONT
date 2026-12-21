import { inject, Injectable } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { environment } from '../../../environments/environment';

@Injectable({ providedIn: 'root' })
export class ReportExportService {
  private readonly http = inject(HttpClient);

  download(endpointPath: string, format: 'pdf' | 'xlsx', baseFilename: string): void {
    const params = new HttpParams().set('format', format);
    const url = `${environment.apiUrl}${endpointPath}`;
    this.http.get(url, { params, responseType: 'blob' }).subscribe({
      next: (blob) => {
        const objectUrl = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = objectUrl;
        link.download = `${baseFilename}.${format}`;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(objectUrl);
      },
      error: () => {
        alert(`No se pudo descargar el reporte en formato ${format.toUpperCase()}.`);
      },
    });
  }

  exportPurchaseOrders(format: 'pdf' | 'xlsx'): void {
    this.download('/reports/purchase-orders/export', format, 'ordenes_compra');
  }

  exportWorkOrders(format: 'pdf' | 'xlsx'): void {
    this.download('/reports/work-orders/export', format, 'ordenes_fabricacion');
  }
}
