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
      <p class="status-box">Carregando imóvel...</p>
    } @else if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else if (property(); as p) {
      <article class="detail panel-card">
        @if (p.images.length > 0) {
          <div class="gallery">
            <img [src]="mediaUrl(p.images[selectedIndex()].url)" [alt]="p.title" class="main-photo" />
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
          </div>
        }

        <div class="head-row">
          <div>
            <div class="badges">
              <span class="badge badge-primary">{{ txLabel(p.transactionType) }}</span>
              <span class="badge">{{ typeLabel(p.propertyType) }}</span>
            </div>
            <h1>{{ p.title }}</h1>
            <p class="price">{{ p.price | currency:'BRL':'symbol':'1.0-0' }}</p>
          </div>
          @if (contactLink(p); as link) {
            <a [href]="link" target="_blank" rel="noopener" class="btn btn-accent">Tenho interesse (WhatsApp)</a>
          }
        </div>

        @if (p.description) {
          <p class="description">{{ p.description }}</p>
        }

        <dl class="info">
          @if (p.areaM2) { <dt>Área</dt><dd>{{ p.areaM2 }} m²</dd> }
          @if (p.bedrooms != null) { <dt>Quartos</dt><dd>{{ p.bedrooms }}</dd> }
          @if (p.bathrooms != null) { <dt>Banheiros</dt><dd>{{ p.bathrooms }}</dd> }
          @if (p.parkingSpaces != null) { <dt>Vagas</dt><dd>{{ p.parkingSpaces }}</dd> }
          @if (p.city || p.neighborhood || p.street) {
            <dt>Localização</dt>
            <dd>
              @if (p.street) { {{ p.street }}{{ p.number ? ', ' + p.number : '' }} }
              @if (p.neighborhood) { {{ p.street ? ' — ' : '' }}{{ p.neighborhood }} }
              @if (p.city) { <br />{{ p.city }}@if (p.state) { / {{ p.state }} } }
            </dd>
          }
          @if (p.latitude != null && p.longitude != null) {
            <dt>Mapa</dt>
            <dd>
              <a
                [href]="'https://www.openstreetmap.org/?mlat=' + p.latitude + '&mlon=' + p.longitude + '#map=16/' + p.latitude + '/' + p.longitude"
                target="_blank"
                rel="noopener"
                class="map-link"
              >
                Abrir localização no mapa ({{ p.latitude }}, {{ p.longitude }}) ↗
              </a>
            </dd>
          }
        </dl>

        <footer class="audit">
          Atualizado em {{ p.updatedAt | date:'dd/MM/yyyy HH:mm' }}
          @if (p.ownerName) { · Corretor: {{ p.ownerName }} }
        </footer>
      </article>
    }
  `,
  styles: [`
    .back { display: inline-block; margin-bottom: 1rem; color: var(--brand-primary); text-decoration: none; font-weight: 600; }
    .gallery { margin-bottom: 1.5rem; }
    .main-photo { width: 100%; max-height: 460px; object-fit: cover; border-radius: var(--brand-radius); display: block; }
    .thumbs { display: flex; gap: 0.5rem; margin-top: 0.6rem; overflow-x: auto; }
    .thumb-btn { border: 2px solid transparent; padding: 0; border-radius: 8px; overflow: hidden; cursor: pointer; background: none; flex-shrink: 0; }
    .thumb-btn.active { border-color: var(--brand-primary); }
    .thumb-btn img { width: 80px; height: 56px; object-fit: cover; display: block; }
    .head-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: flex-start; gap: 1rem; margin-bottom: 1rem; }
    .badges { display: flex; gap: 0.5rem; margin-bottom: 0.5rem; }
    h1 { margin: 0 0 0.35rem; font-size: 1.55rem; }
    .price { font-size: 1.7rem; font-weight: 700; color: var(--brand-primary); margin: 0; }
    .description { line-height: 1.65; white-space: pre-line; margin-bottom: 1.5rem; }
    .info { display: grid; grid-template-columns: 120px 1fr; gap: 0.5rem 1rem; margin-bottom: 1.5rem; }
    dt { font-weight: 600; opacity: 0.72; }
    dd { margin: 0; }
    .map-link { color: var(--brand-primary); font-weight: 600; }
    .audit { font-size: 0.8rem; opacity: 0.65; border-top: 1px solid rgba(15,23,42,0.1); padding-top: 0.85rem; }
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
