import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';

import { Student } from '../../models/student';
import { StudentService } from '../../services/student';

@Component({
  selector: 'app-student-list',
  imports: [CommonModule, FormsModule],
  templateUrl: './student-list.html',
  styleUrl: './student-list.css'
})
export class StudentList implements OnInit {

  students: Student[] = [];
  searchText: string = '';
  sortOption: string = '';

  // Pagination properties
  currentPage: number = 1;
  pageSize: number = 5;
  // Print student list
printStudents(): void {

  if (this.students.length === 0) {
    alert('No students available to print!');
    return;
  }

  window.print();
}
  // Get total students
get totalStudents(): number {
  return this.students.length;
}

// Get total unique courses
get totalCourses(): number {
  return new Set(
    this.students.map(student =>
      student.course.trim().toLowerCase()
    )
  ).size;
}

// Get average student age
get averageAge(): number {

  if (this.students.length === 0) {
    return 0;
  }

  const totalAge = this.students.reduce(
    (sum, student) => sum + student.age,
    0
  );

  return Math.round(totalAge / this.students.length);
}

// Get unique email count
get uniqueEmails(): number {
  return new Set(
    this.students.map(student =>
      student.email.trim().toLowerCase()
    )
  ).size;
}

  constructor(
    private studentService: StudentService,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.loadStudents();
  }

  // Load all students
  loadStudents(): void {
    this.students = this.studentService.getStudents();
  }

  // Search students
  searchStudents(): void {

    if (this.searchText.trim() === '') {
      this.loadStudents();
    } else {
      this.students = this.studentService.searchStudents(this.searchText);
    }

    this.sortStudents();
    this.currentPage = 1;
  }

  // Sort students
  sortStudents(): void {

    switch (this.sortOption) {

      case 'nameAsc':
        this.students.sort((a, b) =>
          a.fullName.localeCompare(b.fullName)
        );
        break;

      case 'nameDesc':
        this.students.sort((a, b) =>
          b.fullName.localeCompare(a.fullName)
        );
        break;

      case 'ageAsc':
        this.students.sort((a, b) => a.age - b.age);
        break;

      case 'ageDesc':
        this.students.sort((a, b) => b.age - a.age);
        break;

      case 'courseAsc':
        this.students.sort((a, b) =>
          a.course.localeCompare(b.course)
        );
        break;
    }

    this.currentPage = 1;
  }

  // Get total pages
  get totalPages(): number {
    return Math.ceil(this.students.length / this.pageSize);
  }

  // Get students for current page
  get paginatedStudents(): Student[] {

    const startIndex = (this.currentPage - 1) * this.pageSize;

    return this.students.slice(
      startIndex,
      startIndex + this.pageSize
    );
  }

  // Change page
  changePage(page: number): void {

    if (page >= 1 && page <= this.totalPages) {
      this.currentPage = page;
    }
  }

  // Change page size
  changePageSize(): void {
    this.currentPage = 1;
  }

  // Edit student
  editStudent(id: number): void {

    this.router.navigate(['/add-student'], {
      queryParams: { id: id }
    });
  }

  // Delete student
  deleteStudent(id: number): void {

    if (confirm('Are you sure you want to delete this student?')) {

      this.studentService.deleteStudent(id);

      this.searchStudents();

      if (this.totalPages > 0 && this.currentPage > this.totalPages) {
        this.currentPage = this.totalPages;
      }
    }
  }

  // Clear search
  clearSearch(): void {

    this.searchText = '';
    this.loadStudents();
    this.sortStudents();
    this.currentPage = 1;
  }

  // Export students to CSV
  exportStudents(): void {

    if (this.students.length === 0) {
      alert('No students available to export!');
      return;
    }

    const headers = ['ID', 'Full Name', 'Email', 'Course', 'Age'];

    const csvRows = this.students.map(student => {

      return [
        student.id,
        `"${student.fullName.replace(/"/g, '""')}"`,
        `"${student.email.replace(/"/g, '""')}"`,
        `"${student.course.replace(/"/g, '""')}"`,
        student.age
      ].join(',');

    });

    const csvContent = [
      headers.join(','),
      ...csvRows
    ].join('\n');

    const blob = new Blob(
      ['\uFEFF' + csvContent],
      { type: 'text/csv;charset=utf-8;' }
    );

    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = 'students.csv';
    link.click();

    URL.revokeObjectURL(url);

    alert('Student records exported successfully!');
  }

  // Import students from CSV
  importStudentsFromCsv(event: Event): void {

    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];

    if (!file) {
      return;
    }

    if (!file.name.toLowerCase().endsWith('.csv')) {
      alert('Please select a CSV file!');
      input.value = '';
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {

      const csvText = reader.result as string;

      const lines = csvText
        .replace(/^\uFEFF/, '')
        .split(/\r?\n/)
        .filter(line => line.trim() !== '');

      if (lines.length < 2) {
        alert('CSV file contains no student records!');
        input.value = '';
        return;
      }

      const headers = this.parseCsvLine(lines[0])
        .map(header => header.trim().toLowerCase());

      const nameIndex = headers.indexOf('full name');
      const emailIndex = headers.indexOf('email');
      const courseIndex = headers.indexOf('course');
      const ageIndex = headers.indexOf('age');

      if (
        nameIndex === -1 ||
        emailIndex === -1 ||
        courseIndex === -1 ||
        ageIndex === -1
      ) {
        alert('Invalid CSV format!');
        input.value = '';
        return;
      }

      const importedStudents: {
        fullName: string;
        email: string;
        course: string;
        age: number;
      }[] = [];

      // Get existing emails
      const existingEmails = new Set(
        this.studentService.getStudents().map(student =>
          student.email.toLowerCase().trim()
        )
      );

      let skippedCount = 0;

      for (let i = 1; i < lines.length; i++) {

        const columns = this.parseCsvLine(lines[i]);

        const fullName = columns[nameIndex]?.trim() || '';
        const email = columns[emailIndex]?.trim() || '';
        const course = columns[courseIndex]?.trim() || '';
        const age = Number(columns[ageIndex]);

        if (
          !fullName ||
          !email ||
          !email.includes('@') ||
          !course ||
          !Number.isInteger(age) ||
          age < 16 ||
          age > 100
        ) {
          skippedCount++;
          continue;
        }

        const normalizedEmail = email.toLowerCase();

        // Check duplicate email
        if (existingEmails.has(normalizedEmail)) {
          skippedCount++;
          continue;
        }

        existingEmails.add(normalizedEmail);

        importedStudents.push({
          fullName,
          email,
          course,
          age
        });
      }

      // Import valid students
      if (importedStudents.length > 0) {

        this.studentService.importStudents(importedStudents);

        this.searchText = '';
        this.loadStudents();
        this.sortStudents();
        this.currentPage = 1;
      }

      alert(
        'Import completed!\n\n' +
        'Imported: ' + importedStudents.length +
        '\nSkipped: ' + skippedCount
      );

      input.value = '';
    };

    reader.onerror = () => {
      alert('Error reading CSV file!');
      input.value = '';
    };

    reader.readAsText(file);
  }

  // Parse CSV row
  parseCsvLine(line: string): string[] {

    const result: string[] = [];
    let value = '';
    let inQuotes = false;

    for (let i = 0; i < line.length; i++) {

      const char = line[i];

      if (char === '"') {

        if (inQuotes && line[i + 1] === '"') {
          value += '"';
          i++;
        } else {
          inQuotes = !inQuotes;
        }

      } else if (char === ',' && !inQuotes) {

        result.push(value);
        value = '';

      } else {

        value += char;
      }
    }

    result.push(value);

    return result;
  }

}