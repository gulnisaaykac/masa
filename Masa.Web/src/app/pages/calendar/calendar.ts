
import { FormsModule } from '@angular/forms';
import { TaskService, StudyTask } from '../../services/task';
import { Component, ChangeDetectorRef } from '@angular/core';
import { Location } from '@angular/common';

@Component({
  selector: 'app-calendar',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './calendar.html',
  styleUrl: './calendar.scss',
})
export class Calendar {

  constructor(
  private taskService: TaskService,
  private cdr: ChangeDetectorRef,
   private location: Location,
) {}

 currentDate = new Date(new Date().getFullYear(), new Date().getMonth(), 1);
  selectedDate: Date | null = null;

  newTask = '';
  selectedTasks: StudyTask[] = [];

  monthNames = [
    'Ocak', 'Şubat', 'Mart', 'Nisan',
    'Mayıs', 'Haziran', 'Temmuz', 'Ağustos',
    'Eylül', 'Ekim', 'Kasım', 'Aralık'
  ];

  get monthYear() {
    return `${this.monthNames[this.currentDate.getMonth()]} ${this.currentDate.getFullYear()}`;
  }
  goBack() {
  this.location.back();
}

  get days() {
    const year = this.currentDate.getFullYear();
    const month = this.currentDate.getMonth();

    const firstDay = new Date(year, month, 1).getDay();
    const offset = firstDay === 0 ? 6 : firstDay - 1;

    const daysInMonth = new Date(year, month + 1, 0).getDate();

    return [
      ...Array(offset).fill(null),
      ...Array.from({ length: daysInMonth }, (_, i) => i + 1)
    ];
  }

  previousMonth() {
    this.currentDate = new Date(
      this.currentDate.getFullYear(),
      this.currentDate.getMonth() - 1,
      1
    );

    this.selectedDate = null;
    this.selectedTasks = [];
  }

  nextMonth() {
    this.currentDate = new Date(
      this.currentDate.getFullYear(),
      this.currentDate.getMonth() + 1,
      1
    );

    this.selectedDate = null;
    this.selectedTasks = [];
  }

  selectDay(day: number) {
    this.selectedDate = new Date(
      this.currentDate.getFullYear(),
      this.currentDate.getMonth(),
      day
    );

    this.refreshTasks();
  }

  getDateString(date: Date): string {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');

    return `${year}-${month}-${day}`;
  }

  refreshTasks() {
    if (!this.selectedDate) {
      this.selectedTasks = [];
      return;
    }

    const date = this.getDateString(this.selectedDate);
    this.selectedTasks = [...this.taskService.getTasksByDate(date)];
  }

  addTask() {
    if (!this.selectedDate || !this.newTask.trim()) return;

    const date = this.getDateString(this.selectedDate);

    this.taskService.addTask(date, this.newTask.trim());

    this.newTask = '';
    this.refreshTasks();
  }

toggleTask(task: StudyTask) {
  this.taskService.toggleTask(task);
  this.refreshTasks();
  this.cdr.detectChanges();
}
  deleteTask(task: StudyTask) {
    this.taskService.deleteTask(task);
    this.refreshTasks();
  }
}
