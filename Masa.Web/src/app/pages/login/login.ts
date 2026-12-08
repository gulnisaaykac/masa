import { Component, ChangeDetectorRef } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router, RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth';
import { CourseService } from '../../services/course';
import { CourseStateService } from '../../services/course-state';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [FormsModule, RouterLink],
  templateUrl: './login.html',
  styleUrl: './login.scss',
})
export class Login {
  email = '';
  password = '';

  forgotMode = false;
  resetEmail = '';
  resetMessage = '';
  errorMessage = '';

  isLoading = false;

  constructor(
    private router: Router,
    private auth: AuthService,
    private courseService: CourseService,
    private courseState: CourseStateService,
    private cdr: ChangeDetectorRef,
  ) {}

  async onLogin() {
    this.errorMessage = '';

    if (!this.email.trim() || !this.password.trim()) {
      this.errorMessage = 'E-posta ve şifre alanlarını doldurun.';
      this.cdr.detectChanges();
      return;
    }

    this.isLoading = true;
    this.cdr.detectChanges();

    try {
      await this.auth.login(this.email.trim(), this.password.trim());

      try {
        const courses = await this.courseService.getCourses();
        this.courseState.setCourses(courses);
      } catch {
        // Ders listesi sonra yüklenebilir; giriş engellenmesin.
      }

      await this.router.navigate(['/today']);
    } catch (error) {
      this.errorMessage =
        error instanceof Error
          ? error.message
          : 'Giriş yapılamadı. Bilgilerini kontrol et.';
    } finally {
      this.isLoading = false;
      this.cdr.detectChanges();
    }
  }

  openForgotPassword() {
    this.forgotMode = true;
    this.resetEmail = this.email;
    this.resetMessage = '';
    this.errorMessage = '';
  }

  closeForgotPassword() {
    this.forgotMode = false;
    this.resetMessage = '';
  }

  sendResetLink() {
    if (!this.resetEmail.trim()) {
      this.resetMessage = 'Lütfen e-posta adresinizi girin.';
      return;
    }

    this.resetMessage =
      'Şifre yenileme özelliği henüz kullanıma açılmadı.';
  }
}
