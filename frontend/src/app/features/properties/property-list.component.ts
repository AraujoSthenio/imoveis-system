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
            <article class="card">
              <div class="thumb-wrap">
                <a [routerLink]="['/', slug(), 'imoveis', p.id]" class="thumb-link">
                  @if (activePhotoUrl(p); as img) {
                    <img [src]="img" [alt]="p.title" class="thumb" loading="lazy" />
                  } @else {
                    <div class="thumb-empty">Sem foto</div>
                  }
                </a>
                <div class="tag-top-group">
                  @for (tx of p.transactionTypes; track tx) {
                    <span class="badge badge-primary">{{ txLabel(tx) }}</span>
                  }
                </div>
                <span class="badge tag-type">{{ typeLabel(p.propertyType) }}</span>

                @if (hasPrevPhoto(p)) {
                  <button
                    type="button"
                    class="card-arrow left"
                    aria-label="Foto anterior"
                    (click)="stepCardPhoto($event, p, -1)"
                  >‹</button>
                }
                @if (hasNextPhoto(p)) {
                  <button
                    type="button"
                    class="card-arrow right"
                    aria-label="Próxima foto"
                    (click)="stepCardPhoto($event, p, 1)"
                  >›</button>
                }
                @if (photoCount(p) > 1) {
                  <span class="photo-counter">{{ photoIndex(p.id) + 1 }} / {{ photoCount(p) }}</span>
                }
              </div>
              <a [routerLink]="['/', slug(), 'imoveis', p.id]" class="card-body">
                <h3>{{ p.title }}</h3>
                <div class="price-stack">
                  @if (p.salePrice != null) {
                    <div class="price-row">
                      @if (p.rentPrice != null) { <span class="price-label">Venda</span> }
                      <strong class="price">{{ p.salePrice | currency:'BRL':'symbol':'1.0-0' }}</strong>
                    </div>
                  }
                  @if (p.rentPrice != null) {
                    <div class="price-row">
                      @if (p.salePrice != null) { <span class="price-label">Aluguel</span> }
                      <strong class="price">{{ p.rentPrice | currency:'BRL':'symbol':'1.0-0' }}<small>/mês</small></strong>
                    </div>
                  }
                </div>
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
              </a>
            </article>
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
    .card { border: 1px solid var(--brand-border); border-radius: var(--brand-radius); overflow: hidden; background: var(--brand-card); box-shadow: var(--shadow-sm); transition: transform 0.18s ease, box-shadow 0.18s ease; display: flex; flex-direction: column; }
    .card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); }
    .thumb-wrap { position: relative; aspect-ratio: 16 / 10; background: color-mix(in srgb, var(--brand-ink) 6%, transparent); overflow: hidden; }
    .thumb-link { display: block; width: 100%; height: 100%; }
    .thumb { width: 100%; height: 100%; object-fit: cover; display: block; transition: transform 0.3s ease; }
    .card:hover .thumb { transform: scale(1.03); }
    .thumb-empty { width: 100%; height: 100%; display: grid; place-items: center; color: var(--brand-muted); font-size: 0.88rem; }
    .tag-top-group { position: absolute; top: 0.7rem; left: 0.7rem; display: flex; gap: 0.35rem; flex-wrap: wrap; pointer-events: none; }
    .tag-type { position: absolute; top: 0.7rem; right: 0.7rem; background: rgba(255, 255, 255, 0.92); backdrop-filter: blur(4px); pointer-events: none; }
    .card-arrow { position: absolute; top: 50%; transform: translateY(-50%); width: 32px; height: 32px; border-radius: 999px; border: 1px solid rgba(255, 255, 255, 0.35); background: rgba(15, 23, 42, 0.38); backdrop-filter: blur(6px); color: #ffffff; font-size: 1.25rem; line-height: 1; display: grid; place-items: center; cursor: pointer; opacity: 0.72; transition: opacity 0.18s ease, background-color 0.18s ease, transform 0.15s ease; }
    .card-arrow.left { left: 0.55rem; }
    .card-arrow.right { right: 0.55rem; }
    .card:hover .card-arrow { opacity: 0.95; }
    .card-arrow:hover { opacity: 1; background: rgba(15, 23, 42, 0.65); transform: translateY(-50%) scale(1.06); }
    .photo-counter { position: absolute; bottom: 0.55rem; right: 0.65rem; padding: 0.14rem 0.52rem; border-radius: 999px; background: rgba(15, 23, 42, 0.48); backdrop-filter: blur(4px); color: #ffffff; font-size: 0.72rem; font-weight: 600; pointer-events: none; }
    .card-body { padding: 1.1rem 1.2rem; display: flex; flex-direction: column; gap: 0.45rem; flex: 1; text-decoration: none; color: inherit; }
    .card-body h3 { margin: 0; font-size: 1.06rem; line-height: 1.3; }
    .price { margin: 0; font-size: 1.22rem; font-weight: 800; color: var(--brand-primary); }
    .price small { font-size: 0.78rem; font-weight: 600; color: var(--brand-muted); margin-left: 0.15rem; }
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
  photoIndices = signal<Record<string, number>>({});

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

  photoCount(property: Property): number {
    return property.images?.length ?? 0;
  }

  photoIndex(propertyId: string): number {
    return this.photoIndices()[propertyId] ?? 0;
  }

  hasPrevPhoto(property: Property): boolean {
    return this.photoCount(property) > 1 && this.photoIndex(property.id) > 0;
  }

  hasNextPhoto(property: Property): boolean {
    const total = this.photoCount(property);
    return total > 1 && this.photoIndex(property.id) < total - 1;
  }

  activePhotoUrl(property: Property): string | null {
    const images = property.images ?? [];
    if (images.length > 0) {
      const idx = Math.min(this.photoIndex(property.id), images.length - 1);
      return resolveMediaUrl(images[idx]?.url);
    }
    return resolveMediaUrl(property.coverImageUrl);
  }

  stepCardPhoto(event: Event, property: Property, delta: number): void {
    event.preventDefault();
    event.stopPropagation();
    const total = this.photoCount(property);
    if (total <= 1) return;
    const next = Math.max(0, Math.min(total - 1, this.photoIndex(property.id) + delta));
    this.photoIndices.update((map) => ({ ...map, [property.id]: next }));
  }

  whatsLink(agency: Agency): string | null {
    return whatsappLink(agency.whatsapp ?? agency.phone, `Olá! Vi o catálogo da ${agency.name}.`);
  }
}
