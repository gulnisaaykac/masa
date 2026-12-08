import { Component, OnInit, signal, ChangeDetectorRef } from '@angular/core';
import { ActivatedRoute, Router, RouterLink } from '@angular/router';
import { CourseStateService } from '../../services/course-state';
import { CourseService } from '../../services/course';
import { MaterialApiService, MaterialApiItem } from '../../services/material-api';
import { Course } from '../../models/course';

@Component({
  selector: 'app-course-detail',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './course-detail.html',
  styleUrl: './course-detail.scss',
})
export class CourseDetail implements OnInit {
  course: Course | undefined;

  materials = signal<MaterialApiItem[]>([]);
  selectedFile: File | null = null;
  errorMessage = '';
  isLoading = false;

  constructor(
    private route: ActivatedRoute,
    private router: Router,
    private courseState: CourseStateService,
    private courseService: CourseService,
    private materialApi: MaterialApiService,
    private cdr: ChangeDetectorRef,
  ) {}

  async ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    try {
      const courses = await this.courseService.getCourses();
      this.courseState.setCourses(courses);
    } catch {
      // Yerel cache kullanılabilir.
    }

    this.course = this.courseState
      .getAllCourses()
      .find(course => course.id === id);

    if (this.course) {
      await this.loadMaterials();
    }

    this.cdr.detectChanges();
  }

  async loadMaterials() {
    if (!this.course) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    try {
      const result = await this.materialApi.listByCourse(this.course.id);
      this.materials.set(result);
    } catch (error) {
      console.error('Materyaller yüklenemedi:', error);
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Materyaller yüklenemedi. Giriş yapıp tekrar dene.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
    this.errorMessage = '';
    this.cdr.detectChanges();
  }

  async addMaterial() {
    if (!this.course || !this.selectedFile) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    try {
      await this.materialApi.uploadMaterial(this.course.id, this.selectedFile);
      this.selectedFile = null;
      await this.loadMaterials();
    } catch (error) {
      console.error('Materyal kaydedilemedi:', error);
      this.errorMessage =
        error instanceof Error ? error.message : 'Dosya kaydedilemedi.';
      alert(this.errorMessage);
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async deleteMaterial(_id: number) {
    this.errorMessage = 'PDF silme API tarafında henüz yok.';
    this.cdr.detectChanges();
  }

  openPack(material: MaterialApiItem) {
    void this.router.navigate(['/pack', material.id]);
  }
}
