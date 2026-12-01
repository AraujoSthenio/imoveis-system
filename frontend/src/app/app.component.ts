import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink, RouterLinkActive } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  template: `
    <div class="app-shell">
      <header class="topbar">
        <div class="container topbar-inner">
          <a routerLink="/" class="brand-mark">
            <span class="brand-icon" aria-hidden="true">⌂</span>
            <span>Imóveis Online</span>
          </a>
          <nav class="topnav">
            <a routerLink="/" routerLinkActive="active" [routerLinkActiveOptions]="{ exact: true }">Vitrines</a>
            <a routerLink="/setup" routerLinkActive="active" class="hide-xs">Cadastrar Imobiliária</a>
            @if (auth.isAuthenticated()) {
              <a routerLink="/painel" routerLinkActive="active" class="nav-cta">Painel</a>
            } @else {
              <a routerLink="/painel/login" routerLinkActive="active" class="nav-cta">Entrar</a>
            }
          </nav>
        </div>
      </header>

      <main class="container page-main">
        <router-outlet />
      </main>

      <footer class="site-footer">
        <div class="container footer-inner">
          <span>Imóveis Online · Vitrines multi-tenant para imobiliárias</span>
          <a routerLink="/setup">Criar nova vitrine</a>
        </div>
      </footer>
    </div>
  `,
  styles: [`
    .app-shell {
      min-height: 100dvh;
      display: flex;
      flex-direction: column;
    }
    .topbar {
      position: sticky;
      top: 0;
      z-index: 40;
      background: rgba(15, 23, 42, 0.92);
      backdrop-filter: blur(12px);
      border-bottom: 1px solid rgba(255, 255, 255, 0.08);
      color: #ffffff;
    }
    .topbar-inner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1rem;
      min-height: 64px;
      padding-block: 0.5rem;
    }
    .brand-mark {
      display: inline-flex;
      align-items: center;
      gap: 0.6rem;
      font-size: 1.12rem;
      font-weight: 700;
      letter-spacing: -0.01em;
      color: #ffffff;
      text-decoration: none;
    }
    .brand-icon {
      width: 32px;
      height: 32px;
      border-radius: 9px;
      display: grid;
      place-items: center;
      background: var(--brand-primary);
      font-size: 1.05rem;
    }
    .topnav {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }
    .topnav a {
      color: #cbd5e1;
      text-decoration: none;
      font-weight: 500;
      font-size: 0.9rem;
      padding: 0.42rem 0.78rem;
      border-radius: 9px;
      transition: background-color 0.15s, color 0.15s;
    }
    .topnav a:hover,
    .topnav a.active {
      color: #ffffff;
      background: rgba(255, 255, 255, 0.1);
    }
    .topnav a.nav-cta {
      background: var(--brand-primary);
      color: #ffffff;
      font-weight: 600;
    }
    .page-main {
      flex: 1;
      padding-block: clamp(1.25rem, 2.5vw, 2.25rem) clamp(2.5rem, 4vw, 4rem);
    }
    .site-footer {
      border-top: 1px solid var(--brand-border);
      background: rgba(255, 255, 255, 0.65);
      padding-block: 1.1rem;
      font-size: 0.84rem;
      color: var(--brand-muted);
    }
    .footer-inner {
      display: flex;
      justify-content: space-between;
      align-items: center;
      flex-wrap: wrap;
      gap: 0.75rem;
    }
    .footer-inner a {
      color: var(--brand-primary);
      font-weight: 600;
      text-decoration: none;
    }
    @media (max-width: 560px) {
      .hide-xs {
        display: none;
      }
    }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
}
