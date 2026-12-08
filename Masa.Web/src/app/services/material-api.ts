
import { Injectable } from '@angular/core';
import { AuthService } from './auth';

@Injectable({
  providedIn: 'root'
})
export class MaterialApiService {
  private readonly apiUrl = 'http://localhost:5080/api';

  constructor(private authService: AuthService) {}

  private getHeaders(): Headers {
    const headers = new Headers();
    const token = this.authService.getToken();

    if (token) {
      headers.set('Authorization', `Bearer ${token}`);
    }

    return headers;
  }

  // Bir derse ait PDF'leri getirir.
  async getMaterials(courseId: number): Promise<any[]> {
    const response = await fetch(
      `${this.apiUrl}/materials?courseId=${courseId}`,
      {
        method: 'GET',
        headers: this.getHeaders()
      }
    );

    if (!response.ok) {
      throw new Error('Materyaller alınamadı.');
    }

    return await response.json();
  }

  // PDF dosyasını backend'e yükler.
  async uploadMaterial(courseId: number, file: File): Promise<any> {
    const formData = new FormData();

    formData.append('courseId', courseId.toString());
    formData.append('file', file);

    const response = await fetch(`${this.apiUrl}/materials`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: formData
    });

    if (!response.ok) {
      throw new Error('PDF backend sunucusuna yüklenemedi.');
    }

    return await response.json();
  }

  // PDF'den StudyPack oluşturur.
  async generateStudyPack(materialId: number): Promise<any> {
    const response = await fetch(
      `${this.apiUrl}/materials/${materialId}/generate`,
      {
        method: 'POST',
        headers: this.getHeaders()
      }
    );

    if (!response.ok) {
      throw new Error('StudyPack oluşturulamadı.');
    }

    return await response.json();
  }

  // Oluşturulan StudyPack'i getirir.
  async getStudyPack(studyPackId: number): Promise<any> {
    const response = await fetch(
      `${this.apiUrl}/packs/${studyPackId}`,
      {
        method: 'GET',
        headers: this.getHeaders()
      }
    );

    if (!response.ok) {
      throw new Error('StudyPack alınamadı.');
    }

    return await response.json();
  }
}
