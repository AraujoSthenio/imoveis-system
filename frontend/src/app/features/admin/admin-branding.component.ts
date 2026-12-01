import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgencyAdminService, UpdateAgencyPayload } from '../../core/agency-admin.service';
import { AuthService } from '../../core/auth.service';
import { Agency, ThemeFont, ThemeRadius } from '../../core/models';
import { applyTheme, extractErrorMessage, resolveMediaUrl } from '../../core/api.utils';

@Component({
  selector: 'app-admin-branding',
  standalone: true,
  imports: [CommonModule, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }
    @if (success()) {
      <div class="alert alert-success">{{ success() }}</div>
    }

    @if (loading()) {
      <p class="status-box">Carregando configurações...</p>
    } @else {
      <div class="branding-grid">
        <section class="panel-card">
          <h2>Logotipo da Imobiliária</h2>
          <div class="logo-row">
            @if (logoUrl(); as logo) {
              <img [src]="logo" alt="Logotipo" class="logo-preview" />
            } @else {
              <div class="logo-preview empty">Sem logotipo</div>
            }
            <div class="logo-actions">
              <label class="btn btn-primary btn-sm">
                Enviar logotipo
                <input type="file" accept="image/*" hidden (change)="onLogoSelected($event)" />
              </label>
              @if (logoUrl()) {
                <button type="button" class="btn btn-danger btn-sm" (click)="removeLogo()">Remover</button>
              }
            </div>
          </div>
        </section>

        <form (ngSubmit)="save()" class="panel-card form-grid">
          <div class="field field-full"><h2>Dados & Aparência</h2></div>

          <div class="field">
            <label for="name">Nome *</label>
            <input id="name" name="name" required [(ngModel)]="form.name" />
          </div>

          <div class="field">
            <label for="tagline">Slogan</label>
            <input id="tagline" name="tagline" [(ngModel)]="form.tagline" />
          </div>

          <div class="field">
            <label for="email">E-mail de contato</label>
            <input id="email" name="email" type="email" [(ngModel)]="form.email" />
          </div>

          <div class="field">
            <label for="phone">Telefone</label>
            <input id="phone" name="phone" [(ngModel)]="form.phone" />
          </div>

          <div class="field">
            <label for="whatsapp">WhatsApp</label>
            <input id="whatsapp" name="whatsapp" [(ngModel)]="form.whatsapp" />
          </div>

          <div class="field">
            <label for="city">Cidade</label>
            <input id="city" name="city" [(ngModel)]="form.city" />
          </div>

          <div class="field">
            <label for="state">UF</label>
            <input id="state" name="state" maxlength="2" [(ngModel)]="form.state" />
          </div>

          <div class="field">
            <label for="neighborhood">Bairro</label>
            <input id="neighborhood" name="neighborhood" [(ngModel)]="form.neighborhood" />
          </div>

          <div class="field">
            <label for="primary">Cor primária</label>
            <input id="primary" name="themePrimary" type="color" [(ngModel)]="form.themePrimary" (ngModelChange)="preview()" />
          </div>

          <div class="field">
            <label for="accent">Cor de destaque</label>
            <input id="accent" name="themeAccent" type="color" [(ngModel)]="form.themeAccent" (ngModelChange)="preview()" />
          </div>

          <div class="field">
            <label for="surface">Fundo da página</label>
            <input id="surface" name="themeSurface" type="color" [(ngModel)]="form.themeSurface" (ngModelChange)="preview()" />
          </div>

          <div class="field">
            <label for="ink">Cor do texto</label>
            <input id="ink" name="themeInk" type="color" [(ngModel)]="form.themeInk" (ngModelChange)="preview()" />
          </div>

          <div class="field">
            <label for="font">Tipografia</label>
            <select id="font" name="themeFont" [(ngModel)]="form.themeFont" (ngModelChange)="preview()">
              <option value="SANS">Moderna (Sans)</option>
              <option value="SERIF">Clássica (Serif)</option>
              <option value="ROUNDED">Suave (Rounded)</option>
            </select>
          </div>

          <div class="field">
            <label for="radius">Cantos</label>
            <select id="radius" name="themeRadius" [(ngModel)]="form.themeRadius" (ngModelChange)="preview()">
              <option value="SHARP">Retos</option>
              <option value="SOFT">Arredondados</option>
              <option value="PILL">Bem arredondados</option>
            </select>
          </div>

          <div class="field-full save-row">
            <button type="submit" class="btn btn-primary" [disabled]="saving()">
              {{ saving() ? 'Salvando...' : 'Salvar Marca e Tema' }}
            </button>
          </div>
        </form>
      </div>
    }
  `,
  styles: [`
    .branding-grid { display: flex; flex-direction: column; gap: 1.15rem; }
    h2 { margin: 0 0 0.75rem; font-size: 1.15rem; }
    .logo-row { display: flex; align-items: center; gap: 1rem; flex-wrap: wrap; }
    .logo-preview { width: 88px; height: 88px; border-radius: var(--brand-radius); object-fit: cover; border: 1px solid rgba(15,23,42,0.12); }
    .logo-preview.empty { display: grid; place-items: center; font-size: 0.78rem; opacity: 0.6; }
    .logo-actions { display: flex; gap: 0.6rem; }
    .save-row { display: flex; justify-content: flex-end; }
  `]
})
export class AdminBrandingComponent implements OnInit {
  private readonly admin = inject(AgencyAdminService);
  private readonly auth = inject(AuthService);

  loading = signal(true);
  saving = signal(false);
  logoUrl = signal<string | null>(null);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  form: UpdateAgencyPayload = {
    name: '',
    tagline: '',
    email: '',
    phone: '',
    whatsapp: '',
    street: '',
    number: '',
    neighborhood: '',
    city: '',
    state: '',
    zipCode: '',
    themePrimary: '#0f766e',
    themeAccent: '#c2410c',
    themeSurface: '#f6f3ee',
    themeInk: '#1c1917',
    themeFont: 'SANS' as ThemeFont,
    themeRadius: 'SOFT' as ThemeRadius
  };

  ngOnInit(): void {
    this.admin.getProfile().subscribe({
      next: (ag) => {
        this.applyAgency(ag);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err, 'Erro ao carregar dados da imobiliária.'));
        this.loading.set(false);
      }
    });
  }

  preview(): void {
    applyTheme({
      primary: this.form.themePrimary ?? '#0f766e',
      accent: this.form.themeAccent ?? '#c2410c',
      surface: this.form.themeSurface ?? '#f6f3ee',
      ink: this.form.themeInk ?? '#1c1917',
      font: this.form.themeFont ?? 'SANS',
      radius: this.form.themeRadius ?? 'SOFT'
    });
  }

  save(): void {
    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);

    this.admin.updateProfile(this.form).subscribe({
      next: (ag) => {
        this.applyAgency(ag);
        this.auth.updateCachedAgency(ag);
        this.saving.set(false);
        this.success.set('Dados e tema atualizados.');
      },
      error: (err) => {
        this.saving.set(false);
        this.error.set(extractErrorMessage(err, 'Erro ao atualizar dados.'));
      }
    });
  }

  onLogoSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    input.value = '';
    if (!file) return;

    this.admin.uploadLogo(file).subscribe({
      next: (ag) => {
        this.applyAgency(ag, true);
        this.auth.updateCachedAgency(ag);
        this.success.set('Logotipo atualizado.');
      },
      error: (err) => this.error.set(extractErrorMessage(err, 'Erro ao enviar logotipo.'))
    });
  }

  removeLogo(): void {
    this.admin.deleteLogo().subscribe({
      next: (ag) => {
        this.applyAgency(ag);
        this.auth.updateCachedAgency(ag);
        this.success.set('Logotipo removido.');
      },
      error: (err) => this.error.set(extractErrorMessage(err, 'Erro ao remover logotipo.'))
    });
  }

  private applyAgency(ag: Agency, bustCache = false): void {
    this.form = {
      name: ag.name,
      tagline: ag.tagline ?? '',
      email: ag.email ?? '',
      phone: ag.phone ?? '',
      whatsapp: ag.whatsapp ?? '',
      street: ag.street ?? '',
      number: ag.number ?? '',
      neighborhood: ag.neighborhood ?? '',
      city: ag.city ?? '',
      state: ag.state ?? '',
      zipCode: ag.zipCode ?? '',
      themePrimary: ag.theme.primary,
      themeAccent: ag.theme.accent,
      themeSurface: ag.theme.surface,
      themeInk: ag.theme.ink,
      themeFont: ag.theme.font,
      themeRadius: ag.theme.radius
    };
    const resolved = resolveMediaUrl(ag.logoUrl);
    this.logoUrl.set(resolved && bustCache ? `${resolved}?t=${Date.now()}` : resolved);
    applyTheme(ag.theme);
  }
}
