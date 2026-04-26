export interface Database {
  public: {
    Tables: {
      students: {
        Row: Student;
        Insert: Omit<Student, 'id' | 'created_at'>;
        Update: Partial<Omit<Student, 'id' | 'created_at'>>;
      };
      subjects: {
        Row: Subject;
        Insert: Omit<Subject, 'id' | 'created_at'>;
        Update: Partial<Omit<Subject, 'id' | 'created_at'>>;
      };
      marks: {
        Row: Mark;
        Insert: Omit<Mark, 'id' | 'created_at'>;
        Update: Partial<Omit<Mark, 'id' | 'created_at'>>;
      };
      attendance: {
        Row: Attendance;
        Insert: Omit<Attendance, 'id' | 'created_at'>;
        Update: Partial<Omit<Attendance, 'id' | 'created_at'>>;
      };
      ai_assessments: {
        Row: AiAssessment;
        Insert: Omit<AiAssessment, 'id' | 'created_at'>;
        Update: Partial<Omit<AiAssessment, 'id' | 'created_at'>>;
      };
    };
  };
}

export interface Student {
  id: string;
  name: string;
  roll_number: string;
  class: string;
  section: string;
  email: string | null;
  phone: string | null;
  created_at: string;
}

export interface Subject {
  id: string;
  name: string;
  code: string;
  max_marks: number;
  created_at: string;
}

export interface Mark {
  id: string;
  student_id: string;
  subject_id: string;
  marks_obtained: number;
  exam_type: string;
  remarks: string;
  created_at: string;
}

export interface Attendance {
  id: string;
  student_id: string;
  total_days: number;
  days_present: number;
  month: number;
  year: number;
  created_at: string;
}

export interface AiAssessment {
  id: string;
  student_id: string;
  overall_score: number | null;
  attendance_percentage: number | null;
  performance_category: string | null;
  assessment_text: string | null;
  strengths: string[] | null;
  weaknesses: string[] | null;
  recommendations: string[] | null;
  subject_scores: Record<string, number> | null;
  risk_level: string | null;
  created_at: string;
}

export type Page =
  | 'dashboard'
  | 'students'
  | 'marks'
  | 'attendance'
  | 'report';

export type ExamType = 'Unit Test' | 'Midterm' | 'Final' | 'Assignment';
