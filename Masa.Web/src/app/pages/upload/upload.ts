import { Component, ChangeDetectorRef, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { CourseStateService } from '../../services/course-state';
import { CourseService } from '../../services/course';
import { MaterialApiService, MaterialApiItem } from '../../services/material-api';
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
export class Upload implements OnInit {
  courses: Course[] = [];
  materials: MaterialApiItem[] = [];

  courseQuery = '';
  showCourseList = false;
  selectedCourseId: number | null = null;
  selectedFile: File | null = null;

  errorMessage = '';
  successMessage = '';
  isLoading = false;

  readonly maxFileSize = 20 * 1024 * 1024;

  constructor(
    private courseState: CourseStateService,
    private courseService: CourseService,
    private materialApi: MaterialApiService,
    private cdr: ChangeDetectorRef,
    private router: Router,
    private location: Location,
  ) {}

  get filteredCourses(): Course[] {
    const q = this.courseQuery.trim().toLowerCase();
    if (!q) return this.courses;
    return this.courses.filter(c => c.name.toLowerCase().includes(q));
  }

  async ngOnInit() {
    try {
      const courses = await this.courseService.getCourses();
      this.courseState.setCourses(courses);
    } catch {
      // Yerel cache kalsın.
    }

    this.courses = this.courseState.getAllCourses();
    this.cdr.detectChanges();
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

  onCourseQueryChange() {
    this.showCourseList = true;
    this.matchCourseFromQuery();
    void this.loadMaterials({ keepFile: true });
  }

  pickCourse(course: Course) {
    this.courseQuery = course.name;
    this.selectedCourseId = course.id;
    this.showCourseList = false;
    this.errorMessage = '';
    this.cdr.detectChanges();
    void this.loadMaterials({ keepFile: true });
  }

  onCourseBlur() {
    this.showCourseList = false;
    this.matchCourseFromQuery();
    this.cdr.detectChanges();
    void this.loadMaterials({ keepFile: true });
  }

  async loadMaterials(options?: { keepFile?: boolean }) {
    this.materials = [];

    if (!options?.keepFile) {
      this.selectedFile = null;
    }

    if (this.selectedCourseId === null) {
      this.cdr.detectChanges();
      return;
    }

    try {
      this.materials = await this.materialApi.listByCourse(this.selectedCourseId);
    } catch {
      this.errorMessage = 'Dosyalar yüklenirken bir hata oluştu. Giriş yaptığından emin ol.';
    }

    this.cdr.detectChanges();
  }

  openPack(material: MaterialApiItem) {
    this.router.navigate(['/pack', material.id]);
  }

  async uploadFile() {
    try {
      await this.ensureCourseSelected();
    } catch {
      this.errorMessage = 'Ders kaydedilemedi. Ders adını yazıp tekrar dene.';
      return;
    }

    if (this.selectedCourseId === null) {
      this.errorMessage = 'Lütfen bir ders adı yaz veya listeden seç.';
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
      await this.materialApi.uploadMaterial(
        this.selectedCourseId,
        this.selectedFile,
      );

      this.successMessage = 'PDF başarıyla kaydedildi.';
      this.selectedFile = null;

      await this.loadMaterials({ keepFile: true });
    } catch (error) {
      console.error('PDF kaydetme hatası:', error);
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'PDF kaydedilemedi. Tekrar deneyin.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async deleteMaterial(_material: MaterialApiItem) {
    this.errorMessage = 'PDF silme API tarafında henüz yok; listeden kaldırılamadı.';
    this.cdr.detectChanges();
  }

  private matchCourseFromQuery() {
    const q = this.courseQuery.trim().toLowerCase();
    const found = this.courses.find(c => c.name.toLowerCase() === q);
    this.selectedCourseId = found ? found.id : null;
  }

  private async ensureCourseSelected() {
    this.matchCourseFromQuery();
    if (this.selectedCourseId !== null) return;

    const name = this.courseQuery.trim();
    if (!name) return;

    const code =
      name
        .split(/\s+/)
        .map(w => w[0])
        .join('')
        .toUpperCase()
        .slice(0, 8) || 'DERS';

    const created = await this.courseService.createCourse(name, code, '#D99A45');
    this.courseState.addCourse(created);
    this.courses = this.courseState.getAllCourses();
    this.matchCourseFromQuery();
  }
}
