import { Component, OnInit, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Location } from '@angular/common';

import { Course } from '../../models/course';
import { CourseStateService } from '../../services/course-state';
import { CourseService } from '../../services/course';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './courses.html',
  styleUrl: './courses.scss',
})
export class Courses implements OnInit {
  constructor(
    private courseState: CourseStateService,
    private courseService: CourseService,
    private location: Location,
    private cdr: ChangeDetectorRef,
  ) {}

  showAddForm = false;

  newCourseName = '';
  newCourseCode = '';
  newCourseColor = '#D99A45';

  errorMessage = '';
  isLoading = false;

  get courses(): Course[] {
    return this.courseState.getAllCourses();
  }

  async ngOnInit() {
    await this.refreshCourses();
  }

  goBack() {
    this.location.back();
  }

  async refreshCourses() {
    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    try {
      const courses = await this.courseService.getCourses();
      this.courseState.setCourses(courses);
    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Dersler yüklenemedi. Giriş yapıp tekrar dene.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async addCourse() {
    const name = this.newCourseName.trim();
    const code = this.newCourseCode.trim();
    const color = this.newCourseColor.trim().toUpperCase();

    this.errorMessage = '';

    if (!name || !code) {
      this.errorMessage = 'Lütfen ders adı ve ders kodunu gir.';
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    try {
      const created = await this.courseService.createCourse(name, code, color);
      this.courseState.addCourse(created);

      this.newCourseName = '';
      this.newCourseCode = '';
      this.newCourseColor = '#D99A45';
      this.showAddForm = false;
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Ders eklenemedi.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  async deleteCourse(id: number) {
    const confirmed = confirm('Bu dersi silmek istediğine emin misin?');
    if (!confirmed) return;

    this.isLoading = true;
    this.errorMessage = '';
    this.cdr.detectChanges();

    try {
      await this.courseService.deleteCourse(id);
      this.courseState.deleteCourse(id);
    } catch (error) {
      this.errorMessage =
        error instanceof Error ? error.message : 'Ders silinemedi.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }
}
