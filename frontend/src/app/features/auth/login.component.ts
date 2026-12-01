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
    <div class="auth-wrap">
      <div class="panel-card auth-card">
        <h1>Entrar no Painel</h1>
        <p class="subtitle">Acesse com seu e-mail e senha de corretor ou proprietário.</p>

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

          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'Entrando...' : 'Entrar' }}
          </button>
        </form>

        <p class="footer-links">
          <a routerLink="/">← Voltar para vitrines</a>
          <a routerLink="/setup">Cadastrar imobiliária</a>
        </p>
      </div>
    </div>
  `,
  styles: [`
    .auth-wrap { display: flex; justify-content: center; padding: 2rem 0; }
    .auth-card { width: 100%; max-width: 420px; }
    h1 { margin: 0 0 0.25rem; font-size: 1.45rem; }
    .subtitle { margin: 0 0 1.25rem; opacity: 0.75; font-size: 0.92rem; }
    .auth-form { display: flex; flex-direction: column; gap: 1rem; }
    .footer-links { display: flex; justify-content: space-between; margin: 1.25rem 0 0; font-size: 0.85rem; }
    .footer-links a { color: var(--brand-primary); text-decoration: none; font-weight: 600; }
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
