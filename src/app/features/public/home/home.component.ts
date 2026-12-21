import { Component, inject, signal, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PublicPlanService } from '../../../core/services/public-plan.service';
import { PublicBusinessService } from '../../../core/services/public-business.service';
import { PublicPlan, BusinessPublic } from '../../../models/public.models';
import { resolveMediaUrl } from '../../../core/utils/media.utils';

@Component({
  selector: 'app-public-home',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './home.component.html',
})
export class HomeComponent implements OnInit {
  readonly resolveMediaUrl = resolveMediaUrl;
  private readonly planService = inject(PublicPlanService);
  private readonly businessService = inject(PublicBusinessService);

  protected readonly plans = signal<PublicPlan[]>([]);
  protected readonly featuredBusinesses = signal<BusinessPublic[]>([]);
  protected readonly loadingPlans = signal(true);
  protected readonly loadingBusinesses = signal(true);

  ngOnInit(): void {
    this.loadPlans();
    this.loadFeaturedBusinesses();
  }

  private loadPlans(): void {
    this.planService.getPlans().subscribe({
      next: (data) => {
        this.plans.set(data);
        this.loadingPlans.set(false);
      },
      error: () => this.loadingPlans.set(false),
    });
  }

  private loadFeaturedBusinesses(): void {
    this.businessService.getBusinesses('', '', 0, 3).subscribe({
      next: (res) => {
        this.featuredBusinesses.set(res.content || []);
        this.loadingBusinesses.set(false);
      },
      error: () => this.loadingBusinesses.set(false),
    });
  }

  protected readonly services = [
    {
      title: 'Maestro de Artículos',
      description: 'Catálogo clasificado para materias primas, productos terminados y trabajo en proceso con códigos únicos.',
      icon: 'cube',
    },
    {
      title: 'Inventario y Almacenes',
      description: 'Asociación obligatoria a sucursales, control de stock disponible y kardex con trazabilidad total.',
      icon: 'building-storefront',
    },
    {
      title: 'Fórmulas y Recetas BOM',
      description: 'Estructuración técnica de lista de materiales con regla estricta de una única versión activa.',
      icon: 'clipboard-document-list',
    },
    {
      title: 'Plan Maestro (MPS)',
      description: 'Horizonte de demanda y producción sincronizado con pedidos reales para proyectar consumos.',
      icon: 'calendar-days',
    },
    {
      title: 'Motor de Cálculo MRP',
      description: 'Cálculo algorítmico determinista de requerimientos netos considerando stock de seguridad.',
      icon: 'cpu-chip',
    },
    {
      title: 'Gestión de Sucursales',
      description: 'Aislamiento operativo y control de múltiples sedes según los cupos de su plan SaaS.',
      icon: 'map-pin',
    },
    {
      title: 'Pedidos y Catálogo',
      description: 'Exposición comercial pública y recepción fluida de pedidos para clientes finales.',
      icon: 'shopping-bag',
    },
    {
      title: 'Multitenancy Blindado',
      description: 'Aislamiento estricto de base de datos a nivel de organización y seguridad anti-IDOR.',
      icon: 'shield-check',
    },
  ];

  protected readonly steps = [
    {
      number: '01',
      title: 'Registra tu negocio',
      desc: 'Crea tu organización en menos de dos minutos. Tu primera sucursal principal se crea de forma inmediata.',
    },
    {
      number: '02',
      title: 'Selecciona tu plan',
      desc: 'Elige entre Basic, Professional o Max según las sucursales, almacenes y catálogo que requiera tu empresa.',
    },
    {
      number: '03',
      title: 'Configura tu producción',
      desc: 'Carga tus materias primas, productos terminados, fórmulas BOM y planifica tu inventario.',
    },
    {
      number: '04',
      title: 'Comparte tu catálogo',
      desc: 'Tus clientes podrán explorar tus productos en el directorio público y realizar pedidos sin intermediarios.',
    },
  ];
}
