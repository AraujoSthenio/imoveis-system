import { Routes } from '@angular/router';
import { authGuard, ownerGuard } from './core/auth.guard';
import { PortalComponent } from './features/portal/portal.component';
import { LoginComponent } from './features/auth/login.component';
import { SetupComponent } from './features/auth/setup.component';
import { PropertyListComponent } from './features/properties/property-list.component';
import { PropertyDetailComponent } from './features/properties/property-detail.component';
import { AdminLayoutComponent } from './features/admin/admin-layout.component';
import { AdminPropertiesComponent } from './features/admin/admin-properties.component';
import { AdminPropertyFormComponent } from './features/admin/admin-property-form.component';
import { AdminBrandingComponent } from './features/admin/admin-branding.component';
import { AdminTeamComponent } from './features/admin/admin-team.component';

export const routes: Routes = [
  { path: '', component: PortalComponent },
  { path: 'setup', component: SetupComponent },
  { path: 'painel/login', component: LoginComponent },
  {
    path: 'painel',
    component: AdminLayoutComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'imoveis', pathMatch: 'full' },
      { path: 'imoveis', component: AdminPropertiesComponent },
      { path: 'imoveis/novo', component: AdminPropertyFormComponent },
      { path: 'imoveis/:id', component: AdminPropertyFormComponent },
      { path: 'marca', component: AdminBrandingComponent, canActivate: [ownerGuard] },
      { path: 'equipe', component: AdminTeamComponent, canActivate: [ownerGuard] }
    ]
  },
  { path: ':slug', component: PropertyListComponent },
  { path: ':slug/imoveis/:id', component: PropertyDetailComponent },
  { path: '**', redirectTo: '' }
];
