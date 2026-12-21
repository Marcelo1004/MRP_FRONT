import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { PublicBusinessService } from '../../../core/services/public-business.service';
import { BusinessPublic } from '../../../models/public.models';
import { resolveMediaUrl } from '../../../core/utils/media.utils';

@Component({
  selector: 'app-business-directory',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule],
  templateUrl: './business-directory.component.html',
})
export class BusinessDirectoryComponent implements OnInit {
  readonly resolveMediaUrl = resolveMediaUrl;
  private readonly businessService = inject(PublicBusinessService);

  protected readonly businesses = signal<BusinessPublic[]>([]);
  protected readonly loading = signal(true);
  protected readonly searchQuery = signal('');
  protected readonly selectedCategory = signal<string | null>(null);
  protected readonly sortBy = signal<string>('newest');

  protected readonly currentPage = signal(0);
  protected readonly totalPages = signal(0);
  protected readonly totalElements = signal(0);
  protected readonly pageSize = 9;

  protected readonly categories = [
    'Todos',
    'Panificación & Alimentos',
    'Manufactura & Industria',
    'Textil & Confección',
    'Química & Farmacéutica',
    'Comercio & Distribución',
  ];

  protected readonly sortOptions = [
    { value: 'newest', label: 'Más recientes' },
    { value: 'oldest', label: 'Más antiguos' },
    { value: 'name_asc', label: 'Alfabético (A–Z)' },
    { value: 'name_desc', label: 'Alfabético (Z–A)' },
    { value: 'category', label: 'Por área / rubro' },
  ];

  ngOnInit(): void {
    this.load();
  }

  protected load(page = 0): void {
    this.loading.set(true);
    const search = this.searchQuery().trim();
    const cat = this.selectedCategory();
    this.businessService.getBusinesses(search, cat || undefined, page, this.pageSize, this.sortBy()).subscribe({
      next: (res) => {
        this.businesses.set(res.content || []);
        this.currentPage.set(res.number ?? res.pageNumber ?? 0);
        this.totalPages.set(res.totalPages || 0);
        this.totalElements.set(res.totalElements || 0);
        this.loading.set(false);
      },
      error: () => {
        this.businesses.set([]);
        this.loading.set(false);
      },
    });
  }

  protected onSearch(): void {
    this.load(0);
  }

  protected onSortChange(val: string): void {
    this.sortBy.set(val);
    this.load(0);
  }

  protected filterCategory(cat: string): void {
    this.selectedCategory.set(cat === 'Todos' ? null : cat);
    this.load(0);
  }

  protected resetFilters(): void {
    this.searchQuery.set('');
    this.selectedCategory.set(null);
    this.sortBy.set('newest');
    this.load(0);
  }

  protected onPageChange(page: number): void {
    if (page >= 0 && page < this.totalPages()) {
      this.load(page);
      window.scrollTo({ top: 120, behavior: 'smooth' });
    }
  }
}
