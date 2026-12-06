
import { Injectable } from '@angular/core';
import { Course } from '../models/course';

@Injectable({
  providedIn: 'root'
})
export class CourseService {
  private readonly apiUrl = 'http://localhost:5080/api/courses';

  private getHeaders(): HeadersInit {
    const token = sessionStorage.getItem('token');

    if (!token) {
      throw new Error('Oturum bulunamadı. Lütfen tekrar giriş yapın.');
    }

    return {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${token}`
    };
  }

  async getCourses(): Promise<Course[]> {
    const response = await fetch(this.apiUrl, {
      method: 'GET',
      headers: this.getHeaders()
    });

    if (!response.ok) {
      throw new Error('Dersler alınamadı.');
    }

    return response.json();
  }

  async createCourse(name: string, code: string, color: string): Promise<Course> {
    const response = await fetch(this.apiUrl, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ name, code, color })
    });

    if (!response.ok) {
      throw new Error('Ders oluşturulamadı.');
    }

    return response.json();
  }

  async deleteCourse(id: number): Promise<void> {
    const response = await fetch(`${this.apiUrl}/${id}`, {
      method: 'DELETE',
      headers: this.getHeaders()
    });

    if (!response.ok) {
      throw new Error('Ders silinemedi.');
    }
  }
}
