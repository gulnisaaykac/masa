
import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { Location } from '@angular/common';

import { CourseService } from '../../services/course';
import { MaterialApiService } from '../../services/material-api';
import { Course } from '../../models/course';

interface StudyMaterial {
  id: number;
  fileName: string;
  status: string;
  pageCount: number;
  truncated: boolean;
}

@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './upload.html',
  styleUrl: './upload.scss',
})
export class Upload implements OnInit {
  courses: Course[] = [];
  materials: StudyMaterial[] = [];

  selectedCourseId: number | null = null;
  selectedFile: File | null = null;

  errorMessage = '';
  successMessage = '';

  isLoading = false;

  readonly maxFileSize = 20 * 1024 * 1024;

  constructor(
    private courseService: CourseService,
    private materialApi: MaterialApiService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private location: Location
  ) {}

  async ngOnInit() {
    await this.loadCourses();
  }

  async loadCourses() {
    this.isLoading = true;
    this.errorMessage = '';

    try {
      this.courses = await this.courseService.getCourses();
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Dersler yüklenemedi.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    this.selectedFile = null;
    this.errorMessage = '';
    this.successMessage = '';

    if (!file) return;

    const isPdf = file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf || (file.type && file.type !== 'application/pdf')) {
      this.errorMessage = 'Yalnızca PDF dosyası yükleyebilirsiniz.';
      input.value = '';
      return;
    }

    if (file.size > this.maxFileSize) {
      this.errorMessage = 'Dosya boyutu 20 MB sınırını aşamaz.';
      input.value = '';
      return;
    }

    this.selectedFile = file;
  }

  goBack() {
    this.location.back();
  }

  async loadMaterials() {
    this.materials = [];
    this.selectedFile = null;
    this.errorMessage = '';
    this.successMessage = '';

    if (this.selectedCourseId === null) return;

    this.isLoading = true;

    try {
      this.materials = await this.materialApi.getMaterials(
        this.selectedCourseId
      );
    } catch (error) {
      console.error('Materyaller yüklenemedi:', error);

      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Dosyalar yüklenirken bir hata oluştu.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  openPack(material: StudyMaterial) {
    this.router.navigate(['/pack', material.id]);
  }

  async uploadFile() {
    if (this.selectedCourseId === null) {
      this.errorMessage = 'Lütfen önce bir ders seçin.';
      return;
    }

    if (!this.selectedFile) {
      this.errorMessage = 'Lütfen bir PDF dosyası seçin.';
      return;
    }

    this.isLoading = true;
    this.errorMessage = '';
    this.successMessage = '';

    try {
      const material = await this.materialApi.uploadMaterial(
        this.selectedCourseId,
        this.selectedFile
      );

      // Backend'in döndürdüğü gerçek material ID kullanılır.
      await this.router.navigate(['/pack', material.id]);

    } catch (error) {
      console.error('PDF yükleme hatası:', error);

      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'PDF yüklenemedi. Tekrar deneyin.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
