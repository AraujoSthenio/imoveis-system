import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule, DatePipe } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AgencyAdminService } from '../../core/agency-admin.service';
import { AuthService } from '../../core/auth.service';
import { TeamMember, UserRole } from '../../core/models';
import { extractErrorMessage } from '../../core/api.utils';

@Component({
  selector: 'app-admin-team',
  standalone: true,
  imports: [CommonModule, FormsModule, DatePipe],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }
    @if (success()) {
      <div class="alert alert-success">{{ success() }}</div>
    }

    <div class="team-layout">
      <form (ngSubmit)="addMember()" class="panel-card form-grid add-form">
        <div class="field field-full"><h2>Adicionar Membro da Equipe</h2></div>

        <div class="field field-full">
          <label for="mName">Nome *</label>
          <input id="mName" name="name" required [(ngModel)]="newName" />
        </div>

        <div class="field field-full">
          <label for="mEmail">E-mail *</label>
          <input id="mEmail" name="email" type="email" required [(ngModel)]="newEmail" />
        </div>

        <div class="field">
          <label for="mPassword">Senha *</label>
          <input id="mPassword" name="password" type="password" minlength="6" required [(ngModel)]="newPassword" />
        </div>

        <div class="field">
          <label for="mRole">Perfil</label>
          <select id="mRole" name="role" [(ngModel)]="newRole">
            <option value="AGENT">Corretor (AGENT)</option>
            <option value="OWNER">Proprietário (OWNER)</option>
          </select>
        </div>

        <div class="field-full actions">
          <button type="submit" class="btn btn-primary" [disabled]="submitting()">
            {{ submitting() ? 'Adicionando...' : 'Adicionar Membro' }}
          </button>
        </div>
      </form>

      <section class="panel-card team-list">
        <h2>Membros Cadastrados ({{ members().length }})</h2>
        @if (loading()) {
          <p class="status-box">Carregando equipe...</p>
        } @else {
          @for (m of members(); track m.id) {
            <div class="member-row">
              <div>
                <div class="member-head">
                  <strong>{{ m.name }}</strong>
                  <span class="badge">{{ m.role }}</span>
                </div>
                <p class="meta">{{ m.email }} · Desde {{ m.createdAt | date:'dd/MM/yyyy' }}</p>
              </div>
              @if (m.id !== auth.user()?.id) {
                <button type="button" class="btn btn-danger btn-sm" (click)="remove(m)">Remover</button>
              }
            </div>
          }
        }
      </section>
    </div>
  `,
  styles: [`
    .team-layout { display: grid; grid-template-columns: minmax(280px, 0.9fr) minmax(0, 1.2fr); gap: 1.25rem; align-items: start; }
    h2 { margin: 0; font-size: 1.15rem; }
    .actions { display: flex; justify-content: flex-end; }
    .team-list h2 { margin-bottom: 0.85rem; }
    .member-row { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.85rem; padding: 0.85rem 0; border-top: 1px solid var(--brand-border); }
    .member-head { display: flex; align-items: center; gap: 0.45rem; flex-wrap: wrap; }
    .meta { margin: 0.2rem 0 0; font-size: 0.84rem; color: var(--brand-muted); }
    @media (max-width: 1020px) { .team-layout { grid-template-columns: 1fr; } }
  `]
})
export class AdminTeamComponent implements OnInit {
  private readonly admin = inject(AgencyAdminService);
  readonly auth = inject(AuthService);

  members = signal<TeamMember[]>([]);
  loading = signal(true);
  submitting = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  newName = '';
  newEmail = '';
  newPassword = '';
  newRole: UserRole = 'AGENT';

  ngOnInit(): void {
    this.load();
  }

  addMember(): void {
    this.submitting.set(true);
    this.error.set(null);
    this.success.set(null);

    this.admin.createTeamMember({
      name: this.newName.trim(),
      email: this.newEmail.trim(),
      password: this.newPassword,
      role: this.newRole
    }).subscribe({
      next: () => {
        this.newName = '';
        this.newEmail = '';
        this.newPassword = '';
        this.newRole = 'AGENT';
        this.submitting.set(false);
        this.success.set('Membro adicionado.');
        this.load();
      },
      error: (err) => {
        this.submitting.set(false);
        this.error.set(extractErrorMessage(err, 'Não foi possível adicionar o membro.'));
      }
    });
  }

  remove(member: TeamMember): void {
    this.admin.deleteTeamMember(member.id).subscribe({
      next: () => {
        this.members.update((list) => list.filter((m) => m.id !== member.id));
        this.success.set('Membro removido.');
      },
      error: (err) => this.error.set(extractErrorMessage(err, 'Erro ao remover membro.'))
    });
  }

  private load(): void {
    this.loading.set(true);
    this.admin.listTeam().subscribe({
      next: (list) => {
        this.members.set(list);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err, 'Erro ao carregar equipe.'));
        this.loading.set(false);
      }
    });
  }
}
