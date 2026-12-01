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
        <div class="panel-card kpi"><span>Total</span><strong>{{ s.totalProperties }}</strong></div>
        <div class="panel-card kpi"><span>Ativos</span><strong>{{ s.activeProperties }}</strong></div>
        <div class="panel-card kpi"><span>Venda</span><strong>{{ s.forSale }}</strong></div>
        <div class="panel-card kpi"><span>Aluguel</span><strong>{{ s.forRent }}</strong></div>
        <div class="panel-card kpi"><span>Equipe</span><strong>{{ s.teamCount }}</strong></div>
      </div>
    }

    <div class="toolbar">
      <div class="filter-group">
        <input type="search" placeholder="Buscar imóvel..." [ngModel]="q()" (ngModelChange)="q.set($event); reload()" />
        <select [ngModel]="activeFilter()" (ngModelChange)="activeFilter.set($event); reload()">
          <option value="all">Todos</option>
          <option value="true">Somente ativos</option>
          <option value="false">Inativos</option>
        </select>
        <select [ngModel]="txFilter()" (ngModelChange)="txFilter.set($event); reload()">
          <option value="">Venda / Aluguel</option>
          <option value="SALE">Venda</option>
          <option value="RENT">Aluguel</option>
        </select>
      </div>
      <a routerLink="/painel/imoveis/novo" class="btn btn-primary">+ Novo Imóvel</a>
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }

    @if (loading()) {
      <p class="status-box">Carregando imóveis...</p>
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
              <div>
                <div class="badges">
                  <span class="badge badge-primary">{{ txLabel(p.transactionType) }}</span>
                  <span class="badge">{{ typeLabel(p.propertyType) }}</span>
                  @if (!p.active) {
                    <span class="badge badge-inactive">Inativo</span>
                  }
                </div>
                <h3>{{ p.title }}</h3>
                <p class="item-meta">
                  <strong>{{ p.price | currency:'BRL':'symbol':'1.0-0' }}</strong>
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
    .kpi-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 0.75rem; margin-bottom: 1.25rem; }
    .kpi { padding: 0.85rem 1rem; display: flex; flex-direction: column; gap: 0.2rem; }
    .kpi span { font-size: 0.78rem; opacity: 0.7; }
    .kpi strong { font-size: 1.35rem; color: var(--brand-primary); }
    .toolbar { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
    .filter-group { display: flex; flex-wrap: wrap; gap: 0.5rem; }
    .filter-group input, .filter-group select { padding: 0.48rem 0.7rem; border-radius: 8px; border: 1px solid rgba(15,23,42,0.2); font: inherit; background: #fff; }
    .list { display: flex; flex-direction: column; gap: 0.75rem; }
    .item-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; padding: 0.9rem 1rem; }
    .item-main { display: flex; align-items: center; gap: 0.9rem; }
    .item-thumb { width: 88px; height: 64px; border-radius: 8px; object-fit: cover; flex-shrink: 0; }
    .item-thumb.empty { display: grid; place-items: center; background: rgba(15,23,42,0.06); font-size: 0.75rem; opacity: 0.6; }
    .badges { display: flex; gap: 0.35rem; margin-bottom: 0.25rem; }
    h3 { margin: 0 0 0.2rem; font-size: 1.02rem; }
    .item-meta { margin: 0; font-size: 0.86rem; opacity: 0.78; }
    .item-actions { display: flex; gap: 0.5rem; }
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
