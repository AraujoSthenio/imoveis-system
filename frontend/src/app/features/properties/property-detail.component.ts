import { ChangeDetectionStrategy, Component, OnDestroy, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe, DatePipe } from '@angular/common';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { Subscription } from 'rxjs';
import { PublicService } from '../../core/public.service';
import { Agency, Property } from '../../core/models';
import {
  applyTheme,
  propertyTypeLabel,
  resetTheme,
  resolveMediaUrl,
  transactionLabel,
  whatsappLink
} from '../../core/api.utils';

@Component({
  selector: 'app-property-detail',
  standalone: true,
  imports: [CommonModule, RouterLink, CurrencyPipe, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <a [routerLink]="['/', slug()]" class="back">← Voltar para {{ agency()?.name || 'listagem' }}</a>

    @if (loading()) {
      <div class="panel-card status-box">Carregando imóvel...</div>
    } @else if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else if (property(); as p) {
      <div class="detail-layout">
        <div class="detail-main">
          @if (p.images.length > 0) {
            <section class="panel-card gallery-card">
              <div class="stage">
                <img [src]="mediaUrl(p.images[selectedIndex()].url)" [alt]="p.title" class="main-photo" />
                @if (p.images.length > 1) {
                  <button type="button" class="nav-arrow left" aria-label="Foto anterior" (click)="stepPhoto(p.images.length, -1)">‹</button>
                  <button type="button" class="nav-arrow right" aria-label="Próxima foto" (click)="stepPhoto(p.images.length, 1)">›</button>
                  <span class="photo-counter">{{ selectedIndex() + 1 }} / {{ p.images.length }}</span>
                }
              </div>
              @if (p.images.length > 1) {
                <div class="thumbs">
                  @for (img of p.images; track img.id; let idx = $index) {
                    <button
                      type="button"
                      class="thumb-btn"
                      [class.active]="idx === selectedIndex()"
                      (click)="selectedIndex.set(idx)"
                    >
                      <img [src]="mediaUrl(img.url)" [alt]="p.title" />
                    </button>
                  }
                </div>
              }
            </section>
          }

          <section class="panel-card">
            <h2 class="section-title">Sobre o imóvel</h2>
            @if (p.description) {
              <p class="description">{{ p.description }}</p>
            } @else {
              <p class="muted">Nenhuma descrição detalhada informada.</p>
            }

            <div class="metrics-grid">
              @if (p.areaM2) {
                <div class="metric-box"><span>Área</span><strong>{{ p.areaM2 }} m²</strong></div>
              }
              @if (p.bedrooms != null) {
                <div class="metric-box"><span>Quartos</span><strong>{{ p.bedrooms }}</strong></div>
              }
              @if (p.bathrooms != null) {
                <div class="metric-box"><span>Banheiros</span><strong>{{ p.bathrooms }}</strong></div>
              }
              @if (p.parkingSpaces != null) {
                <div class="metric-box"><span>Vagas</span><strong>{{ p.parkingSpaces }}</strong></div>
              }
            </div>
          </section>
        </div>

        <aside class="detail-aside">
          <div class="panel-card sticky-card">
            <div class="badges">
              @for (tx of p.transactionTypes; track tx) {
                <span class="badge badge-primary">{{ txLabel(tx) }}</span>
              }
              <span class="badge">{{ typeLabel(p.propertyType) }}</span>
            </div>
            <h1>{{ p.title }}</h1>
            <div class="price-stack">
              @if (p.salePrice != null) {
                <div class="price-box">
                  <span class="price-label">Valor da venda</span>
                  <p class="price">{{ p.salePrice | currency:'BRL':'symbol':'1.0-0' }}</p>
                </div>
              }
              @if (p.rentPrice != null) {
                <div class="price-box">
                  <span class="price-label">Valor do aluguel</span>
                  <p class="price">{{ p.rentPrice | currency:'BRL':'symbol':'1.0-0' }}<small>/mês</small></p>
                </div>
              }
            </div>

            @if (p.city || p.neighborhood || p.street) {
              <div class="location-box">
                <strong>Localização</strong>
                <p>
                  @if (p.street) { {{ p.street }}{{ p.number ? ', ' + p.number : '' }}<br /> }
                  @if (p.neighborhood) { {{ p.neighborhood }}@if (p.city) { — } }
                  @if (p.city) { {{ p.city }}@if (p.state) { / {{ p.state }} } }
                </p>
                @if (p.latitude != null && p.longitude != null) {
                  <a
                    [href]="'https://www.openstreetmap.org/?mlat=' + p.latitude + '&mlon=' + p.longitude + '#map=16/' + p.latitude + '/' + p.longitude"
                    target="_blank"
                    rel="noopener"
                    class="btn btn-outline btn-sm"
                  >
                    Ver no mapa ↗
                  </a>
                }
              </div>
            }

            @if (contactLink(p); as link) {
              <a [href]="link" target="_blank" rel="noopener" class="btn btn-accent cta-full">
                Tenho interesse (WhatsApp)
              </a>
            }

            <footer class="audit">
              Atualizado em {{ p.updatedAt | date:'dd/MM/yyyy HH:mm' }}
              @if (p.ownerName) { <br />Corretor: {{ p.ownerName }} }
            </footer>
          </div>
        </aside>
      </div>
    }
  `,
  styles: [`
    .back { display: inline-flex; align-items: center; gap: 0.35rem; margin-bottom: 1rem; color: var(--brand-primary); text-decoration: none; font-weight: 700; font-size: 0.92rem; }
    .detail-layout { display: grid; grid-template-columns: minmax(0, 1.55fr) minmax(300px, 0.9fr); gap: 1.5rem; align-items: start; }
    .detail-main { display: flex; flex-direction: column; gap: 1.25rem; }
    .gallery-card { padding: 0.85rem; }
    .stage { position: relative; aspect-ratio: 16 / 10; border-radius: calc(var(--brand-radius) * 0.85); overflow: hidden; background: rgba(15, 23, 42, 0.06); }
    .main-photo { width: 100%; height: 100%; object-fit: cover; display: block; }
    .nav-arrow { position: absolute; top: 50%; transform: translateY(-50%); width: 40px; height: 40px; border-radius: 999px; border: 0; background: rgba(15, 23, 42, 0.6); color: #fff; font-size: 1.5rem; line-height: 1; cursor: pointer; display: grid; place-items: center; }
    .nav-arrow.left { left: 0.75rem; }
    .nav-arrow.right { right: 0.75rem; }
    .photo-counter { position: absolute; bottom: 0.75rem; right: 0.75rem; background: rgba(15, 23, 42, 0.72); color: #fff; padding: 0.22rem 0.65rem; border-radius: 999px; font-size: 0.78rem; font-weight: 600; }
    .thumbs { display: flex; gap: 0.55rem; margin-top: 0.7rem; overflow-x: auto; padding-bottom: 0.2rem; }
    .thumb-btn { border: 2px solid transparent; padding: 0; border-radius: 8px; overflow: hidden; cursor: pointer; background: none; flex-shrink: 0; opacity: 0.7; }
    .thumb-btn.active { border-color: var(--brand-primary); opacity: 1; }
    .thumb-btn img { width: 88px; height: 60px; object-fit: cover; display: block; }
    .section-title { margin: 0 0 0.75rem; font-size: 1.15rem; }
    .description { line-height: 1.7; white-space: pre-line; margin: 0 0 1.25rem; }
    .muted { color: var(--brand-muted); margin: 0 0 1.25rem; }
    .metrics-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.75rem; }
    .metric-box { padding: 0.8rem 0.95rem; border-radius: 10px; background: var(--brand-surface); border: 1px solid var(--brand-border); display: flex; flex-direction: column; gap: 0.15rem; }
    .metric-box span { font-size: 0.78rem; color: var(--brand-muted); }
    .metric-box strong { font-size: 1.15rem; color: var(--brand-ink); }
    .sticky-card { position: sticky; top: 84px; display: flex; flex-direction: column; gap: 1rem; }
    .badges { display: flex; gap: 0.45rem; flex-wrap: wrap; }
    h1 { margin: 0; font-size: clamp(1.28rem, 2vw, 1.65rem); line-height: 1.25; }
    .price-box { padding: 0.7rem 0.85rem; border-radius: 10px; background: var(--brand-surface); border: 1px solid var(--brand-border); }
    .price { font-size: clamp(1.45rem, 2vw, 1.85rem); font-weight: 800; color: var(--brand-primary); margin: 0.1rem 0 0; }
    .price small { font-size: 0.85rem; font-weight: 600; color: var(--brand-muted); margin-left: 0.2rem; }
    .location-box { padding: 0.9rem; border-radius: 10px; background: var(--brand-surface); border: 1px solid var(--brand-border); }
    .location-box strong { font-size: 0.82rem; color: var(--brand-muted); }
    .location-box p { margin: 0.3rem 0 0.65rem; font-size: 0.92rem; }
    .cta-full { width: 100%; padding-block: 0.8rem; }
    .audit { font-size: 0.8rem; color: var(--brand-muted); border-top: 1px solid var(--brand-border); padding-top: 0.85rem; }
    @media (max-width: 960px) { .detail-layout { grid-template-columns: 1fr; } .sticky-card { position: static; } }
  `]
})
export class PropertyDetailComponent implements OnInit, OnDestroy {
  private readonly route = inject(ActivatedRoute);
  private readonly publicService = inject(PublicService);
  private routeSub?: Subscription;

  slug = signal('');
  agency = signal<Agency | null>(null);
  property = signal<Property | null>(null);
  selectedIndex = signal(0);
  loading = signal(true);
  error = signal<string | null>(null);

  ngOnInit(): void {
    this.routeSub = this.route.paramMap.subscribe((params) => {
      const slug = params.get('slug') ?? '';
      const id = params.get('id') ?? '';
      this.slug.set(slug);
      this.selectedIndex.set(0);
      this.load(slug, id);
    });
  }

  ngOnDestroy(): void {
    this.routeSub?.unsubscribe();
    resetTheme();
  }

  stepPhoto(total: number, delta: number): void {
    if (total <= 1) return;
    this.selectedIndex.update((i) => (i + delta + total) % total);
  }

  private load(slug: string, id: string): void {
    if (!slug || !id) {
      this.error.set('Endereço inválido.');
      this.loading.set(false);
      return;
    }
    this.loading.set(true);
    this.error.set(null);

    this.publicService.getAgency(slug).subscribe({
      next: (ag) => {
        this.agency.set(ag);
        applyTheme(ag.theme);
      },
      error: () => resetTheme()
    });

    this.publicService.getProperty(slug, id).subscribe({
      next: (prop) => {
        this.property.set(prop);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Imóvel não encontrado.');
        this.loading.set(false);
      }
    });
  }

  mediaUrl = resolveMediaUrl;
  txLabel = transactionLabel;
  typeLabel = propertyTypeLabel;

  contactLink(property: Property): string | null {
    const ag = this.agency();
    if (!ag) return null;
    return whatsappLink(ag.whatsapp ?? ag.phone, `Olá! Tenho interesse no imóvel "${property.title}".`);
  }
}
