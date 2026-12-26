import { Injectable } from '@angular/core';
import { Student } from '../models/student';

@Injectable({
  providedIn: 'root'
})
export class StudentService {

  private students: Student[] = [];

  // Get all students
  getStudents(): Student[] {
    return this.students;
  }

  // Add student
  addStudent(studentData: Omit<Student, 'id'>): void {

    const newId = Math.max(
      0,
      ...this.students.map(student => student.id)
    ) + 1;

    const newStudent: Student = {
      id: newId,
      ...studentData
    };

    this.students.push(newStudent);
  }

  // Update student
  updateStudent(updatedStudent: Student): void {

    const index = this.students.findIndex(
      s => s.id === updatedStudent.id
    );

    if (index !== -1) {
      this.students[index] = updatedStudent;
    }
  }

  // Delete student
  deleteStudent(id: number): void {

    this.students = this.students.filter(
      s => s.id !== id
    );
  }

  // Search student
  searchStudents(searchText: string): Student[] {

    const search = searchText.toLowerCase();

    return this.students.filter(student =>
      student.fullName.toLowerCase().includes(search) ||
      student.email.toLowerCase().includes(search) ||
      student.course.toLowerCase().includes(search)
    );
  }

  // Import students from CSV
  importStudents(importedStudents: Omit<Student, 'id'>[]): void {

    importedStudents.forEach(student => {
      this.addStudent(student);
    });

  }

}