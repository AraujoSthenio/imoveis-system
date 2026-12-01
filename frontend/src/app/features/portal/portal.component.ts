import { ChangeDetectionStrategy, Component, OnInit, computed, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { PublicService } from '../../core/public.service';
import { PublicAgencySummary } from '../../core/models';
import { resetTheme, resolveMediaUrl } from '../../core/api.utils';

@Component({
  selector: 'app-portal',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <section class="hero-banner portal-hero">
      <div class="hero-copy">
        <span class="eyebrow">Plataforma Multi-Tenant de Imóveis</span>
        <h1>Explore vitrines imobiliárias com identidade própria</h1>
        <p class="subtitle">
          Cada imobiliária conta com catálogo exclusivo, filtros inteligentes, galeria de fotos e painel de gestão completo.
        </p>
        <div class="hero-actions">
          <a routerLink="/painel" class="btn btn-primary">Acessar Painel</a>
          <a routerLink="/setup" class="btn btn-outline">Cadastrar Imobiliária</a>
        </div>
      </div>

      <div class="hero-search panel-card">
        <label for="portal-search">Encontre uma imobiliária</label>
        <input
          id="portal-search"
          type="search"
          placeholder="Nome, cidade ou endereço (ex: aurora)..."
          [ngModel]="search()"
          (ngModelChange)="search.set($event)"
        />
        <p class="search-count">
          {{ filteredAgencies().length }} {{ filteredAgencies().length === 1 ? 'imobiliária disponível' : 'imobiliárias disponíveis' }}
        </p>
      </div>
    </section>

    @if (loading()) {
      <div class="panel-card status-box">Carregando imobiliárias...</div>
    } @else if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else if (filteredAgencies().length === 0) {
      <div class="panel-card status-box">
        <p>Nenhuma imobiliária encontrada para a busca atual.</p>
        <a routerLink="/setup" class="btn btn-primary">Criar primeira imobiliária</a>
      </div>
    } @else {
      <div class="agency-grid">
        @for (agency of filteredAgencies(); track agency.id) {
          <a [routerLink]="['/', agency.slug]" class="agency-card panel-card">
            <div class="accent-bar" [style.background]="agency.theme.primary"></div>
            <div class="agency-top">
              @if (logoUrl(agency); as logo) {
                <img [src]="logo" [alt]="agency.name" class="agency-logo" />
              } @else {
                <div class="agency-initials" [style.background]="agency.theme.primary">
                  {{ initials(agency.name) }}
                </div>
              }
              <div class="agency-head">
                <h3>{{ agency.name }}</h3>
                @if (agency.city) {
                  <span class="location">{{ agency.city }}@if (agency.state) { · {{ agency.state }} }</span>
                }
              </div>
            </div>
            @if (agency.tagline) {
              <p class="tagline">{{ agency.tagline }}</p>
            }
            <div class="card-foot">
              <span class="slug-tag">/{{ agency.slug }}</span>
              <span class="visit" [style.color]="agency.theme.primary">Ver catálogo →</span>
            </div>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    .portal-hero { display: grid; grid-template-columns: minmax(0, 1.5fr) minmax(260px, 0.9fr); gap: 1.5rem; align-items: center; margin-bottom: 1.75rem; }
    .eyebrow { display: inline-block; font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--brand-primary); margin-bottom: 0.45rem; }
    .portal-hero h1 { margin: 0 0 0.6rem; font-size: clamp(1.5rem, 2.8vw, 2.35rem); line-height: 1.15; letter-spacing: -0.02em; }
    .subtitle { margin: 0 0 1.25rem; color: var(--brand-muted); max-width: 62ch; }
    .hero-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .hero-search { display: flex; flex-direction: column; gap: 0.55rem; }
    .hero-search label { font-size: 0.84rem; font-weight: 700; color: var(--brand-muted); }
    .hero-search input { width: 100%; padding: 0.72rem 0.9rem; border-radius: 10px; border: 1px solid var(--brand-border); font: inherit; }
    .search-count { margin: 0; font-size: 0.82rem; color: var(--brand-muted); }
    .agency-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(min(100%, 320px), 1fr)); gap: 1.25rem; }
    .agency-card { position: relative; overflow: hidden; text-decoration: none; display: flex; flex-direction: column; gap: 0.9rem; transition: transform 0.18s ease, box-shadow 0.18s ease, border-color 0.18s ease; }
    .agency-card:hover { transform: translateY(-3px); box-shadow: var(--shadow-lg); border-color: color-mix(in srgb, var(--brand-primary) 35%, transparent); }
    .accent-bar { position: absolute; top: 0; left: 0; right: 0; height: 5px; }
    .agency-top { display: flex; align-items: center; gap: 0.9rem; margin-top: 0.25rem; }
    .agency-logo, .agency-initials { width: 56px; height: 56px; border-radius: 12px; object-fit: cover; flex-shrink: 0; }
    .agency-initials { color: #fff; display: grid; place-items: center; font-weight: 700; font-size: 1.1rem; }
    .agency-head h3 { margin: 0; font-size: 1.12rem; }
    .location { font-size: 0.84rem; color: var(--brand-muted); }
    .tagline { margin: 0; font-size: 0.92rem; color: var(--brand-muted); }
    .card-foot { display: flex; justify-content: space-between; align-items: center; gap: 0.5rem; margin-top: auto; padding-top: 0.75rem; border-top: 1px solid var(--brand-border); }
    .slug-tag { font-size: 0.78rem; color: var(--brand-muted); font-family: ui-monospace, monospace; }
    .visit { font-size: 0.88rem; font-weight: 700; }
    @media (max-width: 860px) { .portal-hero { grid-template-columns: 1fr; } }
  `]
})
export class PortalComponent implements OnInit {
  private readonly publicService = inject(PublicService);

  agencies = signal<PublicAgencySummary[]>([]);
  loading = signal(true);
  error = signal<string | null>(null);
  search = signal('');

  filteredAgencies = computed(() => {
    const term = this.search().trim().toLowerCase();
    if (!term) return this.agencies();
    return this.agencies().filter(
      (a) =>
        a.name.toLowerCase().includes(term) ||
        (a.city ?? '').toLowerCase().includes(term) ||
        a.slug.toLowerCase().includes(term)
    );
  });

  ngOnInit(): void {
    resetTheme();
    this.publicService.listAgencies().subscribe({
      next: (list) => {
        this.agencies.set(list);
        this.loading.set(false);
      },
      error: () => {
        this.error.set('Não foi possível carregar as imobiliárias. Verifique se a API está em execução.');
        this.loading.set(false);
      }
    });
  }

  logoUrl(agency: PublicAgencySummary): string | null {
    return resolveMediaUrl(agency.logoUrl);
  }

  initials(name: string): string {
    return name
      .split(/\s+/)
      .slice(0, 2)
      .map((part) => part.charAt(0).toUpperCase())
      .join('');
  }
}
