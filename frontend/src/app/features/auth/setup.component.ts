import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../core/auth.service';
import { extractErrorMessage, resetTheme } from '../../core/api.utils';

@Component({
  selector: 'app-setup',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="setup-split">
      <section class="hero-banner setup-intro">
        <span class="eyebrow">Onboarding de Imobiliária</span>
        <h1>Crie sua vitrine personalizada em minutos</h1>
        <p class="subtitle">
          Defina o endereço exclusivo da sua imobiliária, informe os canais de contato e crie o usuário proprietário inicial.
        </p>
        <div class="preview-slug">
          <span>Endereço da vitrine:</span>
          <code>/{{ slug || 'sua-imobiliaria' }}</code>
        </div>
      </section>

      <section class="panel-card">
        <h2>Dados de Cadastro</h2>
        <p class="card-sub">Preencha os campos obrigatórios para ativar a conta.</p>

        @if (error()) {
          <div class="alert alert-error">{{ error() }}</div>
        }

        <form (ngSubmit)="submit()" class="form-grid">
          <div class="field field-full">
            <label for="setupKey">Chave de cadastro (SETUP_KEY) *</label>
            <input id="setupKey" name="setupKey" type="password" required [(ngModel)]="setupKey" placeholder="Informe a chave configurada no servidor" />
          </div>

          <div class="field">
            <label for="agencyName">Nome da imobiliária *</label>
            <input id="agencyName" name="agencyName" required [(ngModel)]="agencyName" (ngModelChange)="syncSlug($event)" placeholder="Norte Imóveis" />
          </div>

          <div class="field">
            <label for="slug">Endereço (slug) *</label>
            <input id="slug" name="slug" required [(ngModel)]="slug" (ngModelChange)="slugEdited = true" placeholder="norte-imoveis" />
          </div>

          <div class="field field-full">
            <label for="tagline">Slogan</label>
            <input id="tagline" name="tagline" [(ngModel)]="tagline" placeholder="Encontre o imóvel certo para sua família" />
          </div>

          <div class="field">
            <label for="city">Cidade</label>
            <input id="city" name="city" [(ngModel)]="city" />
          </div>

          <div class="field">
            <label for="state">UF</label>
            <input id="state" name="state" maxlength="2" [(ngModel)]="state" placeholder="SP" />
          </div>

          <div class="field">
            <label for="phone">Telefone</label>
            <input id="phone" name="phone" [(ngModel)]="phone" />
          </div>

          <div class="field">
            <label for="whatsapp">WhatsApp</label>
            <input id="whatsapp" name="whatsapp" [(ngModel)]="whatsapp" placeholder="11999999999" />
          </div>

          <div class="field field-full section-divider">
            <strong>Dados do Proprietário</strong>
          </div>

          <div class="field">
            <label for="ownerName">Seu nome *</label>
            <input id="ownerName" name="ownerName" required [(ngModel)]="ownerName" />
          </div>

          <div class="field">
            <label for="ownerEmail">Seu e-mail *</label>
            <input id="ownerEmail" name="ownerEmail" type="email" required [(ngModel)]="ownerEmail" />
          </div>

          <div class="field field-full">
            <label for="ownerPassword">Senha (mín. 6 caracteres) *</label>
            <input id="ownerPassword" name="ownerPassword" type="password" minlength="6" required [(ngModel)]="ownerPassword" />
          </div>

          <div class="field-full actions">
            <a routerLink="/" class="btn btn-outline">Cancelar</a>
            <button type="submit" class="btn btn-primary" [disabled]="submitting()">
              {{ submitting() ? 'Criando...' : 'Criar Imobiliária' }}
            </button>
          </div>
        </form>
      </section>
    </div>
  `,
  styles: [`
    .setup-split { display: grid; grid-template-columns: minmax(260px, 0.78fr) minmax(0, 1.32fr); gap: 1.5rem; align-items: start; }
    .setup-intro { position: sticky; top: 84px; display: flex; flex-direction: column; gap: 0.75rem; }
    .eyebrow { font-size: 0.78rem; font-weight: 700; text-transform: uppercase; letter-spacing: 0.06em; color: var(--brand-primary); }
    .setup-intro h1 { margin: 0; font-size: clamp(1.35rem, 2.4vw, 1.95rem); line-height: 1.2; }
    .subtitle { margin: 0; color: var(--brand-muted); }
    .preview-slug { margin-top: 0.5rem; padding: 0.85rem; border-radius: 10px; background: rgba(255, 255, 255, 0.85); border: 1px solid var(--brand-border); display: flex; flex-direction: column; gap: 0.25rem; font-size: 0.84rem; color: var(--brand-muted); }
    .preview-slug code { font-size: 0.98rem; font-weight: 700; color: var(--brand-primary); word-break: break-all; }
    h2 { margin: 0 0 0.2rem; font-size: 1.35rem; }
    .card-sub { margin: 0 0 1.2rem; color: var(--brand-muted); font-size: 0.9rem; }
    .section-divider { padding-top: 0.5rem; border-top: 1px solid var(--brand-border); }
    .actions { display: flex; justify-content: flex-end; flex-wrap: wrap; gap: 0.75rem; margin-top: 0.5rem; }
    @media (max-width: 960px) { .setup-split { grid-template-columns: 1fr; } .setup-intro { position: static; } }
  `]
})
export class SetupComponent implements OnInit {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);

  setupKey = '';
  agencyName = '';
  slug = '';
  slugEdited = false;
  tagline = '';
  city = '';
  state = '';
  phone = '';
  whatsapp = '';
  ownerName = '';
  ownerEmail = '';
  ownerPassword = '';

  submitting = signal(false);
  error = signal<string | null>(null);

  ngOnInit(): void {
    resetTheme();
  }

  syncSlug(name: string): void {
    if (this.slugEdited) return;
    this.slug = name
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '')
      .slice(0, 40);
  }

  submit(): void {
    this.submitting.set(true);
    this.error.set(null);

    this.auth.setupAgency({
      setupKey: this.setupKey,
      slug: this.slug.trim().toLowerCase(),
      agencyName: this.agencyName.trim(),
      tagline: this.tagline.trim() || undefined,
      phone: this.phone.trim() || undefined,
      whatsapp: this.whatsapp.trim() || undefined,
      city: this.city.trim() || undefined,
      state: this.state.trim() || undefined,
      ownerName: this.ownerName.trim(),
      ownerEmail: this.ownerEmail.trim(),
      ownerPassword: this.ownerPassword
    }).subscribe({
      next: () => {
        this.submitting.set(false);
        this.router.navigate(['/painel']);
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(extractErrorMessage(err, 'Não foi possível criar a imobiliária.'));
      }
    });
  }
}
