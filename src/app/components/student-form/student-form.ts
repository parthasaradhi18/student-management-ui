import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ActivatedRoute, Router } from '@angular/router';

import { Student } from '../../models/student';
import { StudentService } from '../../services/student';

@Component({
  selector: 'app-student-form',
  imports: [CommonModule, FormsModule],
  templateUrl: './student-form.html',
  styleUrl: './student-form.css'
})
export class StudentForm implements OnInit {

  student = {
    fullName: '',
    email: '',
    course: '',
    age: 0
  };

  studentId: number | null = null;

  constructor(
    private studentService: StudentService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {

    const id = this.route.snapshot.queryParamMap.get('id');

    if (id !== null) {

      this.studentId = Number(id);

      const existingStudent = this.studentService
        .getStudents()
        .find(s => s.id === this.studentId);

      if (existingStudent) {

        this.student = {
          fullName: existingStudent.fullName,
          email: existingStudent.email,
          course: existingStudent.course,
          age: existingStudent.age
        };

      } else {

        alert('Student not found!');
        this.router.navigate(['/students']);

      }
    }
  }

  // Cancel
  cancel(): void {
    this.router.navigate(['/students']);
  }

  // Check duplicate email
  isDuplicateEmail(): boolean {

    return this.studentService.getStudents().some(student =>

      student.email.toLowerCase().trim() ===
      this.student.email.toLowerCase().trim()

      && student.id !== this.studentId

    );
  }

  // Add or Update Student
  addStudent(): void {

    // Validate empty fields
    if (
      this.student.fullName.trim() === '' ||
      this.student.email.trim() === '' ||
      this.student.course.trim() === '' ||
      this.student.age < 16 ||
      this.student.age > 100
    ) {

      alert('Please enter all student details correctly.');
      return;

    }

    // Validate duplicate email
    if (this.isDuplicateEmail()) {

      alert('This email address is already registered!');
      return;

    }

    // Update Student
    if (this.studentId !== null) {

      const updatedStudent: Student = {
        id: this.studentId,
        ...this.student
      };

      this.studentService.updateStudent(updatedStudent);

      alert('Student updated successfully!');

      this.router.navigate(['/students']);

    }

    // Add Student
    else {

      this.studentService.addStudent(this.student);

      alert('Student added successfully!');

      this.student = {
        fullName: '',
        email: '',
        course: '',
        age: 0
      };

    }
  }
}