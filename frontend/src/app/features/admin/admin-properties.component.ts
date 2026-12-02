import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, CurrencyPipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { AgencyAdminService } from '../../core/agency-admin.service';
import { AgencySummary, Page, Property } from '../../core/models';
import { extractErrorMessage, propertyTypeLabel, resolveMediaUrl, transactionLabel } from '../../core/api.utils';

@Component({
  selector: 'app-admin-properties',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink, CurrencyPipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (summary(); as s) {
      <div class="kpi-grid">
        <div class="panel-card kpi"><span>Total de Imóveis</span><strong>{{ s.totalProperties }}</strong></div>
        <div class="panel-card kpi"><span>Ativos na Vitrine</span><strong>{{ s.activeProperties }}</strong></div>
        <div class="panel-card kpi"><span>À Venda</span><strong>{{ s.forSale }}</strong></div>
        <div class="panel-card kpi"><span>Para Aluguel</span><strong>{{ s.forRent }}</strong></div>
        <div class="panel-card kpi"><span>Equipe</span><strong>{{ s.teamCount }}</strong></div>
      </div>
    }

    <section class="panel-card toolbar">
      <div class="filter-group">
        <input type="search" placeholder="Buscar por título, bairro ou cidade..." [ngModel]="q()" (ngModelChange)="q.set($event); reload()" />
        <select [ngModel]="activeFilter()" (ngModelChange)="activeFilter.set($event); reload()">
          <option value="all">Todos os status</option>
          <option value="true">Somente ativos</option>
          <option value="false">Inativos</option>
        </select>
        <select [ngModel]="txFilter()" (ngModelChange)="txFilter.set($event); reload()">
          <option value="">Venda e Aluguel</option>
          <option value="SALE">Venda</option>
          <option value="RENT">Aluguel</option>
        </select>
      </div>
      <a routerLink="/painel/imoveis/novo" class="btn btn-primary">+ Novo Imóvel</a>
    </section>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }

    @if (loading()) {
      <div class="panel-card status-box">Carregando imóveis...</div>
    } @else if (properties().length === 0) {
      <div class="panel-card status-box">
        <p>Nenhum imóvel encontrado.</p>
        <a routerLink="/painel/imoveis/novo" class="btn btn-primary">Cadastrar primeiro imóvel</a>
      </div>
    } @else {
      <div class="list">
        @for (p of properties(); track p.id) {
          <div class="panel-card item-row">
            <div class="item-main">
              @if (mediaUrl(p.coverImageUrl); as img) {
                <img [src]="img" [alt]="p.title" class="item-thumb" />
              } @else {
                <div class="item-thumb empty">Sem foto</div>
              }
              <div class="item-info">
                <div class="badges">
                  @for (tx of p.transactionTypes; track tx) {
                    <span class="badge badge-primary">{{ txLabel(tx) }}</span>
                  }
                  <span class="badge">{{ typeLabel(p.propertyType) }}</span>
                  @if (!p.active) {
                    <span class="badge badge-inactive">Inativo</span>
                  }
                </div>
                <h3>{{ p.title }}</h3>
                <p class="item-meta">
                  @if (p.salePrice != null) {
                    <strong class="price-text">Venda: {{ p.salePrice | currency:'BRL':'symbol':'1.0-0' }}</strong>
                  }
                  @if (p.salePrice != null && p.rentPrice != null) { · }
                  @if (p.rentPrice != null) {
                    <strong class="price-text">Aluguel: {{ p.rentPrice | currency:'BRL':'symbol':'1.0-0' }}/mês</strong>
                  }
                  @if (p.city) { · {{ p.city }}@if (p.state) { / {{ p.state }} } }
                  · {{ p.images.length }} foto(s)
                </p>
              </div>
            </div>
            <div class="item-actions">
              <a [routerLink]="['/painel/imoveis', p.id]" class="btn btn-outline btn-sm">Editar / Fotos</a>
              @if (p.active) {
                <button type="button" class="btn btn-danger btn-sm" (click)="deactivate(p)">Desativar</button>
              }
            </div>
          </div>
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
  `,
  styles: [`
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 0.85rem; margin-bottom: 1.25rem; }
    .kpi { padding: 1rem 1.15rem; display: flex; flex-direction: column; gap: 0.25rem; border-top: 3px solid var(--brand-primary); }
    .kpi span { font-size: 0.8rem; color: var(--brand-muted); font-weight: 600; }
    .kpi strong { font-size: 1.65rem; line-height: 1.1; color: var(--brand-primary); }
    .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.85rem; margin-bottom: 1.15rem; }
    .filter-group { display: grid; grid-template-columns: minmax(200px, 1.4fr) repeat(2, minmax(140px, 0.8fr)); gap: 0.65rem; flex: 1; }
    .filter-group input, .filter-group select { width: 100%; padding: 0.56rem 0.78rem; border-radius: 9px; border: 1px solid var(--brand-border); font: inherit; background: #fff; }
    .list { display: flex; flex-direction: column; gap: 0.85rem; }
    .item-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: 1rem 1.15rem; }
    .item-main { display: flex; align-items: center; gap: 1rem; flex: 1; min-width: 240px; }
    .item-thumb { width: 108px; height: 74px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
    .item-thumb.empty { display: grid; place-items: center; background: rgba(15,23,42,0.06); font-size: 0.76rem; color: var(--brand-muted); }
    .badges { display: flex; flex-wrap: wrap; gap: 0.35rem; margin-bottom: 0.3rem; }
    h3 { margin: 0 0 0.25rem; font-size: 1.05rem; }
    .item-meta { margin: 0; font-size: 0.88rem; color: var(--brand-muted); }
    .price-text { color: var(--brand-primary); }
    .item-actions { display: flex; gap: 0.5rem; flex-wrap: wrap; }
    @media (max-width: 720px) {
      .filter-group { grid-template-columns: 1fr; width: 100%; }
      .item-actions { width: 100%; justify-content: flex-end; }
    }
  `]
})
export class AdminPropertiesComponent implements OnInit {
  private readonly admin = inject(AgencyAdminService);

  summary = signal<AgencySummary | null>(null);
  properties = signal<Property[]>([]);
  pageInfo = signal<Page<Property> | null>(null);
  loading = signal(true);
  error = signal<string | null>(null);

  q = signal('');
  activeFilter = signal<'all' | 'true' | 'false'>('all');
  txFilter = signal('');
  currentPage = signal(0);

  ngOnInit(): void {
    this.loadSummary();
    this.loadProperties();
  }

  reload(): void {
    this.currentPage.set(0);
    this.loadProperties();
  }

  goToPage(page: number): void {
    this.currentPage.set(page);
    this.loadProperties();
  }

  deactivate(property: Property): void {
    this.admin.deactivateProperty(property.id).subscribe({
      next: () => {
        this.loadSummary();
        this.loadProperties();
      },
      error: (err) => this.error.set(extractErrorMessage(err, 'Não foi possível desativar o imóvel.'))
    });
  }

  private loadSummary(): void {
    this.admin.getSummary().subscribe({
      next: (s) => this.summary.set(s),
      error: () => {}
    });
  }

  private loadProperties(): void {
    this.loading.set(true);
    this.error.set(null);
    const activeVal = this.activeFilter() === 'all' ? null : this.activeFilter() === 'true';

    this.admin.listProperties({
      active: activeVal,
      q: this.q() || undefined,
      transactionType: this.txFilter() || undefined,
      page: this.currentPage(),
      size: 10
    }).subscribe({
      next: (page) => {
        this.pageInfo.set(page);
        this.properties.set(page.content);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err, 'Erro ao carregar imóveis.'));
        this.loading.set(false);
      }
    });
  }

  mediaUrl = resolveMediaUrl;
  txLabel = transactionLabel;
  typeLabel = propertyTypeLabel;
}
