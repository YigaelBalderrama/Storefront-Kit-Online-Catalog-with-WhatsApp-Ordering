export interface AuthUser {
  sub: string;
  email: string;
  name: string;
  iat: number;
  exp: number;
  role?: 'admin' | 'customer';
}
export interface LoginResponse {
  accessToken: string;
}
