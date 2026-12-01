import { ChangeDetectionStrategy, Component, OnInit, inject } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { applyTheme, resolveMediaUrl } from '../../core/api.utils';

@Component({
  selector: 'app-admin-layout',
  standalone: true,
  imports: [CommonModule, RouterLink, RouterLinkActive, RouterOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="admin-shell">
      @if (auth.agency(); as ag) {
        <aside class="panel-card admin-sidebar">
          <div class="agency-box">
            @if (mediaUrl(ag.logoUrl); as logo) {
              <img [src]="logo" [alt]="ag.name" class="logo" />
            } @else {
              <div class="logo-fallback">{{ ag.name.slice(0, 2).toUpperCase() }}</div>
            }
            <div class="agency-meta">
              <h2>{{ ag.name }}</h2>
              <p class="user-line">{{ auth.user()?.name }}</p>
              <span class="badge">{{ auth.user()?.role }}</span>
            </div>
          </div>

          <nav class="admin-nav">
            <a routerLink="/painel/imoveis" routerLinkActive="active">Imóveis</a>
            @if (auth.isOwner()) {
              <a routerLink="/painel/marca" routerLinkActive="active">Marca & Tema</a>
              <a routerLink="/painel/equipe" routerLinkActive="active">Equipe</a>
            }
          </nav>

          <div class="sidebar-actions">
            <a [routerLink]="['/', ag.slug]" class="btn btn-outline btn-sm">Ver Vitrine ↗</a>
            <button type="button" class="btn btn-outline btn-sm" (click)="auth.logout()">Sair</button>
          </div>
        </aside>
      }

      <section class="admin-workspace">
        <router-outlet />
      </section>
    </div>
  `,
  styles: [`
    .admin-shell { display: grid; grid-template-columns: 260px minmax(0, 1fr); gap: 1.5rem; align-items: start; }
    .admin-sidebar { position: sticky; top: 84px; display: flex; flex-direction: column; gap: 1.15rem; }
    .agency-box { display: flex; align-items: center; gap: 0.85rem; }
    .logo, .logo-fallback { width: 50px; height: 50px; border-radius: 10px; object-fit: cover; flex-shrink: 0; }
    .logo-fallback { background: var(--brand-primary); color: #fff; display: grid; place-items: center; font-weight: 700; }
    .agency-meta h2 { margin: 0; font-size: 1.05rem; line-height: 1.25; }
    .user-line { margin: 0.15rem 0 0.3rem; font-size: 0.82rem; color: var(--brand-muted); }
    .admin-nav { display: flex; flex-direction: column; gap: 0.35rem; }
    .admin-nav a { padding: 0.6rem 0.85rem; border-radius: 10px; text-decoration: none; font-weight: 600; font-size: 0.92rem; color: var(--brand-muted); transition: background-color 0.15s, color 0.15s; }
    .admin-nav a:hover { background: var(--brand-primary-soft); color: var(--brand-primary); }
    .admin-nav a.active { background: var(--brand-primary); color: #ffffff; }
    .sidebar-actions { display: grid; grid-template-columns: 1fr 1fr; gap: 0.5rem; padding-top: 0.85rem; border-top: 1px solid var(--brand-border); }
    .admin-workspace { min-width: 0; }
    @media (max-width: 960px) {
      .admin-shell { grid-template-columns: 1fr; }
      .admin-sidebar { position: static; }
      .admin-nav { flex-direction: row; flex-wrap: wrap; }
      .sidebar-actions { display: flex; flex-wrap: wrap; }
    }
  `]
})
export class AdminLayoutComponent implements OnInit {
  readonly auth = inject(AuthService);

  ngOnInit(): void {
    const ag = this.auth.agency();
    if (ag) {
      applyTheme(ag.theme);
    }
  }

  mediaUrl = resolveMediaUrl;
}
