export type UserRole = 'customer' | 'admin';

export interface AuthenticatedUser {
  id: string;
  name: string;
  email: string;
  role: UserRole;
}

export interface AccessTokenPayload {
  sub: string;
  name: string;
  email: string;
  role: UserRole;
  tokenType: 'access';
}

export interface RefreshTokenPayload {
  sub: string;
  tokenType: 'refresh';
}
