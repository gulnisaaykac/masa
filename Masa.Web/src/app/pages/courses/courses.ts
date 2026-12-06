
import { Component } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { RouterLink } from '@angular/router';
import { Location } from '@angular/common';

import { Course } from '../../models/course';
import { CourseStateService } from '../../services/course-state';

@Component({
  selector: 'app-courses',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './courses.html',
  styleUrl: './courses.scss',
})
export class Courses {
  constructor(
    private courseState: CourseStateService,
    private location: Location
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

  goBack() {
    this.location.back();
  }

  addCourse() {
    const name = this.newCourseName.trim();
    const code = this.newCourseCode.trim();

    this.errorMessage = '';

    if (!name || !code) {
      this.errorMessage = 'Lütfen ders adı ve ders kodunu gir.';
      return;
    }

    const newCourse: Course = {
      id: Date.now(),
      name,
      code,
      color: this.newCourseColor
    };

    this.courseState.addCourse(newCourse);

    this.newCourseName = '';
    this.newCourseCode = '';
    this.newCourseColor = '#D99A45';

    this.showAddForm = false;
  }

  deleteCourse(id: number) {
    const confirmed = confirm('Bu dersi silmek istediğine emin misin?');

    if (!confirmed) return;

    this.courseState.deleteCourse(id);
  }
}
