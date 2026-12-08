import { Injectable } from '@angular/core';
import { AuthService } from './auth';

export interface MaterialApiItem {
  id: number;
  fileName: string;
  status: string;
  pageCount: number;
  truncated: boolean;
}

export interface GenerateApiResponse {
  materialId: number;
  studyPackId: number;
  status: string;
  promptVersion: string;
  truncated: boolean;
}

export interface StudyPackApiResponse {
  id: number;
  materialId: number;
  promptVersion: string;
  summary: string;
  createdAt: string;
  terms: Array<{ id: number; word: string; definition: string }>;
  cards: Array<{ id: number; front: string; back: string }>;
  questions: Array<{
    id: number;
    text: string;
    choices: string[];
    correctChoice: string;
    explanation: string;
  }>;
}

@Injectable({
  providedIn: 'root',
})
export class MaterialApiService {
  private readonly apiUrl = 'http://localhost:5080/api';

  constructor(private authService: AuthService) {}

  private getHeaders(json = false): Headers {
    const headers = new Headers();
    const token = this.authService.getToken();

    if (!token || token === 'masa-demo-token') {
      throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
    }

    headers.set('Authorization', `Bearer ${token}`);

    if (json) {
      headers.set('Content-Type', 'application/json');
    }

    return headers;
  }

  private readError(text: string): string {
    try {
      const parsed = JSON.parse(text) as { message?: string; error?: string };
      return parsed.message || parsed.error || text;
    } catch {
      return text;
    }
  }

  private async parseJson<T>(response: Response): Promise<T> {
    const text = await response.text();
    if (!response.ok) {
      throw new Error(this.readError(text) || `İstek başarısız (${response.status}).`);
    }
    return JSON.parse(text) as T;
  }

  async uploadMaterial(courseId: number, file: File): Promise<MaterialApiItem> {
    const formData = new FormData();
    formData.append('courseId', courseId.toString());
    formData.append('file', file);

    const response = await fetch(`${this.apiUrl}/materials`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: formData,
    });

    return this.parseJson<MaterialApiItem>(response);
  }

  async listByCourse(courseId: number): Promise<MaterialApiItem[]> {
    const response = await fetch(
      `${this.apiUrl}/materials?courseId=${courseId}`,
      { headers: this.getHeaders() },
    );

    return this.parseJson<MaterialApiItem[]>(response);
  }

  async generateStudyPack(materialId: number): Promise<GenerateApiResponse> {
    const controller = new AbortController();
    const timeout = setTimeout(() => controller.abort(), 200000);

    try {
      const response = await fetch(
        `${this.apiUrl}/materials/${materialId}/generate`,
        {
          method: 'POST',
          headers: this.getHeaders(),
          signal: controller.signal,
        },
      );

      return await this.parseJson<GenerateApiResponse>(response);
    } catch (error) {
      if (error instanceof Error && error.name === 'AbortError') {
        throw new Error('Paket zaman aşımına uğradı. Tekrar dene.');
      }
      throw error;
    } finally {
      clearTimeout(timeout);
    }
  }

  async getStudyPack(studyPackId: number): Promise<StudyPackApiResponse> {
    const response = await fetch(`${this.apiUrl}/packs/${studyPackId}`, {
      headers: this.getHeaders(),
    });

    return this.parseJson<StudyPackApiResponse>(response);
  }

  async getStudyPackByMaterial(materialId: number): Promise<StudyPackApiResponse> {
    const response = await fetch(
      `${this.apiUrl}/packs/by-material/${materialId}`,
      { headers: this.getHeaders() },
    );

    return this.parseJson<StudyPackApiResponse>(response);
  }
}
