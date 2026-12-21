import {
  AfterViewInit,
  Component,
  ElementRef,
  OnDestroy,
  ViewChild,
  effect,
  input,
  output,
  signal,
} from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import * as L from 'leaflet';

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
}

const DEFAULT_LAT = -17.783327;
const DEFAULT_LON = -63.18214;

function buildPinIcon(): L.DivIcon {
  return L.divIcon({
    className: 'mrp-map-pin-icon',
    iconSize: [32, 42],
    iconAnchor: [16, 42],
    popupAnchor: [0, -38],
    html: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="42" viewBox="0 0 32 42" fill="none">
      <path d="M16 1C7.716 1 1 7.716 1 16c0 10.25 13.4 23.6 14.01 24.2a1.4 1.4 0 0 0 1.98 0C17.6 39.6 31 26.25 31 16 31 7.716 24.284 1 16 1z" fill="#0284c7" stroke="#ffffff" stroke-width="2"/>
      <circle cx="16" cy="16" r="6" fill="#ffffff"/>
    </svg>`,
  });
}

@Component({
  selector: 'app-store-location-map',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="space-y-3">
      @if (mode() === 'picker') {
        <!-- Buscador opcional Nominatim + Geolocalización -->
        <div class="flex flex-col sm:flex-row gap-2">
          <div class="relative flex-1">
            <input
              type="text"
              [(ngModel)]="searchQuery"
              (keydown.enter)="onSearchEnter($event)"
              placeholder="Buscar lugar o referencia en OpenStreetMap..."
              class="glass-input w-full text-xs pl-3 pr-20 py-2 rounded-xl" />
            <button
              type="button"
              (click)="searchPlace()"
              [disabled]="searching()"
              class="absolute right-1.5 top-1/2 -translate-y-1/2 px-2.5 py-1 rounded-lg bg-sky-700 hover:bg-sky-800 text-white text-[11px] font-bold disabled:opacity-50">
              {{ searching() ? '...' : 'Buscar' }}
            </button>
          </div>
          <button
            type="button"
            (click)="useCurrentLocation()"
            [disabled]="locating()"
            class="px-3 py-2 rounded-xl border border-slate-300 dark:border-slate-600 bg-white/90 dark:bg-slate-800 text-slate-800 dark:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-700 text-xs font-semibold whitespace-nowrap transition-colors disabled:opacity-50">
            {{ locating() ? 'Ubicando...' : 'Usar mi ubicación actual' }}
          </button>
        </div>

        @if (searchError()) {
          <p class="text-[11px] text-rose-700 dark:text-rose-300 font-medium">{{ searchError() }}</p>
        }

        @if (searchResults().length > 0) {
          <div class="rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 divide-y divide-slate-100 dark:divide-slate-800 max-h-40 overflow-y-auto shadow-sm">
            @for (r of searchResults(); track r.place_id) {
              <button
                type="button"
                (click)="selectSearchResult(r)"
                class="w-full text-left px-3 py-2 text-[11px] text-slate-700 dark:text-slate-200 hover:bg-sky-50 dark:hover:bg-slate-800 transition-colors">
                {{ r.display_name }}
              </button>
            }
          </div>
        }
      }

      <!-- Contenedor Mapa Leaflet -->
      <div
        #mapContainer
        [ngClass]="heightClass()"
        class="w-full rounded-2xl overflow-hidden border border-slate-200 dark:border-slate-700 bg-slate-100 dark:bg-slate-800 relative">
      </div>

      @if (mode() === 'picker') {
        <div class="flex flex-wrap items-center justify-between gap-2 text-xs">
          @if (hasValidCoords()) {
            <span class="font-mono text-[11px] text-slate-700 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-700">
              Lat: {{ formatCoord(latitude()) }} · Lng: {{ formatCoord(longitude()) }}
            </span>
          } @else {
            <span class="text-[11px] text-slate-500 dark:text-slate-400 italic">
              Sin ubicación fijada en el mapa. Haz clic en el mapa para colocar el pin manualmente.
            </span>
          }

          @if (hasValidCoords()) {
            <button
              type="button"
              (click)="clearLocation()"
              class="px-3 py-1.5 rounded-xl border border-rose-300 dark:border-rose-800 text-rose-700 dark:text-rose-300 hover:bg-rose-50 dark:hover:bg-rose-950/40 text-[11px] font-bold transition-colors">
              Quitar ubicación del mapa
            </button>
          }
        </div>
        <p class="text-[11px] text-slate-500 dark:text-slate-400">
          Haz clic en el mapa o arrastra el marcador. Los cambios se aplicarán al pulsar <strong>Guardar Configuración</strong>.
        </p>
      } @else if (hasValidCoords()) {
        <div class="flex flex-wrap items-center gap-2 pt-0.5">
          <a
            [href]="osmUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-sky-50 dark:bg-sky-950/60 text-sky-800 dark:text-sky-200 border border-sky-200 dark:border-sky-800 text-[11px] font-bold hover:bg-sky-100 dark:hover:bg-sky-900/60 transition-colors">
            OpenStreetMap ↗
          </a>
          <a
            [href]="wazeUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-200 border border-cyan-200 dark:border-cyan-800 text-[11px] font-bold hover:bg-cyan-100 dark:hover:bg-cyan-900/60 transition-colors">
            Waze ↗
          </a>
          <a
            [href]="googleMapsUrl()"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-50 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-200 border border-emerald-200 dark:border-emerald-800 text-[11px] font-bold hover:bg-emerald-100 dark:hover:bg-emerald-900/60 transition-colors">
            Google Maps ↗
          </a>
        </div>
      }
    </div>
  `,
})
export class StoreLocationMapComponent implements AfterViewInit, OnDestroy {
  @ViewChild('mapContainer', { static: true }) private mapContainer!: ElementRef<HTMLDivElement>;

  readonly mode = input<'picker' | 'view'>('view');
  readonly latitude = input<number | null | undefined>(null);
  readonly longitude = input<number | null | undefined>(null);
  readonly storeName = input<string>('Tienda');
  readonly address = input<string | null | undefined>(null);
  readonly heightClass = input<string>('h-64');

  readonly locationChange = output<{ latitude: number | null; longitude: number | null }>();

  protected searchQuery = '';
  protected readonly searching = signal(false);
  protected readonly locating = signal(false);
  protected readonly searchError = signal<string | null>(null);
  protected readonly searchResults = signal<NominatimResult[]>([]);

  private map?: L.Map;
  private marker?: L.Marker;
  private resizeTimer?: ReturnType<typeof setTimeout>;
  private readonly pinIcon = buildPinIcon();

  constructor() {
    effect(() => {
      const lat = this.normalizeCoord(this.latitude());
      const lon = this.normalizeCoord(this.longitude());
      if (!this.map) return;

      if (lat != null && lon != null) {
        this.placeOrMoveMarker(lat, lon, false);
        if (this.mode() === 'view') {
          this.map.setView([lat, lon], 15, { animate: false });
        }
      } else if (this.marker) {
        this.map.removeLayer(this.marker);
        this.marker = undefined;
      }
    });
  }

  ngAfterViewInit(): void {
    const lat = this.normalizeCoord(this.latitude());
    const lon = this.normalizeCoord(this.longitude());
    const hasCoords = lat != null && lon != null;

    this.map = L.map(this.mapContainer.nativeElement, {
      center: [hasCoords ? lat : DEFAULT_LAT, hasCoords ? lon : DEFAULT_LON],
      zoom: hasCoords ? 15 : 13,
      scrollWheelZoom: this.mode() === 'picker',
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; OpenStreetMap',
    }).addTo(this.map);

    if (hasCoords) {
      this.placeOrMoveMarker(lat, lon, false);
    }

    if (this.mode() === 'picker') {
      this.map.on('click', (e: L.LeafletMouseEvent) => {
        const nextLat = this.roundCoord(e.latlng.lat);
        const nextLon = this.roundCoord(e.latlng.lng);
        this.placeOrMoveMarker(nextLat, nextLon, true);
      });
    }

    this.resizeTimer = setTimeout(() => {
      this.map?.invalidateSize();
    }, 180);
  }

  ngOnDestroy(): void {
    if (this.resizeTimer) {
      clearTimeout(this.resizeTimer);
    }
    this.map?.remove();
    this.map = undefined;
    this.marker = undefined;
  }

  protected hasValidCoords(): boolean {
    return this.normalizeCoord(this.latitude()) != null && this.normalizeCoord(this.longitude()) != null;
  }

  protected formatCoord(val: number | null | undefined): string {
    const n = this.normalizeCoord(val);
    return n != null ? n.toFixed(6) : '—';
  }

  protected osmUrl(): string {
    const lat = this.normalizeCoord(this.latitude());
    const lon = this.normalizeCoord(this.longitude());
    if (lat == null || lon == null) return '';
    return `https://www.openstreetmap.org/?mlat=${lat}&mlon=${lon}#map=16/${lat}/${lon}`;
  }

  protected wazeUrl(): string {
    const lat = this.normalizeCoord(this.latitude());
    const lon = this.normalizeCoord(this.longitude());
    if (lat == null || lon == null) return '';
    return `https://waze.com/ul?ll=${lat},${lon}&navigate=yes`;
  }

  protected googleMapsUrl(): string {
    const lat = this.normalizeCoord(this.latitude());
    const lon = this.normalizeCoord(this.longitude());
    if (lat == null || lon == null) return '';
    return `https://www.google.com/maps?q=${lat},${lon}`;
  }

  protected onSearchEnter(event: Event): void {
    event.preventDefault();
    this.searchPlace();
  }

  protected async searchPlace(): Promise<void> {
    const q = this.searchQuery.trim();
    if (!q) return;
    this.searching.set(true);
    this.searchError.set(null);
    this.searchResults.set([]);
    try {
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=5&q=${encodeURIComponent(q)}`;
      const res = await fetch(url, { headers: { Accept: 'application/json' } });
      if (!res.ok) throw new Error('HTTP ' + res.status);
      const data: NominatimResult[] = await res.json();
      if (!data.length) {
        this.searchError.set('No se encontraron resultados. Intenta otra búsqueda o haz clic en el mapa.');
      } else {
        this.searchResults.set(data);
      }
    } catch {
      this.searchError.set('No se pudo consultar OpenStreetMap en este momento.');
    } finally {
      this.searching.set(false);
    }
  }

  protected selectSearchResult(item: NominatimResult): void {
    const lat = this.roundCoord(parseFloat(item.lat));
    const lon = this.roundCoord(parseFloat(item.lon));
    this.searchResults.set([]);
    if (!Number.isFinite(lat) || !Number.isFinite(lon)) return;
    this.placeOrMoveMarker(lat, lon, true);
    this.map?.setView([lat, lon], 16);
  }

  protected useCurrentLocation(): void {
    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.searchError.set('Tu navegador no admite geolocalización.');
      return;
    }
    this.locating.set(true);
    this.searchError.set(null);
    navigator.geolocation.getCurrentPosition(
      pos => {
        this.locating.set(false);
        const lat = this.roundCoord(pos.coords.latitude);
        const lon = this.roundCoord(pos.coords.longitude);
        this.placeOrMoveMarker(lat, lon, true);
        this.map?.setView([lat, lon], 16);
      },
      () => {
        this.locating.set(false);
        this.searchError.set('No se pudo obtener tu ubicación actual. Permite el acceso o haz clic en el mapa.');
      },
      { enableHighAccuracy: true, timeout: 10000 }
    );
  }

  protected clearLocation(): void {
    if (this.map && this.marker) {
      this.map.removeLayer(this.marker);
      this.marker = undefined;
    }
    this.searchResults.set([]);
    this.locationChange.emit({ latitude: null, longitude: null });
  }

  private placeOrMoveMarker(lat: number, lon: number, emit: boolean): void {
    if (!this.map) return;
    const isPicker = this.mode() === 'picker';

    if (this.marker) {
      this.marker.setLatLng([lat, lon]);
    } else {
      this.marker = L.marker([lat, lon], {
        icon: this.pinIcon,
        draggable: isPicker,
      }).addTo(this.map);

      if (isPicker) {
        this.marker.on('dragend', () => {
          const pos = this.marker?.getLatLng();
          if (!pos) return;
          this.locationChange.emit({
            latitude: this.roundCoord(pos.lat),
            longitude: this.roundCoord(pos.lng),
          });
        });
      }
    }

    if (!isPicker) {
      const popupTitle = this.escapeHtml(this.storeName());
      const addr = this.address()?.trim();
      const popupHtml = addr
        ? `<strong>${popupTitle}</strong><br/><span>${this.escapeHtml(addr)}</span>`
        : `<strong>${popupTitle}</strong>`;
      this.marker.bindPopup(popupHtml);
    }

    if (emit) {
      this.locationChange.emit({ latitude: lat, longitude: lon });
    }
  }

  private normalizeCoord(value: number | null | undefined): number | null {
    if (value === null || value === undefined || value === ('' as any)) return null;
    const n = Number(value);
    return Number.isFinite(n) ? n : null;
  }

  private roundCoord(value: number): number {
    return Math.round(value * 1_000_000) / 1_000_000;
  }

  private escapeHtml(text: string): string {
    return text
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;');
  }
}
