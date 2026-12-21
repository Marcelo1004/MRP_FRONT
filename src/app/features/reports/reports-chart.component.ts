import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  inject,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { Chart, ChartConfiguration, registerables } from 'chart.js';
import { ReportChartData } from '../../core/services/reports.service';
import { ThemeService } from '../../core/services/theme.service';

Chart.register(...registerables);

const PALETTE = ['#0284c7', '#10b981', '#6366f1', '#f59e0b', '#06b6d4', '#ec4899', '#8b5cf6', '#ef4444'];

@Component({
  selector: 'app-reports-chart',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="relative w-full h-[300px] sm:h-[340px]">
      <canvas #chartCanvas></canvas>
    </div>
  `,
})
export class ReportsChartComponent implements AfterViewInit, OnChanges, OnDestroy {
  @ViewChild('chartCanvas') private canvasRef?: ElementRef<HTMLCanvasElement>;
  @Input({ required: true }) chartData!: ReportChartData;
  @Input() chartType: 'bar' | 'line' | 'doughnut' = 'bar';

  private readonly themeService = inject(ThemeService);
  private chartInstance?: Chart;

  ngAfterViewInit(): void {
    this.renderChart();
  }

  ngOnChanges(_changes: SimpleChanges): void {
    if (this.canvasRef) {
      this.renderChart();
    }
  }

  ngOnDestroy(): void {
    this.destroyChart();
  }

  private destroyChart(): void {
    if (this.chartInstance) {
      this.chartInstance.destroy();
      this.chartInstance = undefined;
    }
  }

  private renderChart(): void {
    if (!this.canvasRef || !this.chartData) return;
    this.destroyChart();

    const ctx = this.canvasRef.nativeElement.getContext('2d');
    if (!ctx) return;

    const isDark = this.themeService.effectiveTheme() === 'dark';
    const textColor = isDark ? '#cbd5e1' : '#334155';
    const gridColor = isDark ? 'rgba(148, 163, 184, 0.14)' : 'rgba(15, 23, 42, 0.08)';
    const type = this.chartType || this.chartData.defaultType || 'bar';
    const isCircular = type === 'doughnut';

    const datasets = (this.chartData.datasets || []).map((ds, idx) => {
      const baseColor = ds.color || PALETTE[idx % PALETTE.length];
      if (isCircular) {
        return {
          label: ds.label,
          data: (ds.data || []).map(v => Number(v)),
          backgroundColor: (this.chartData.labels || []).map((_, i) => PALETTE[i % PALETTE.length]),
          borderColor: isDark ? '#0f172a' : '#ffffff',
          borderWidth: 2,
        };
      }
      return {
        label: ds.label,
        data: (ds.data || []).map(v => Number(v)),
        backgroundColor: type === 'line' ? `${baseColor}26` : `${baseColor}CC`,
        borderColor: baseColor,
        borderWidth: 2,
        borderRadius: type === 'bar' ? 8 : 0,
        tension: 0.35,
        fill: type === 'line',
        pointRadius: type === 'line' ? 4 : 0,
        pointHoverRadius: type === 'line' ? 6 : 0,
      };
    });

    const config: ChartConfiguration = {
      type,
      data: {
        labels: this.chartData.labels || [],
        datasets,
      },
      options: {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
          legend: {
            position: isCircular ? 'right' : 'top',
            labels: {
              color: textColor,
              font: { family: 'Plus Jakarta Sans, Inter, sans-serif', size: 12, weight: 600 },
              padding: 14,
            },
          },
          tooltip: {
            backgroundColor: isDark ? '#0f172a' : '#1e293b',
            titleColor: '#f8fafc',
            bodyColor: '#e2e8f0',
            padding: 10,
            cornerRadius: 8,
          },
        },
        scales: isCircular
          ? undefined
          : {
              x: {
                ticks: { color: textColor, font: { size: 11 } },
                grid: { color: gridColor },
              },
              y: {
                beginAtZero: true,
                ticks: { color: textColor, font: { size: 11 } },
                grid: { color: gridColor },
              },
            },
      },
    };

    this.chartInstance = new Chart(ctx, config);
  }
}
