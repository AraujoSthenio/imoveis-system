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
    <section class="hero panel-card">
      <div>
        <h1>Vitrines Imobiliárias</h1>
        <p class="subtitle">
          Escolha uma imobiliária abaixo para explorar os imóveis disponíveis ou acesse o painel para gerenciar seu catálogo.
        </p>
      </div>
      <div class="hero-actions">
        <a routerLink="/painel" class="btn btn-primary">Acessar Painel</a>
        <a routerLink="/setup" class="btn btn-outline">Cadastrar Imobiliária</a>
      </div>
    </section>

    <div class="search-row">
      <input
        type="search"
        placeholder="Buscar imobiliária por nome ou cidade..."
        [ngModel]="search()"
        (ngModelChange)="search.set($event)"
      />
    </div>

    @if (loading()) {
      <p class="status-box">Carregando imobiliárias...</p>
    } @else if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    } @else if (filteredAgencies().length === 0) {
      <div class="panel-card status-box">
        <p>Nenhuma imobiliária encontrada.</p>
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
              <div>
                <h3>{{ agency.name }}</h3>
                @if (agency.city) {
                  <span class="location">{{ agency.city }}@if (agency.state) { / {{ agency.state }} }</span>
                }
              </div>
            </div>
            @if (agency.tagline) {
              <p class="tagline">{{ agency.tagline }}</p>
            }
            <span class="visit" [style.color]="agency.theme.primary">Ver catálogo →</span>
          </a>
        }
      </div>
    }
  `,
  styles: [`
    .hero { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1.5rem; }
    .hero h1 { margin: 0 0 0.35rem; font-size: 1.6rem; }
    .subtitle { margin: 0; opacity: 0.78; max-width: 620px; }
    .hero-actions { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .search-row { margin-bottom: 1.25rem; }
    .search-row input { width: 100%; max-width: 420px; padding: 0.6rem 0.85rem; border-radius: 10px; border: 1px solid rgba(15,23,42,0.2); font: inherit; }
    .agency-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(280px, 1fr)); gap: 1.15rem; }
    .agency-card { position: relative; overflow: hidden; text-decoration: none; display: flex; flex-direction: column; gap: 0.75rem; transition: transform 0.15s, box-shadow 0.15s; }
    .agency-card:hover { transform: translateY(-2px); box-shadow: 0 10px 24px rgba(0,0,0,0.08); }
    .accent-bar { position: absolute; top: 0; left: 0; right: 0; height: 5px; }
    .agency-top { display: flex; align-items: center; gap: 0.85rem; margin-top: 0.25rem; }
    .agency-logo, .agency-initials { width: 48px; height: 48px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
    .agency-initials { color: #fff; display: grid; place-items: center; font-weight: 700; }
    .agency-top h3 { margin: 0; font-size: 1.08rem; }
    .location { font-size: 0.82rem; opacity: 0.7; }
    .tagline { margin: 0; font-size: 0.9rem; opacity: 0.82; }
    .visit { font-size: 0.88rem; font-weight: 600; margin-top: auto; }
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
