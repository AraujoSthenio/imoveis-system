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
    @if (auth.agency(); as ag) {
      <section class="admin-head panel-card">
        <div class="agency-info">
          @if (mediaUrl(ag.logoUrl); as logo) {
            <img [src]="logo" [alt]="ag.name" class="logo" />
          }
          <div>
            <h2>{{ ag.name }}</h2>
            <p class="user-line">
              {{ auth.user()?.name }} · <span class="badge">{{ auth.user()?.role }}</span>
            </p>
          </div>
        </div>
        <div class="head-actions">
          <a [routerLink]="['/', ag.slug]" class="btn btn-outline btn-sm">Ver Vitrine ↗</a>
          <button type="button" class="btn btn-outline btn-sm" (click)="auth.logout()">Sair</button>
        </div>
      </section>

      <nav class="admin-tabs">
        <a routerLink="/painel/imoveis" routerLinkActive="active">Imóveis</a>
        @if (auth.isOwner()) {
          <a routerLink="/painel/marca" routerLinkActive="active">Marca & Tema</a>
          <a routerLink="/painel/equipe" routerLinkActive="active">Equipe</a>
        }
      </nav>
    }

    <router-outlet />
  `,
  styles: [`
    .admin-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 1rem; margin-bottom: 1rem; }
    .agency-info { display: flex; align-items: center; gap: 0.85rem; }
    .logo { width: 46px; height: 46px; border-radius: 8px; object-fit: cover; }
    h2 { margin: 0; font-size: 1.2rem; }
    .user-line { margin: 0.2rem 0 0; font-size: 0.85rem; opacity: 0.78; }
    .head-actions { display: flex; gap: 0.6rem; }
    .admin-tabs { display: flex; gap: 0.5rem; margin-bottom: 1.25rem; border-bottom: 1px solid rgba(15,23,42,0.12); padding-bottom: 0.5rem; }
    .admin-tabs a { padding: 0.45rem 0.9rem; border-radius: 8px; text-decoration: none; font-weight: 600; font-size: 0.92rem; opacity: 0.72; }
    .admin-tabs a.active { background: var(--brand-primary); color: #fff; opacity: 1; }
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
