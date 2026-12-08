
import { ChangeDetectorRef, Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';

import { Course } from '../../models/course';
import { CourseService } from '../../services/course';
import { MaterialApiService } from '../../services/material-api';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './course-detail.html',
  styleUrl: './course-detail.scss',
})
export class CourseDetail implements OnInit {
  course: Course | undefined;

  materials = signal<any[]>([]);
  selectedFile: File | null = null;

  errorMessage = '';
  isLoading = false;

  readonly maxFileSize = 20 * 1024 * 1024;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private courseService: CourseService,
    private materialApi: MaterialApiService,
    private cdr: ChangeDetectorRef
  ) {}

  async ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    if (!id || !Number.isFinite(id)) {
      this.errorMessage = 'Geçersiz ders numarası.';
      return;
    }

    try {
      const courses = await this.courseService.getCourses();

      this.course = courses.find(
        course => Number(course.id) === id
      );

      if (!this.course) {
        this.errorMessage = 'Ders bulunamadı.';
        return;
      }

      await this.loadMaterials();

    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Ders yüklenemedi.';
    } finally {
      this.cdr.detectChanges();
    }
  }

  async loadMaterials() {
    if (!this.course) return;

    try {
      const result = await this.materialApi.getMaterials(this.course.id);
      this.materials.set(result);
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Materyaller yüklenemedi.';
    } finally {
      this.cdr.detectChanges();
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0] ?? null;

    this.errorMessage = '';
    this.selectedFile = null;

    if (!file) return;

    const isPdf =
      file.type === 'application/pdf' ||
      file.name.toLowerCase().endsWith('.pdf');

    if (!isPdf) {
      this.errorMessage = 'Lütfen yalnızca PDF dosyası seçin.';
      input.value = '';
      return;
    }

    if (file.size > this.maxFileSize) {
      this.errorMessage = 'PDF dosyası 20 MB boyutunu aşamaz.';
      input.value = '';
      return;
    }

    this.selectedFile = file;
  }

  async addMaterial() {
    if (!this.course || !this.selectedFile || this.isLoading) return;

    this.isLoading = true;
    this.errorMessage = '';

    try {
      const material = await this.materialApi.uploadMaterial(
        this.course.id,
        this.selectedFile
      );

      // Backend'in döndürdüğü gerçek materyal ID'si.
      const materialId = Number(material?.id);

      if (!Number.isFinite(materialId) || materialId <= 0) {
        throw new Error('Yükleme yanıtında geçerli materyal ID bulunamadı.');
      }

      this.selectedFile = null;

      const input = document.getElementById(
        'materialFile'
      ) as HTMLInputElement | null;

      if (input) {
        input.value = '';
      }

      await this.router.navigate(['/pack', materialId]);

    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'PDF yüklenemedi.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
