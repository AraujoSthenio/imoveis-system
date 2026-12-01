import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { Subscription } from 'rxjs';
import { PublicService } from '../../core/public.service';
import { Agency, Page, Property } from '../../core/models';
import {
  applyTheme,
  propertyTypeLabel,
  resetTheme,
  resolveMediaUrl,
  transactionLabel,
  whatsappLink
} from '../../core/api.utils';

@Component({
  selector: 'app-property-list',
  standalone: true,
  imports: [CommonModule, RouterLink, FormsModule, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (agency(); as ag) {
      <section class="agency-banner panel-card">
        <div class="brand-row">
          @if (mediaUrl(ag.logoUrl); as logo) {
            <img [src]="logo" [alt]="ag.name" class="brand-logo" />
          }
          <div>
            <h1>{{ ag.name }}</h1>
            @if (ag.tagline) {
              <p class="tagline">{{ ag.tagline }}</p>
            }
            @if (ag.city || ag.phone) {
              <p class="contact-meta">
                @if (ag.city) { {{ ag.city }}@if (ag.state) { / {{ ag.state }} } }
                @if (ag.phone) { · {{ ag.phone }} }
              </p>
            }
          </div>
        </div>
        @if (whatsLink(ag); as link) {
          <a [href]="link" target="_blank" rel="noopener" class="btn btn-accent">Falar no WhatsApp</a>
        }
      </section>

      <section class="filters panel-card">
        <input
          type="search"
          placeholder="Buscar título ou bairro..."
          [ngModel]="q()"
          (ngModelChange)="q.set($event); onFilterChange()"
        />
        <input
          type="text"
          placeholder="Cidade..."
          [ngModel]="cityFilter()"
          (ngModelChange)="cityFilter.set($event); onFilterChange()"
        />
        <select [ngModel]="transactionFilter()" (ngModelChange)="transactionFilter.set($event); onFilterChange()">
          <option value="">Venda ou Aluguel</option>
          <option value="SALE">Venda</option>
          <option value="RENT">Aluguel</option>
        </select>
        <select [ngModel]="propertyTypeFilter()" (ngModelChange)="propertyTypeFilter.set($event); onFilterChange()">
          <option value="">Todos os tipos</option>
          <option value="APARTMENT">Apartamento</option>
          <option value="HOUSE">Casa</option>
          <option value="COMMERCIAL">Comercial</option>
          <option value="LAND">Terreno</option>
          <option value="OTHER">Outro</option>
        </select>
        <input
          type="number"
          min="0"
          placeholder="Quartos mín."
          [ngModel]="minBedrooms()"
          (ngModelChange)="minBedrooms.set($event); onFilterChange()"
        />
        <input
          type="number"
          min="0"
          placeholder="Preço máx."
          [ngModel]="maxPrice()"
          (ngModelChange)="maxPrice.set($event); onFilterChange()"
        />
      </section>

      @if (loading()) {
        <p class="status-box">Carregando imóveis...</p>
      } @else if (error()) {
        <div class="alert alert-error">{{ error() }}</div>
      } @else if (properties().length === 0) {
        <div class="panel-card status-box">Nenhum imóvel encontrado com os filtros atuais.</div>
      } @else {
        <div class="grid">
          @for (p of properties(); track p.id) {
            <a [routerLink]="['/', slug(), 'imoveis', p.id]" class="card">
              <div class="thumb-wrap">
                @if (mediaUrl(p.coverImageUrl); as img) {
                  <img [src]="img" [alt]="p.title" class="thumb" loading="lazy" />
                } @else {
                  <div class="thumb-empty">Sem foto</div>
                }
                <span class="badge badge-primary tag-top">{{ txLabel(p.transactionType) }}</span>
              </div>
              <div class="card-body">
                <h3>{{ p.title }}</h3>
                <p class="price">{{ p.price | currency:'BRL':'symbol':'1.0-0' }}</p>
                <p class="meta">
                  {{ typeLabel(p.propertyType) }}
                  @if (p.neighborhood) { · {{ p.neighborhood }} }
                  @if (p.city) { · {{ p.city }} }
                </p>
                @if (p.bedrooms || p.areaM2 || p.parkingSpaces) {
                  <p class="details">
                    @if (p.bedrooms) { {{ p.bedrooms }} qts }
                    @if (p.areaM2) { · {{ p.areaM2 }} m² }
                    @if (p.parkingSpaces) { · {{ p.parkingSpaces }} vagas }
                  </p>
                }
              </div>
            </a>
          }
        </div>

        @if (pageInfo(); as page) {
          @if (page.totalPages > 1) {
            <div class="pagination">
              <button class="btn btn-outline btn-sm" [disabled]="page.number === 0" (click)="goToPage(page.number - 1)">
                ← Anterior
              </button>
              <span>Página {{ page.number + 1 }} de {{ page.totalPages }}</span>
              <button
                class="btn btn-outline btn-sm"
                [disabled]="page.number + 1 >= page.totalPages"
                (click)="goToPage(page.number + 1)"
              >
                Próxima →
              </button>
            </div>
          }
        }
      }
    } @else if (loading()) {
      <p class="status-box">Carregando vitrine...</p>
    } @else {
      <div class="panel-card status-box">
        <h2>Imobiliária não encontrada</h2>
        <p>{{ error() || 'Verifique o endereço informado.' }}</p>
        <a routerLink="/" class="btn btn-primary">Ver todas as imobiliárias</a>
      </div>
    }
  `,
  styles: [`
    .agency-banner { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.25rem; }
    .brand-row { display: flex; align-items: center; gap: 1rem; }
    .brand-logo { width: 64px; height: 64px; border-radius: var(--brand-radius); object-fit: cover; }
    .agency-banner h1 { margin: 0; font-size: 1.5rem; }
    .tagline { margin: 0.15rem 0 0; opacity: 0.85; }
    .contact-meta { margin: 0.25rem 0 0; font-size: 0.85rem; opacity: 0.7; }
    .filters { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.75rem; margin-bottom: 1.35rem; }
    .filters input, .filters select { padding: 0.5rem 0.7rem; border: 1px solid rgba(15,23,42,0.2); border-radius: 8px; font: inherit; font-size: 0.9rem; background: #fff; }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(275px, 1fr)); gap: 1.2rem; }
    .card { border: 1px solid rgba(15,23,42,0.1); border-radius: var(--brand-radius); text-decoration: none; overflow: hidden; background: #fff; transition: transform 0.15s, box-shadow 0.15s; display: flex; flex-direction: column; }
    .card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(0,0,0,0.08); }
    .thumb-wrap { position: relative; height: 185px; background: rgba(15,23,42,0.06); }
    .thumb { width: 100%; height: 100%; object-fit: cover; display: block; }
    .thumb-empty { width: 100%; height: 100%; display: grid; place-items: center; opacity: 0.55; font-size: 0.85rem; }
    .tag-top { position: absolute; top: 0.65rem; left: 0.65rem; }
    .card-body { padding: 1rem 1.15rem; }
    .card-body h3 { margin: 0 0 0.35rem; font-size: 1.05rem; }
    .price { margin: 0 0 0.35rem; font-size: 1.2rem; font-weight: 700; color: var(--brand-primary); }
    .meta, .details { margin: 0; font-size: 0.84rem; opacity: 0.72; }
    .details { margin-top: 0.25rem; }
  `]
})
export class PropertyListComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly publicService = inject(PublicService);
  private routeSub?: Subscription;

  slug = signal('');
  agency = signal<Agency | null>(null);
  properties = signal<Property[]>([]);
  pageInfo = signal<Page<Property> | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  q = signal('');
  cityFilter = signal('');
  transactionFilter = signal('');
  propertyTypeFilter = signal('');
  minBedrooms = signal<number | null>(null);
  maxPrice = signal<number | null>(null);
  currentPage = signal(0);

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const s = params.get('slug') ?? '';
      this.slug.set(s);
      this.currentPage.set(0);
      this.loadAgencyAndProperties(s);
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    resetTheme();
  }

  onFilterChange(): void {
    this.currentPage.set(0);
    this.loadProperties();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadProperties();
  }

  private loadAgencyAndProperties(slug: string): void {
    this.loading.set(true);
    this.error.set(null);
    this.agency.set(null);

    this.publicService.getAgency(slug).subscribe({
      next: (ag) => {
        this.agency.set(ag);
        applyTheme(ag.theme);
        this.loadProperties();
      },
      error: () => {
        resetTheme();
        this.error.set('Não encontramos uma imobiliária ativa com este endereço.');
        this.loading.set(false);
      }
    });
  }

  private loadProperties(): void {
    const slug = this.slug();
    if (!slug) return;
    this.loading.set(true);
    this.error.set(null);

    this.publicService.searchProperties(slug, {
      q: this.q() || undefined,
      city: this.cityFilter() || undefined,
      transactionType: this.transactionFilter() || undefined,
      propertyType: this.propertyTypeFilter() || undefined,
      minBedrooms: this.minBedrooms(),
      maxPrice: this.maxPrice(),
      page: this.currentPage(),
      size: 12
    }).subscribe({
      next: (page) => {
        this.pageInfo.set(page);
        this.properties.set(page.content);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Erro ao carregar imóveis desta imobiliária.');
        this.loading.set(false);
      }
    });
  }

  mediaUrl = resolveMediaUrl;
  txLabel = transactionLabel;
  typeLabel = propertyTypeLabel;

  whatsLink(agency: Agency): string | null {
    return whatsappLink(agency.whatsapp ?? agency.phone, `Olá! Vi o catálogo da ${agency.name}.`);
  }
}
