
import { Injectable } from '@angular/core';

export interface AuthResponse {
  token: string;
  fullName: string;
  email: string;
}

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly apiUrl = 'http://localhost:5080/api/auth';

  private async sendRequest(
    url: string,
    body: object
  ): Promise<AuthResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json'
        },
        body: JSON.stringify(body),
        signal: controller.signal
      });

      const responseText = await response.text();

      if (!response.ok) {
        throw new Error(
          `Sunucu hatası (${response.status}): ${responseText || 'İstek başarısız.'}`
        );
      }

      const data: AuthResponse = JSON.parse(responseText);

      sessionStorage.setItem('token', data.token);
      sessionStorage.setItem('fullName', data.fullName);
      sessionStorage.setItem('email', data.email);

      return data;

    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Sunucu 15 saniye içinde yanıt vermedi. Backend ve veritabanını kontrol et.');
      }

      throw error;

    } finally {
      clearTimeout(timeout);
    }
  }

  async login(email: string, password: string): Promise<AuthResponse> {
    return this.sendRequest(`${this.apiUrl}/login`, {
      email,
      password
    });
  }

  async register(
    fullName: string,
    email: string,
    password: string
  ): Promise<AuthResponse> {
    return this.sendRequest(`${this.apiUrl}/register`, {
      fullName,
      email,
      password
    });
  }

  getToken(): string | null {
    return sessionStorage.getItem('token');
  }

  logout(): void {
    sessionStorage.clear();
  }
}
