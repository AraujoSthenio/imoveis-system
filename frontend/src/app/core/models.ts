export type TransactionType = 'SALE' | 'RENT';
export type PropertyType = 'APARTMENT' | 'HOUSE' | 'COMMERCIAL' | 'LAND' | 'OTHER';
export type UserRole = 'OWNER' | 'AGENT';
export type ThemeFont = 'SANS' | 'SERIF' | 'ROUNDED';
export type ThemeRadius = 'SHARP' | 'SOFT' | 'PILL';

export interface ThemeConfig {
  primary: string;
  accent: string;
  surface: string;
  ink: string;
  font: ThemeFont;
  radius: ThemeRadius;
}

export interface Agency {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  email?: string;
  phone?: string;
  whatsapp?: string;
  street?: string;
  number?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  theme: ThemeConfig;
  logoUrl?: string | null;
  active: boolean;
}

export interface PublicAgencySummary {
  id: string;
  slug: string;
  name: string;
  tagline?: string;
  city?: string;
  state?: string;
  logoUrl?: string | null;
  theme: ThemeConfig;
}

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AuthResponse {
  token: string;
  user: AuthUser;
  agency: Agency;
}

export interface MeResponse {
  user: AuthUser;
  agency: Agency;
}

export interface PropertyImage {
  id: string;
  url: string;
  width: number;
  height: number;
  sortOrder: number;
}

export interface Property {
  id: string;
  title: string;
  description?: string;
  transactionTypes: TransactionType[];
  salePrice?: number | null;
  rentPrice?: number | null;
  propertyType: PropertyType;
  areaM2?: number;
  bedrooms?: number;
  bathrooms?: number;
  parkingSpaces?: number;
  street?: string;
  number?: string;
  neighborhood?: string;
  city?: string;
  state?: string;
  zipCode?: string;
  latitude?: number;
  longitude?: number;
  active: boolean;
  ownerId?: string;
  ownerName?: string;
  coverImageUrl?: string | null;
  images: PropertyImage[];
  createdAt: string;
  updatedAt: string;
  updatedBy?: string;
  version: number;
}

export interface PropertyPayload {
  title: string;
  description?: string | null;
  transactionTypes: TransactionType[];
  salePrice?: number | null;
  rentPrice?: number | null;
  propertyType: PropertyType;
  areaM2?: number | null;
  bedrooms?: number | null;
  bathrooms?: number | null;
  parkingSpaces?: number | null;
  street?: string | null;
  number?: string | null;
  neighborhood?: string | null;
  city?: string | null;
  state?: string | null;
  zipCode?: string | null;
  latitude?: number | null;
  longitude?: number | null;
  active?: boolean;
}

export interface AgencySummary {
  totalProperties: number;
  activeProperties: number;
  forSale: number;
  forRent: number;
  teamCount: number;
}

export interface TeamMember {
  id: string;
  name: string;
  email: string;
  role: UserRole;
  createdAt: string;
}

export interface Page<T> {
  content: T[];
  totalElements: number;
  totalPages: number;
  size: number;
  number: number;
}
