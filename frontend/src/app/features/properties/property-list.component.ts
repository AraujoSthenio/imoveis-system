import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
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
      <section class="hero-banner agency-banner">
        <div class="brand-row">
          @if (mediaUrl(ag.logoUrl); as logo) {
            <img [src]="logo" [alt]="ag.name" class="brand-logo" />
          } @else {
            <div class="brand-fallback">{{ ag.name.slice(0, 2).toUpperCase() }}</div>
          }
          <div>
            <h1>{{ ag.name }}</h1>
            @if (ag.tagline) {
              <p class="tagline">{{ ag.tagline }}</p>
            }
            @if (ag.city || ag.phone || ag.email) {
              <div class="contact-pills">
                @if (ag.city) {
                  <span class="spec-pill">{{ ag.city }}@if (ag.state) { / {{ ag.state }} }</span>
                }
                @if (ag.phone) { <span class="spec-pill">{{ ag.phone }}</span> }
                @if (ag.email) { <span class="spec-pill">{{ ag.email }}</span> }
              </div>
            }
          </div>
        </div>
        @if (whatsLink(ag); as link) {
          <a [href]="link" target="_blank" rel="noopener" class="btn btn-accent">Falar no WhatsApp</a>
        }
      </section>

      <section class="panel-card filters-wrap">
        <div class="filters-grid">
          <div class="field">
            <label for="f-q">Palavra-chave</label>
            <input
              id="f-q"
              type="search"
              placeholder="Título ou bairro..."
              [ngModel]="q()"
              (ngModelChange)="q.set($event); onFilterChange()"
            />
          </div>
          <div class="field">
            <label for="f-city">Cidade</label>
            <input
              id="f-city"
              type="text"
              placeholder="Ex: São Paulo..."
              [ngModel]="cityFilter()"
              (ngModelChange)="cityFilter.set($event); onFilterChange()"
            />
          </div>
          <div class="field">
            <label for="f-tx">Negócio</label>
            <select id="f-tx" [ngModel]="transactionFilter()" (ngModelChange)="transactionFilter.set($event); onFilterChange()">
              <option value="">Venda ou Aluguel</option>
              <option value="SALE">Venda</option>
              <option value="RENT">Aluguel</option>
            </select>
          </div>
          <div class="field">
            <label for="f-type">Tipo de imóvel</label>
            <select id="f-type" [ngModel]="propertyTypeFilter()" (ngModelChange)="propertyTypeFilter.set($event); onFilterChange()">
              <option value="">Todos os tipos</option>
              <option value="APARTMENT">Apartamento</option>
              <option value="HOUSE">Casa</option>
              <option value="COMMERCIAL">Comercial</option>
              <option value="LAND">Terreno</option>
              <option value="OTHER">Outro</option>
            </select>
          </div>
          <div class="field">
            <label for="f-beds">Quartos mín.</label>
            <input
              id="f-beds"
              type="number"
              min="0"
              placeholder="Qualquer"
              [ngModel]="minBedrooms()"
              (ngModelChange)="minBedrooms.set($event); onFilterChange()"
            />
          </div>
          <div class="field">
            <label for="f-price">Preço máx. (R$)</label>
            <input
              id="f-price"
              type="number"
              min="0"
              placeholder="Sem limite"
              [ngModel]="maxPrice()"
              (ngModelChange)="maxPrice.set($event); onFilterChange()"
            />
          </div>
        </div>

        <div class="filters-meta">
          @if (pageInfo(); as page) {
            <span>{{ page.totalElements }} {{ page.totalElements === 1 ? 'imóvel encontrado' : 'imóveis encontrados' }}</span>
          } @else {
            <span>Catálogo público</span>
          }
          @if (hasFilters()) {
            <button type="button" class="btn btn-outline btn-sm" (click)="clearFilters()">Limpar filtros</button>
          }
        </div>
      </section>

      @if (loading()) {
        <div class="panel-card status-box">Carregando imóveis...</div>
      } @else if (error()) {
        <div class="alert alert-error">{{ error() }}</div>
      } @else if (properties().length === 0) {
        <div class="panel-card status-box">
          <p>Nenhum imóvel encontrado com os filtros atuais.</p>
          @if (hasFilters()) {
            <button type="button" class="btn btn-outline" (click)="clearFilters()">Limpar filtros</button>
          }
        </div>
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
                <span class="badge tag-type">{{ typeLabel(p.propertyType) }}</span>
              </div>
              <div class="card-body">
                <h3>{{ p.title }}</h3>
                <p class="price">{{ p.price | currency:'BRL':'symbol':'1.0-0' }}</p>
                @if (p.neighborhood || p.city) {
                  <p class="meta">
                    @if (p.neighborhood) { {{ p.neighborhood }} }
                    @if (p.neighborhood && p.city) { · }
                    @if (p.city) { {{ p.city }}@if (p.state) { / {{ p.state }} } }
                  </p>
                }
                @if (p.bedrooms || p.areaM2 || p.parkingSpaces) {
                  <div class="specs-row">
                    @if (p.bedrooms) { <span class="spec-pill">{{ p.bedrooms }} qts</span> }
                    @if (p.areaM2) { <span class="spec-pill">{{ p.areaM2 }} m²</span> }
                    @if (p.parkingSpaces) { <span class="spec-pill">{{ p.parkingSpaces }} vagas</span> }
                  </div>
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
      <div class="panel-card status-box">Carregando vitrine...</div>
    } @else {
      <div class="panel-card status-box">
        <h2>Imobiliária não encontrada</h2>
        <p>{{ error() || 'Verifique o endereço informado.' }}</p>
        <a routerLink="/" class="btn btn-primary">Ver todas as imobiliárias</a>
      </div>
    }
  `,
  styles: [`
    .agency-banner { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1.25rem; margin-bottom: 1.35rem; }
    .brand-row { display: flex; align-items: center; gap: 1.15rem; flex-wrap: wrap; }
    .brand-logo, .brand-fallback { width: 72px; height: 72px; border-radius: var(--brand-radius); object-fit: cover; flex-shrink: 0; }
    .brand-fallback { background: var(--brand-primary); color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 1.35rem; }
    .agency-banner h1 { margin: 0; font-size: clamp(1.35rem, 2.4vw, 1.95rem); letter-spacing: -0.02em; }
    .tagline { margin: 0.2rem 0 0.45rem; color: var(--brand-muted); }
    .contact-pills { display: flex; flex-wrap: wrap; gap: 0.4rem; }
    .filters-wrap { margin-bottom: 1.5rem; }
    .filters-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 175px), 1fr)); gap: 0.85rem; }
    .filters-meta { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-top: 0.9rem; padding-top: 0.8rem; border-top: 1px solid var(--brand-border); font-size: 0.86rem; color: var(--brand-muted); }
    .grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 305px), 1fr)); gap: 1.3rem; }
    .card { border: 1px solid var(--brand-border); border-radius: var(--brand-radius); text-decoration: none; overflow: hidden; background: var(--brand-card); box-shadow: var(--shadow-sm); transition: transform 0.18s ease, box-shadow 0.18s ease; display: flex; flex-direction: column; }
    .card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
    .thumb-wrap { position: relative; aspect-ratio: 16 / 10; background: color-mix(in srgb, var(--brand-ink) 6%, transparent); overflow: hidden; }
    .thumb { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.3s ease; }
    .card:hover .thumb { transform: scale(1.03); }
    .thumb-empty { width: 100%; height: 100%; display: grid; place-items: center; color: var(--brand-muted); font-size: 0.88rem; }
    .tag-top { position: absolute; top: 0.7rem; left: 0.7rem; }
    .tag-type { position: absolute; top: 0.7rem; right: 0.7rem; background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(4px); }
    .card-body { padding: 1.1rem 1.2rem; display: flex; flex-direction: column; gap: 0.45rem; flex: 1; }
    .card-body h3 { margin: 0; font-size: 1.06rem; line-height: 1.3; }
    .price { margin: 0; font-size: 1.28rem; font-weight: 800; color: var(--brand-primary); }
    .meta { margin: 0; font-size: 0.86rem; color: var(--brand-muted); }
    .specs-row { display: flex; flex-wrap: wrap; gap: 0.4rem; margin-top: auto; padding-top: 0.4rem; }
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

  hasFilters = computed(() =>
    Boolean(
      this.q() ||
      this.cityFilter() ||
      this.transactionFilter() ||
      this.propertyTypeFilter() ||
      this.minBedrooms() != null ||
      this.maxPrice() != null
    )
  );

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

  clearFilters(): void {
    this.q.set('');
    this.cityFilter.set('');
    this.transactionFilter.set('');
    this.propertyTypeFilter.set('');
    this.minBedrooms.set(null);
    this.maxPrice.set(null);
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
