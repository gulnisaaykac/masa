import { Component, ChangeDetectorRef } from '@angular/core';
import { RouterLink } from '@angular/router';
import { TaskService, StudyTask } from '../../services/task';
import { CourseStateService } from '../../services/course-state';
import { Location } from '@angular/common';

@Component({
  selector: 'app-today',
  standalone: true,
  imports: [RouterLink],
  templateUrl: './today.html',
  styleUrl: './today.scss',
})
export class Today {
  constructor(
    private taskService: TaskService,
    private courseState: CourseStateService,
    private cdr: ChangeDetectorRef,
      private location: Location,
  ) {}
  goBack() {
  this.location.back();
}

  get todayDate(): string {
    const today = new Date();
    const year = today.getFullYear();
    const month = String(today.getMonth() + 1).padStart(2, '0');
    const day = String(today.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  get todayTasks(): StudyTask[] {
    return this.taskService.getTasksByDate(this.todayDate);
  }

  get todayTaskCount() {
    return this.todayTasks.length;
  }

  get courseCount() {
    return this.courseState.getAllCourses().length;
  }

  deleteTask(task: StudyTask) {
    this.taskService.deleteTask(task);
    this.cdr.detectChanges();
  }

  toggleTask(task: StudyTask) {
    console.log('Tıklanan görev:', task);

    this.taskService.toggleTask(task);

    console.log('Güncel görevler:', this.todayTasks);

    this.cdr.detectChanges();
  }
}
