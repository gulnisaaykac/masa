import { Injectable } from '@angular/core';

export interface StudyTask {
  date: string;
  text: string;
  completed: boolean;
}

@Injectable({
  providedIn: 'root'
})
export class TaskService {
  private storageKey = 'masa_tasks';
  tasks: StudyTask[] = this.loadTasks();

  private loadTasks(): StudyTask[] {
    const savedTasks = localStorage.getItem(this.storageKey);
    return savedTasks ? JSON.parse(savedTasks) : [];
  }

  private saveTasks() {
    localStorage.setItem(this.storageKey, JSON.stringify(this.tasks));
  }

  addTask(date: string, text: string) {
    this.tasks = [...this.tasks, { date, text, completed: false }];
    this.saveTasks();
  }

  getTasksByDate(date: string) {
    return this.tasks.filter(task => task.date === date);
  }

  getAllTasks() {
    return this.tasks;
  }

  toggleTask(task: StudyTask) {
    this.tasks = this.tasks.map(t =>
      t.date === task.date && t.text === task.text
        ? { ...t, completed: !t.completed }
        : t
    );

    this.saveTasks();
  }

  deleteTask(task: StudyTask) {
    this.tasks = this.tasks.filter(
      t => !(t.date === task.date && t.text === task.text)
    );

    this.saveTasks();
  }
}
