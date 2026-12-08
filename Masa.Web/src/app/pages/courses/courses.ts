
import { ChangeDetectorRef, Component, OnInit } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Location } from '@angular/common';

import { Course } from '../../models/course';
import { CourseService } from '../../services/course';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './courses.html',
  styleUrl: './courses.scss',
})
export class Courses implements OnInit {
  courses: Course[] = [];

  showAddForm = false;

  newCourseName = '';
  newCourseCode = '';
  newCourseColor = '#D99A45';

  errorMessage = '';
  isLoading = false;

  constructor(
    private courseService: CourseService,
    private location: Location,
    private cdr: ChangeDetectorRef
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

  goBack() {
    this.location.back();
  }

  async addCourse() {
    const name = this.newCourseName.trim();
    const code = this.newCourseCode.trim();

    this.errorMessage = '';

    if (!name || !code) {
      this.errorMessage = 'Lütfen ders adı ve ders kodunu gir.';
      return;
    }

    this.isLoading = true;

    try {
      const newCourse = await this.courseService.createCourse(
        name,
        code,
        this.newCourseColor
      );

      console.log('Oluşturulan ders:', newCourse);

      await this.loadCourses();

      this.newCourseName = '';
      this.newCourseCode = '';
      this.newCourseColor = '#D99A45';

      this.showAddForm = false;
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Ders oluşturulamadı.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async deleteCourse(id: number) {
    const confirmed = confirm('Bu dersi silmek istediğine emin misin?');

    if (!confirmed) return;

    this.errorMessage = '';
    this.isLoading = true;

    try {
      await this.courseService.deleteCourse(id);
      this.courses = this.courses.filter(course => course.id !== id);
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Ders silinemedi.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
