import { ChangeDetectionStrategy, Component, OnInit, inject, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { concatMap, from, last } from 'rxjs';
import { AgencyAdminService } from '../../core/agency-admin.service';
import { Property, PropertyImage, PropertyPayload, PropertyType, TransactionType } from '../../core/models';
import { extractErrorMessage, resolveMediaUrl } from '../../core/api.utils';

@Component({
  selector: 'app-admin-property-form',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterLink],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div class="top-row">
      <h1>{{ propertyId() ? 'Editar Imóvel' : 'Novo Imóvel' }}</h1>
      <a routerLink="/painel/imoveis" class="btn btn-outline btn-sm">← Voltar</a>
    </div>

    @if (error()) {
      <div class="alert alert-error">{{ error() }}</div>
    }
    @if (success()) {
      <div class="alert alert-success">{{ success() }}</div>
    }

    @if (loading()) {
      <div class="panel-card status-box">Carregando...</div>
    } @else {
      <div class="editor-grid" [class.with-gallery]="!!propertyId()">
        <form (ngSubmit)="save()" class="panel-card form-grid">
          <div class="field field-full">
            <label for="title">Título *</label>
            <input id="title" name="title" required maxlength="200" [(ngModel)]="form.title" />
          </div>

          <div class="field field-full">
            <label>Tipos de negócio * (selecione 1 ou ambos)</label>
            <div class="tx-toggles">
              <label class="tx-pill" [class.selected]="forSale">
                <input type="checkbox" name="forSale" [(ngModel)]="forSale" />
                <span>Venda</span>
              </label>
              <label class="tx-pill" [class.selected]="forRent">
                <input type="checkbox" name="forRent" [(ngModel)]="forRent" />
                <span>Aluguel</span>
              </label>
            </div>
          </div>

          @if (forSale) {
            <div class="field">
              <label for="salePrice">Valor da Venda (R$) *</label>
              <input id="salePrice" name="salePrice" type="number" step="0.01" min="0.01" required [(ngModel)]="form.salePrice" />
            </div>
          }

          @if (forRent) {
            <div class="field">
              <label for="rentPrice">Valor do Aluguel (R$/mês) *</label>
              <input id="rentPrice" name="rentPrice" type="number" step="0.01" min="0.01" required [(ngModel)]="form.rentPrice" />
            </div>
          }

          <div class="field">
            <label for="propertyType">Tipo *</label>
            <select id="propertyType" name="propertyType" [(ngModel)]="form.propertyType">
              <option value="APARTMENT">Apartamento</option>
              <option value="HOUSE">Casa</option>
              <option value="COMMERCIAL">Comercial</option>
              <option value="LAND">Terreno</option>
              <option value="OTHER">Outro</option>
            </select>
          </div>

          <div class="field">
            <label for="active">Status</label>
            <select id="active" name="active" [(ngModel)]="form.active">
              <option [ngValue]="true">Ativo (visível na vitrine)</option>
              <option [ngValue]="false">Inativo (oculto)</option>
            </select>
          </div>

          <div class="field">
            <label for="areaM2">Área (m²)</label>
            <input id="areaM2" name="areaM2" type="number" step="0.01" min="0" [(ngModel)]="form.areaM2" />
          </div>

          <div class="field">
            <label for="bedrooms">Quartos</label>
            <input id="bedrooms" name="bedrooms" type="number" min="0" [(ngModel)]="form.bedrooms" />
          </div>

          <div class="field">
            <label for="bathrooms">Banheiros</label>
            <input id="bathrooms" name="bathrooms" type="number" min="0" [(ngModel)]="form.bathrooms" />
          </div>

          <div class="field">
            <label for="parkingSpaces">Vagas</label>
            <input id="parkingSpaces" name="parkingSpaces" type="number" min="0" [(ngModel)]="form.parkingSpaces" />
          </div>

          <div class="field">
            <label for="street">Rua</label>
            <input id="street" name="street" [(ngModel)]="form.street" />
          </div>

          <div class="field">
            <label for="number">Número</label>
            <input id="number" name="number" [(ngModel)]="form.number" />
          </div>

          <div class="field">
            <label for="neighborhood">Bairro</label>
            <input id="neighborhood" name="neighborhood" [(ngModel)]="form.neighborhood" />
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
            <label for="zipCode">CEP</label>
            <input id="zipCode" name="zipCode" [(ngModel)]="form.zipCode" />
          </div>

          <div class="field">
            <label for="latitude">Latitude</label>
            <input id="latitude" name="latitude" type="number" step="0.000001" [(ngModel)]="form.latitude" />
          </div>

          <div class="field">
            <label for="longitude">Longitude</label>
            <input id="longitude" name="longitude" type="number" step="0.000001" [(ngModel)]="form.longitude" />
          </div>

          <div class="field field-full">
            <label for="description">Descrição</label>
            <textarea id="description" name="description" rows="4" [(ngModel)]="form.description"></textarea>
          </div>

          <div class="field-full form-actions">
            <button type="submit" class="btn btn-primary" [disabled]="saving()">
              {{ saving() ? 'Salvando...' : (propertyId() ? 'Salvar Alterações' : 'Criar Imóvel e Adicionar Fotos') }}
            </button>
          </div>
        </form>

        @if (propertyId(); as id) {
          <section class="panel-card gallery-admin">
            <div class="gallery-head">
              <div>
                <h2>Fotos ({{ images().length }}/20)</h2>
                <p class="hint">A primeira foto é exibida como capa na vitrine.</p>
              </div>
              <label class="btn btn-accent btn-sm upload-btn">
                {{ uploading() ? 'Enviando...' : '+ Enviar Fotos' }}
                <input type="file" accept="image/*" multiple hidden [disabled]="uploading()" (change)="onFilesSelected($event, id)" />
              </label>
            </div>

            @if (images().length === 0) {
              <p class="status-box">Nenhuma foto enviada ainda.</p>
            } @else {
              <div class="photo-grid">
                @for (img of images(); track img.id; let idx = $index) {
                  <div class="photo-card">
                    <div class="photo-box">
                      <img [src]="mediaUrl(img.url)" alt="Foto do imóvel" />
                      @if (idx === 0) {
                        <span class="badge badge-primary cover-badge">Capa</span>
                      }
                    </div>
                    <div class="photo-controls">
                      <button type="button" class="btn btn-outline btn-sm" [disabled]="idx === 0" (click)="move(id, idx, -1)">←</button>
                      <button type="button" class="btn btn-outline btn-sm" [disabled]="idx === images().length - 1" (click)="move(id, idx, 1)">→</button>
                      <button type="button" class="btn btn-danger btn-sm" (click)="removeImage(id, img.id)">Excluir</button>
                    </div>
                  </div>
                }
              </div>
            }
          </section>
        }
      </div>
    }
  `,
  styles: [`
    .top-row { display: flex; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
    h1, h2 { margin: 0; font-size: 1.35rem; }
    .editor-grid { display: grid; grid-template-columns: 1fr; gap: 1.25rem; align-items: start; }
    .editor-grid.with-gallery { grid-template-columns: minmax(0, 1.3fr) minmax(300px, 0.9fr); }
    .tx-toggles { display: flex; gap: 0.75rem; flex-wrap: wrap; }
    .tx-pill { display: inline-flex; align-items: center; gap: 0.5rem; padding: 0.55rem 0.95rem; border-radius: 10px; border: 1px solid var(--brand-border); background: #fff; cursor: pointer; font-size: 0.92rem; font-weight: 600; color: var(--brand-ink); transition: border-color 0.15s, background-color 0.15s; }
    .tx-pill.selected { border-color: var(--brand-primary); background: var(--brand-primary-soft); color: var(--brand-primary); }
    .tx-pill input { width: auto; accent-color: var(--brand-primary); }
    .form-actions { display: flex; justify-content: flex-end; }
    .gallery-admin { position: sticky; top: 84px; }
    .gallery-head { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 0.75rem; margin-bottom: 1rem; }
    .hint { margin: 0.15rem 0 0; font-size: 0.84rem; color: var(--brand-muted); }
    .upload-btn { cursor: pointer; }
    .photo-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(150px, 1fr)); gap: 0.8rem; }
    .photo-card { border: 1px solid var(--brand-border); border-radius: 10px; overflow: hidden; background: #fff; }
    .photo-box { position: relative; aspect-ratio: 4 / 3; }
    .photo-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
    .cover-badge { position: absolute; top: 0.4rem; left: 0.4rem; }
    .photo-controls { display: flex; justify-content: space-between; padding: 0.45rem; gap: 0.3rem; }
    @media (max-width: 1180px) { .editor-grid.with-gallery { grid-template-columns: 1fr; } .gallery-admin { position: static; } }
  `]
})
export class AdminPropertyFormComponent implements OnInit {
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly admin = inject(AgencyAdminService);

  propertyId = signal<string | null>(null);
  images = signal<PropertyImage[]>([]);
  loading = signal(false);
  saving = signal(false);
  uploading = signal(false);
  error = signal<string | null>(null);
  success = signal<string | null>(null);

  forSale = true;
  forRent = false;

  form: PropertyPayload = {
    title: '',
    description: '',
    transactionTypes: ['SALE'],
    salePrice: null,
    rentPrice: null,
    propertyType: 'APARTMENT' as PropertyType,
    areaM2: null,
    bedrooms: null,
    bathrooms: null,
    parkingSpaces: null,
    street: '',
    number: '',
    neighborhood: '',
    city: '',
    state: '',
    zipCode: '',
    latitude: null,
    longitude: null,
    active: true
  };

  ngOnInit(): void {
    const id = this.route.snapshot.paramMap.get('id');
    if (id) {
      this.propertyId.set(id);
      this.loadProperty(id);
    }
  }

  save(): void {
    const transactionTypes: TransactionType[] = [];
    if (this.forSale) transactionTypes.push('SALE');
    if (this.forRent) transactionTypes.push('RENT');
    if (transactionTypes.length === 0) {
      this.error.set('Selecione pelo menos um tipo de negócio (Venda ou Aluguel).');
      return;
    }
    const salePrice = this.forSale && this.form.salePrice != null ? Number(this.form.salePrice) : null;
    const rentPrice = this.forRent && this.form.rentPrice != null ? Number(this.form.rentPrice) : null;
    if (this.forSale && (!salePrice || salePrice <= 0)) {
      this.error.set('Informe um valor da venda válido.');
      return;
    }
    if (this.forRent && (!rentPrice || rentPrice <= 0)) {
      this.error.set('Informe um valor do aluguel válido.');
      return;
    }

    this.saving.set(true);
    this.error.set(null);
    this.success.set(null);

    const payload: PropertyPayload = {
      ...this.form,
      title: this.form.title.trim(),
      transactionTypes,
      salePrice,
      rentPrice
    };

    const existingId = this.propertyId();
    if (existingId) {
      this.admin.updateProperty(existingId, payload).subscribe({
        next: (updated) => {
          this.applyLoaded(updated);
          this.saving.set(false);
          this.success.set('Imóvel atualizado com sucesso.');
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(extractErrorMessage(err, 'Erro ao atualizar imóvel.'));
        }
      });
    } else {
      this.admin.createProperty(payload).subscribe({
        next: (created) => {
          this.saving.set(false);
          this.router.navigate(['/painel/imoveis', created.id]);
        },
        error: (err) => {
          this.saving.set(false);
          this.error.set(extractErrorMessage(err, 'Erro ao criar imóvel.'));
        }
      });
    }
  }

  onFilesSelected(event: Event, propertyId: string): void {
    const input = event.target as HTMLInputElement;
    const files = input.files ? Array.from(input.files) : [];
    input.value = '';
    if (files.length === 0) return;

    this.uploading.set(true);
    this.error.set(null);

    from(files).pipe(
      concatMap((file) => this.admin.uploadPropertyImage(propertyId, file)),
      last()
    ).subscribe({
      next: () => {
        this.uploading.set(false);
        this.loadProperty(propertyId);
        this.success.set('Fotos enviadas.');
      },
      error: (err) => {
        this.uploading.set(false);
        this.error.set(extractErrorMessage(err, 'Erro ao enviar foto.'));
        this.loadProperty(propertyId);
      }
    });
  }

  move(propertyId: string, index: number, delta: number): void {
    const list = [...this.images()];
    const target = index + delta;
    if (target < 0 || target >= list.length) return;
    const [moved] = list.splice(index, 1);
    list.splice(target, 0, moved);
    this.images.set(list);

    this.admin.reorderPropertyImages(propertyId, list.map((i) => i.id)).subscribe({
      next: (ordered) => this.images.set(ordered),
      error: (err) => this.error.set(extractErrorMessage(err, 'Não foi possível reordenar.'))
    });
  }

  removeImage(propertyId: string, imageId: string): void {
    this.admin.deletePropertyImage(propertyId, imageId).subscribe({
      next: () => this.images.update((imgs) => imgs.filter((i) => i.id !== imageId)),
      error: (err) => this.error.set(extractErrorMessage(err, 'Não foi possível remover a foto.'))
    });
  }

  private loadProperty(id: string): void {
    this.loading.set(true);
    this.admin.getProperty(id).subscribe({
      next: (p) => {
        this.applyLoaded(p);
        this.loading.set(false);
      },
      error: (err) => {
        this.error.set(extractErrorMessage(err, 'Imóvel não encontrado.'));
        this.loading.set(false);
      }
    });
  }

  private applyLoaded(p: Property): void {
    const types = p.transactionTypes ?? [];
    this.forSale = types.includes('SALE');
    this.forRent = types.includes('RENT');
    this.form = {
      title: p.title,
      description: p.description ?? '',
      transactionTypes: types,
      salePrice: p.salePrice ?? null,
      rentPrice: p.rentPrice ?? null,
      propertyType: p.propertyType,
      areaM2: p.areaM2 ?? null,
      bedrooms: p.bedrooms ?? null,
      bathrooms: p.bathrooms ?? null,
      parkingSpaces: p.parkingSpaces ?? null,
      street: p.street ?? '',
      number: p.number ?? '',
      neighborhood: p.neighborhood ?? '',
      city: p.city ?? '',
      state: p.state ?? '',
      zipCode: p.zipCode ?? '',
      latitude: p.latitude ?? null,
      longitude: p.longitude ?? null,
      active: p.active
    };
    this.images.set(p.images ?? []);
  }

  mediaUrl = resolveMediaUrl;
}
