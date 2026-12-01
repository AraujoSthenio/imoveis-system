import { Component, inject } from '@angular/core';
import { RouterOutlet, RouterLink } from '@angular/router';
import { AuthService } from './core/auth.service';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RouterOutlet, RouterLink],
  template: `
    <header class="header">
      <div class="container">
        <a routerLink="/" class="logo">Imóveis Online</a>
        <nav>
          <a routerLink="/">Vitrines</a>
          @if (auth.isAuthenticated()) {
            <a routerLink="/painel">Painel</a>
          } @else {
            <a routerLink="/painel/login">Entrar</a>
          }
        </nav>
      </div>
    </header>
    <main class="container page-main">
      <router-outlet />
    </main>
  `,
  styles: [`
    .header {
      background: #1e293b;
      color: white;
      padding: 0.9rem 0;
      margin-bottom: 1.75rem;
    }
    .header .container {
      display: flex;
      justify-content: space-between;
      align-items: center;
    }
    .logo {
      font-size: 1.2rem;
      font-weight: 700;
      color: white;
      text-decoration: none;
    }
    nav {
      display: flex;
      gap: 1.25rem;
    }
    nav a {
      color: #cbd5e1;
      text-decoration: none;
      font-weight: 500;
    }
    nav a:hover {
      color: white;
    }
    .page-main {
      padding-bottom: 3rem;
    }
  `]
})
export class AppComponent {
  readonly auth = inject(AuthService);
}
