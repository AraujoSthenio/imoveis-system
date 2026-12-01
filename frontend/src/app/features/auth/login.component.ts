import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { extractErrorMessage, resetTheme } from '../../core/api.utils';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="auth-split">
      <section class="hero-banner auth-showcase">
        <span class="eyebrow">Painel da Imobiliária</span>
        <h1>Gerencie imóveis, fotos e identidade visual em um só lugar</h1>
        <p class="subtitle">
          Publique anúncios, reorganize galerias de fotos, personalize as cores da vitrine e controle os acessos da sua equipe.
        </p>
        <ul class="highlights">
          <li>Catálogo público com endereço exclusivo</li>
          <li>Upload e reordenação de fotos em alta qualidade</li>
          <li>Controle de permissões para proprietários e corretores</li>
        </ul>
      </section>

      <section class="panel-card auth-card">
        <h2>Entrar no Painel</h2>
        <p class="card-sub">Acesse com seu e-mail e senha cadastrados.</p>

        @if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        }

        <form (ngSubmit)="submit()" class="auth-form">
          <div class="field">
            <label for="email">E-mail</label>
            <input id="email" name="email" type="email" required [(ngModel)]="email" placeholder="voce@imobiliaria.com" />
          </div>

          <div class="field">
            <label for="password">Senha</label>
            <input id="password" name="password" type="password" required [(ngModel)]="password" placeholder="••••••" />
          </div>

          <button type="submit" class="btn btn-primary submit-btn" [disabled]="submitting()">
            {{ submitting() ? 'Entrando...' : 'Entrar no Painel' }}
          </button>
        </form>

        <p class="footer-links">
          <a routerLink="/">← Voltar para vitrines</a>
          <a routerLink="/setup">Cadastrar imobiliária</a>
        </p>
      </section>
    </div>
  `,
  styles: [`
    .auth-split { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(320px, 0.85fr); gap: 1.5rem; align-items: stretch; }
    .auth-showcase { display: flex; flex-direction: column; justify-content: center; gap: 0.75rem; }
    .eyebrow { font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--brand-primary); }
    .auth-showcase h1 { margin: 0; font-size: clamp(1.4rem, 2.5vw, 2rem); line-height: 1.2; }
    .subtitle { margin: 0; color: var(--brand-muted); max-width: 56ch; }
    .highlights { margin: 0.5rem 0 0; padding-left: 1.15rem; color: var(--brand-muted); display: flex; flex-direction: column; gap: 0.4rem; }
    .auth-card { display: flex; flex-direction: column; justify-content: center; }
    h2 { margin: 0 0 0.25rem; font-size: 1.45rem; }
    .card-sub { margin: 0 0 1.25rem; color: var(--brand-muted); font-size: 0.92rem; }
    .auth-form { display: flex; flex-direction: column; gap: 1rem; }
    .submit-btn { width: 100%; padding-block: 0.78rem; margin-top: 0.25rem; }
    .footer-links { display: flex; justify-content: space-between; flex-wrap: wrap; gap: 0.75rem; margin: 1.35rem 0 0; font-size: 0.86rem; }
    .footer-links a { color: var(--brand-primary); text-decoration: none; font-weight: 600; }
    @media (max-width: 900px) { .auth-split { grid-template-columns: 1fr; } }
  `]
})
export class LoginComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  email = '';
  password = '';
  submitting = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    resetTheme();
    if (this.auth.isAuthenticated()) {
      this.router.navigate(['/painel']);
    }
  }

  submit(): void {
    if (!this.email.trim() || !this.password) {
      this.error.set('Informe e-mail e senha.');
      return;
    }
    this.submitting.set(true);
    this.error.set(null);

    this.auth.login(this.email.trim(), this.password).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/painel']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(extractErrorMessage(err, 'E-mail ou senha inválidos.'));
      }
    });
  }
}
