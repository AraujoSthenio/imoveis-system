import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  Agency,
  AgencySummary,
  Page,
  Property,
  PropertyImage,
  PropertyPayload,
  TeamMember,
  ThemeFont,
  ThemeRadius,
  UserRole
} from './models';

export interface UpdateAgencyPayload {
  name: string;
  tagline?: string | null;
  email?: string | null;
  phone?: string | null;
  whatsapp?: string | null;
  street?: string | null;
  number?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  themePrimary?: string;
  themeAccent?: string;
  themeSurface?: string;
  themeInk?: string;
  themeFont?: ThemeFont;
  themeRadius?: ThemeRadius;
}

@Injectable({ providedIn: 'root' })
export class AgencyAdminService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/agency`;

  getSummary(): Observable<AgencySummary> {
    return this.http.get<AgencySummary>(`${this.baseUrl}/summary`);
  }

  getProfile(): Observable<Agency> {
    return this.http.get<Agency>(`${this.baseUrl}/profile`);
  }

  updateProfile(payload: UpdateAgencyPayload): Observable<Agency> {
    return this.http.put<Agency>(`${this.baseUrl}/profile`, payload);
  }

  uploadLogo(file: File): Observable<Agency> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<Agency>(`${this.baseUrl}/logo`, formData);
  }

  deleteLogo(): Observable<Agency> {
    return this.http.delete<Agency>(`${this.baseUrl}/logo`);
  }

  listTeam(): Observable<TeamMember[]> {
    return this.http.get<TeamMember[]>(`${this.baseUrl}/users`);
  }

  createTeamMember(payload: { name: string; email: string; password: string; role: UserRole }): Observable<TeamMember> {
    return this.http.post<TeamMember>(`${this.baseUrl}/users`, payload);
  }

  deleteTeamMember(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/users/${id}`);
  }

  listProperties(query: {
    active?: boolean | null;
    city?: string;
    transactionType?: string;
    propertyType?: string;
    q?: string;
    page?: number;
    size?: number;
  } = {}): Observable<Page<Property>> {
    let params = new HttpParams();
    if (query.active !== undefined && query.active !== null) params = params.set('active', query.active);
    if (query.city) params = params.set('city', query.city);
    if (query.transactionType) params = params.set('transactionType', query.transactionType);
    if (query.propertyType) params = params.set('propertyType', query.propertyType);
    if (query.q) params = params.set('q', query.q);
    if (query.page != null) params = params.set('page', query.page);
    if (query.size != null) params = params.set('size', query.size);
    return this.http.get<Page<Property>>(`${this.baseUrl}/properties`, { params });
  }

  getProperty(id: string): Observable<Property> {
    return this.http.get<Property>(`${this.baseUrl}/properties/${id}`);
  }

  createProperty(payload: PropertyPayload): Observable<Property> {
    return this.http.post<Property>(`${this.baseUrl}/properties`, payload);
  }

  updateProperty(id: string, payload: PropertyPayload): Observable<Property> {
    return this.http.put<Property>(`${this.baseUrl}/properties/${id}`, payload);
  }

  deactivateProperty(id: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/properties/${id}`);
  }

  uploadPropertyImage(propertyId: string, file: File): Observable<PropertyImage> {
    const formData = new FormData();
    formData.append('file', file);
    return this.http.post<PropertyImage>(`${this.baseUrl}/properties/${propertyId}/images`, formData);
  }

  reorderPropertyImages(propertyId: string, imageIds: string[]): Observable<PropertyImage[]> {
    return this.http.patch<PropertyImage[]>(
      `${this.baseUrl}/properties/${propertyId}/images/reorder`,
      { imageIds }
    );
  }

  deletePropertyImage(propertyId: string, imageId: string): Observable<void> {
    return this.http.delete<void>(`${this.baseUrl}/properties/${propertyId}/images/${imageId}`);
  }
}
