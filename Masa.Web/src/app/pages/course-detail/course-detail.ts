import { Component, OnInit, signal } from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { CourseStateService } from '../../services/course-state';
import { MaterialService, StudyMaterial } from '../../services/material';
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

  materials = signal<StudyMaterial[]>([]);
  selectedFile: File | null = null;

  constructor(
    private route: ActivatedRoute,
    private courseState: CourseStateService,
    private materialService: MaterialService
  ) {}

  async ngOnInit() {
    const id = Number(this.route.snapshot.paramMap.get('id'));

    this.course = this.courseState
      .getAllCourses()
      .find(course => course.id === id);

    if (this.course) {
      await this.loadMaterials();
    }
  }

  async loadMaterials() {
    if (!this.course) return;

    try {
      const result = await this.materialService.getMaterialsByCourse(this.course.id);
      this.materials.set(result);
    } catch (error) {
      console.error('Materyaller yüklenemedi:', error);
    }
  }

  onFileSelected(event: Event) {
    const input = event.target as HTMLInputElement;
    this.selectedFile = input.files?.[0] ?? null;
  }

  async addMaterial() {
    if (!this.course || !this.selectedFile) return;

    try {
      await this.materialService.addMaterial(this.course.id, this.selectedFile);

      this.selectedFile = null;
      await this.loadMaterials();

    } catch (error) {
      console.error('Materyal kaydedilemedi:', error);
      alert('Dosya kaydedilemedi.');
    }
  }

  async deleteMaterial(id: number) {
    await this.materialService.deleteMaterial(id);
    await this.loadMaterials();
  }

  openMaterial(material: StudyMaterial) {
    const blob = this.materialService.getFile(material);
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank');
  }
}
