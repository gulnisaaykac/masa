import { Injectable } from '@angular/core';
import { Course } from '../models/course';

@Injectable({
  providedIn: 'root'
})
export class CourseStateService {

  private storageKey = 'masa_courses';

  courses: Course[] = this.loadCourses();

  private loadCourses(): Course[] {
    const savedCourses = localStorage.getItem(this.storageKey);

    return savedCourses ? JSON.parse(savedCourses) : [];
  }

  private saveCourses() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.courses));
  }

  addCourse(course: Course) {
    this.courses.push(course);
    this.saveCourses();
  }

  deleteCourse(id: number) {
    this.courses = this.courses.filter(course => course.id !== id);
    this.saveCourses();
  }

  getAllCourses() {
    return this.courses;
  }
  setCourses(courses: Course[]) {
  this.courses = courses;
  this.saveCourses();
}
}
