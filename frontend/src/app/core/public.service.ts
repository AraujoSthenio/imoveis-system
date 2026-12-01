import { Injectable, inject } from '@angular/core';
import { HttpClient, HttpParams } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Agency, Page, Property, PublicAgencySummary } from './models';

export interface PublicPropertyQuery {
  city?: string;
  transactionType?: string;
  propertyType?: string;
  minPrice?: number | null;
  maxPrice?: number | null;
  minBedrooms?: number | null;
  q?: string;
  page?: number;
  size?: number;
  sort?: string;
}

@Injectable({ providedIn: 'root' })
export class PublicService {
  private readonly http = inject(HttpClient);
  private readonly baseUrl = `${environment.apiUrl}/public`;

  listAgencies(): Observable<PublicAgencySummary[]> {
    return this.http.get<PublicAgencySummary[]>(`${this.baseUrl}/agencies`);
  }

  getAgency(slug: string): Observable<Agency> {
    return this.http.get<Agency>(`${this.baseUrl}/agencies/${encodeURIComponent(slug)}`);
  }

  searchProperties(slug: string, query: PublicPropertyQuery = {}): Observable<Page<Property>> {
    let params = new HttpParams();
    if (query.city) params = params.set('city', query.city);
    if (query.transactionType) params = params.set('transactionType', query.transactionType);
    if (query.propertyType) params = params.set('propertyType', query.propertyType);
    if (query.minPrice != null) params = params.set('minPrice', query.minPrice);
    if (query.maxPrice != null) params = params.set('maxPrice', query.maxPrice);
    if (query.minBedrooms != null) params = params.set('minBedrooms', query.minBedrooms);
    if (query.q) params = params.set('q', query.q);
    if (query.page != null) params = params.set('page', query.page);
    if (query.size != null) params = params.set('size', query.size);
    if (query.sort) params = params.set('sort', query.sort);

    return this.http.get<Page<Property>>(
      `${this.baseUrl}/agencies/${encodeURIComponent(slug)}/properties`,
      { params }
    );
  }

  getProperty(slug: string, id: string): Observable<Property> {
    return this.http.get<Property>(
      `${this.baseUrl}/agencies/${encodeURIComponent(slug)}/properties/${encodeURIComponent(id)}`
    );
  }
}
