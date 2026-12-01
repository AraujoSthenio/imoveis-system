import { Injectable, computed, inject, signal } from '@angular/core';
import { HttpClient, HttpHeaders } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, of, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { Agency, AuthResponse, AuthUser, MeResponse } from './models';

const TOKEN_KEY = 'imoveis_auth_token';

export interface SetupAgencyPayload {
  setupKey: string;
  slug: string;
  agencyName: string;
  tagline?: string;
  agencyEmail?: string;
  phone?: string;
  whatsapp?: string;
  city?: string;
  state?: string;
  ownerName: string;
  ownerEmail: string;
  ownerPassword: string;
}

@Injectable({ providedIn: 'root' })
export class AuthService {
  private readonly http = inject(HttpClient);
  private readonly router = inject(Router);
  private readonly apiUrl = environment.apiUrl;

  private readonly tokenSignal = signal<string | null>(this.readStoredToken());
  readonly user = signal<AuthUser | null>(null);
  readonly agency = signal<Agency | null>(null);
  readonly loaded = signal(false);

  readonly token = this.tokenSignal.asReadonly();
  readonly isAuthenticated = computed(() => !!this.tokenSignal());
  readonly isOwner = computed(() => this.user()?.role === 'OWNER');

  constructor() {
    if (this.tokenSignal()) {
      this.refreshMe().subscribe();
    } else {
      this.loaded.set(true);
    }
  }

  login(email: string, password: string): Observable<AuthResponse> {
    return this.http.post<AuthResponse>(`${this.apiUrl}/auth/login`, { email, password }).pipe(
      tap((res) => this.applySession(res))
    );
  }

  setupAgency(payload: SetupAgencyPayload): Observable<AuthResponse> {
    const headers = payload.setupKey
      ? new HttpHeaders({ 'X-Setup-Key': payload.setupKey })
      : undefined;
    return this.http.post<AuthResponse>(`${this.apiUrl}/setup/agencies`, payload, { headers }).pipe(
      tap((res) => this.applySession(res))
    );
  }

  refreshMe(): Observable<MeResponse | null> {
    if (!this.tokenSignal()) {
      this.loaded.set(true);
      return of(null);
    }
    return this.http.get<MeResponse>(`${this.apiUrl}/auth/me`).pipe(
      tap((res) => {
        this.user.set(res.user);
        this.agency.set(res.agency);
        this.loaded.set(true);
      }),
      catchError(() => {
        this.clearSession();
        this.loaded.set(true);
        return of(null);
      })
    );
  }

  updateCachedAgency(agency: Agency): void {
    this.agency.set(agency);
  }

  logout(redirect = true): void {
    this.clearSession();
    if (redirect) {
      this.router.navigate(['/painel/login']);
    }
  }

  private applySession(res: AuthResponse): void {
    localStorage.setItem(TOKEN_KEY, res.token);
    this.tokenSignal.set(res.token);
    this.user.set(res.user);
    this.agency.set(res.agency);
    this.loaded.set(true);
  }

  private clearSession(): void {
    localStorage.removeItem(TOKEN_KEY);
    this.tokenSignal.set(null);
    this.user.set(null);
    this.agency.set(null);
  }

  private readStoredToken(): string | null {
    try {
      return localStorage.getItem(TOKEN_KEY);
    } catch {
      return null;
    }
  }
}
