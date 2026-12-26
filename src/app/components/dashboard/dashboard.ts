import {
  Component,
  OnInit,
  AfterViewInit,
  ElementRef,
  ViewChild
} from '@angular/core';

import { RouterLink } from '@angular/router';
import { CommonModule } from '@angular/common';
import { StudentService } from '../../services/student';
import { Chart } from 'chart.js';

@Component({
  selector: 'app-dashboard',
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.html',
  styleUrl: './dashboard.css'
})
export class Dashboard implements OnInit, AfterViewInit {

  // Dashboard statistics
  totalStudents: number = 0;
  totalCourses: number = 0;
  averageAge: number = 0;

  // Course-wise statistics
  courseStats: { course: string; count: number }[] = [];

  // Chart properties
  @ViewChild('courseChart')
  courseChart!: ElementRef<HTMLCanvasElement>;

  chart: Chart | undefined;

  constructor(private studentService: StudentService) {}

  // Initialize dashboard
  ngOnInit(): void {
    this.loadStatistics();
  }

  // Initialize chart after HTML loads
  ngAfterViewInit(): void {
    this.createChart();
  }

  // Load dashboard statistics
  loadStatistics(): void {

    const students = this.studentService.getStudents();

    // Total students
    this.totalStudents = students.length;

    // Total unique courses
    const courses = new Set(
      students.map(student =>
        student.course.trim().toLowerCase()
      )
    );

    this.totalCourses = courses.size;

    // Average age
    if (students.length > 0) {

      const totalAge = students.reduce(
        (sum, student) => sum + student.age,
        0
      );

      this.averageAge = Math.round(
        totalAge / students.length
      );

    } else {
      this.averageAge = 0;
    }

    // Course-wise student count
    const courseMap = new Map<string, number>();

    students.forEach(student => {

      const course = student.course.trim();

      courseMap.set(
        course,
        (courseMap.get(course) || 0) + 1
      );

    });

    this.courseStats = Array.from(
      courseMap,
      ([course, count]) => ({
        course,
        count
      })
    );
  }

  // Create Doughnut Chart
  createChart(): void {

    const labels = this.courseStats.map(
      item => item.course
    );

    const data = this.courseStats.map(
      item => item.count
    );

    this.chart = new Chart(
      this.courseChart.nativeElement,
      {
        type: 'doughnut',

        data: {
          labels: labels,

          datasets: [{
            label: 'Students',
            data: data
          }]
        },

        options: {
          responsive: true,
          maintainAspectRatio: false,

          plugins: {
            legend: {
              position: 'bottom'
            },

            title: {
              display: true,
              text: 'Student Distribution by Course'
            }
          }
        }
      }
    );
  }

  // Destroy chart when component is removed
  ngOnDestroy(): void {
    this.chart?.destroy();
  }
}