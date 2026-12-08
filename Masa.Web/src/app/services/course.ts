import { Injectable } from '@angular/core';
import { Course } from '../models/course';

@Injectable({
  providedIn: 'root',
})
export class CourseService {
  private readonly apiUrl = 'http://localhost:5080/api/courses';

  private getHeaders(): HeadersInit {
    const token = sessionStorage.getItem('token');

    if (!token || token === 'masa-demo-token') {
      throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
    }

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`,
    };
  }

  private async request<T>(
    input: RequestInfo,
    init?: RequestInit,
  ): Promise<T> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 15000);

    try {
      const response = await fetch(input, {
        ...init,
        signal: controller.signal,
      });

      const text = await response.text();

      if (!response.ok) {
        throw new Error(
          text || `İstek başarısız (${response.status}).`,
        );
      }

      return text ? (JSON.parse(text) as T) : (undefined as T);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error(
          'Sunucu 15 saniye içinde yanıt vermedi. API çalışıyor mu bak.',
        );
      }

      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  getCourses(): Promise<Course[]> {
    return this.request<Course[]>(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders(),
    });
  }

  createCourse(name: string, code: string, color: string): Promise<Course> {
    return this.request<Course>(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ name, code, color }),
    });
  }

  async deleteCourse(id: number): Promise<void> {
    await this.request<void>(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
  }
}
