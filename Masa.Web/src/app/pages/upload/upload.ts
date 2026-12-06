
import { Component, ChangeDetectorRef } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CourseStateService } from '../../services/course-state';
import { MaterialService, StudyMaterial } from '../../services/material';
import { Course } from '../../models/course';
import { Router } from '@angular/router';
import { Location } from '@angular/common';


@Component({
  selector: 'app-upload',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './upload.html',
  styleUrl: './upload.scss',
})
export class Upload {
  courses: Course[] = [];
  materials: StudyMaterial[] = [];

  selectedCourseId: number | null = null;
  selectedFile: File | null = null;

  errorMessage = '';
  successMessage = '';
  isLoading = false;

  readonly maxFileSize = 20 * 1024 * 1024;

  constructor(
    private courseState: CourseStateService,
    private materialService: MaterialService,
    private cdr: ChangeDetectorRef,
    private router: Router,
      private location: Location,
  ) {
    this.courses = this.courseState.getAllCourses();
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

    try {
      this.materials = await this.materialService.getMaterialsByCourse(
        this.selectedCourseId
      );
    } catch {
      this.errorMessage = 'Dosyalar yüklenirken bir hata oluştu.';
    }

    this.cdr.detectChanges();
  }
  openPack(material: any) {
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
    await this.materialService.addMaterial(
      this.selectedCourseId,
      this.selectedFile
    );

    this.successMessage = 'PDF başarıyla kaydedildi.';
    this.selectedFile = null;

    await this.loadMaterials();
  } catch (error) {
    console.error('PDF kaydetme hatası:', error);
    this.errorMessage = 'PDF kaydedilemedi. Tekrar deneyin.';
  } finally {
    this.isLoading = false;
    this.cdr.detectChanges();
  }
}

  async deleteMaterial(material: StudyMaterial) {
    try {
      await this.materialService.deleteMaterial(material.id);
      await this.loadMaterials();
      this.successMessage = 'PDF başarıyla silindi.';
    } catch {
      this.errorMessage = 'PDF silinemedi.';
    }

    this.cdr.detectChanges();
  }
}
