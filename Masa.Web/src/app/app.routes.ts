import { Routes } from '@angular/router';
import { Login } from './pages/login/login';
import { Register } from './pages/register/register';
import { Layout } from './layout/layout';
import { Courses } from './pages/courses/courses';
import { Calendar } from './pages/calendar/calendar';
import { Today } from './pages/today/today';
import { CourseDetail } from './pages/course-detail/course-detail';
import { Pack } from './pages/pack/pack';
import { Upload } from './pages/upload/upload';
import { Cards } from './pages/cards/cards';
export const routes: Routes = [
  {
    path: 'login',
    component: Login
  },
  {
    path: 'register',
    component: Register
  },
  {
    path: '',
    component: Layout,
   children: [
  {
    path: 'today',
    component: Today
  },
  { path: 'upload', component: Upload },
  {
    path: 'courses',
    component: Courses
  },
  {
  path: 'calendar',
  component: Calendar
},
{
  path: 'courses/:id',
  component: CourseDetail
},
{
   path: 'pack/:materialId', component: Pack
},
{
  path: 'cards',
  component: Cards
},
  {
    path: '',
    redirectTo: 'today',
    pathMatch: 'full'
  }
]
  }
];
