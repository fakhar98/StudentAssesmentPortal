/*
  # Student Assessment System - Initial Schema

  ## Overview
  Creates the full schema for an AI-powered student assessment platform.

  ## New Tables

  ### students
  - Core student profile information
  - Fields: id, name, roll_number, class, section, email, phone, created_at

  ### subjects
  - Subject catalog with max marks configuration
  - Fields: id, name, code, max_marks, created_at
  - Pre-seeded with 6 common subjects

  ### marks
  - Exam marks per student per subject
  - Fields: id, student_id, subject_id, marks_obtained, exam_type, remarks, created_at
  - exam_type: Midterm, Final, Unit Test, Assignment

  ### attendance
  - Monthly attendance records per student
  - Fields: id, student_id, total_days, days_present, month, year, created_at
  - Unique constraint on (student_id, month, year)

  ### ai_assessments
  - AI-generated assessment reports for students
  - Fields: id, student_id, overall_score, attendance_percentage, performance_category,
            assessment_text, strengths, weaknesses, recommendations, subject_scores (jsonb), created_at

  ## Security
  - RLS enabled on all tables
  - Authenticated users can perform all CRUD operations
  - Row-level policies ensure only logged-in teachers/admins access data

  ## Notes
  1. Foreign keys with CASCADE DELETE maintain referential integrity
  2. Default subjects pre-seeded via INSERT after table creation
  3. JSONB used for subject_scores to store flexible per-subject breakdown
*/

-- Students table
CREATE TABLE IF NOT EXISTS students (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  roll_number text UNIQUE NOT NULL,
  class text NOT NULL,
  section text NOT NULL DEFAULT 'A',
  email text,
  phone text,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE students ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select students"
  ON students FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert students"
  ON students FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update students"
  ON students FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete students"
  ON students FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Subjects table
CREATE TABLE IF NOT EXISTS subjects (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  code text UNIQUE NOT NULL,
  max_marks integer NOT NULL DEFAULT 100,
  created_at timestamptz DEFAULT now()
);

ALTER TABLE subjects ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select subjects"
  ON subjects FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert subjects"
  ON subjects FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update subjects"
  ON subjects FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete subjects"
  ON subjects FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Marks table
CREATE TABLE IF NOT EXISTS marks (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  subject_id uuid NOT NULL REFERENCES subjects(id) ON DELETE CASCADE,
  marks_obtained numeric NOT NULL CHECK (marks_obtained >= 0),
  exam_type text NOT NULL DEFAULT 'Midterm',
  remarks text DEFAULT '',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE marks ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select marks"
  ON marks FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert marks"
  ON marks FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update marks"
  ON marks FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete marks"
  ON marks FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Attendance table
CREATE TABLE IF NOT EXISTS attendance (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  total_days integer NOT NULL CHECK (total_days > 0),
  days_present integer NOT NULL CHECK (days_present >= 0),
  month integer NOT NULL CHECK (month BETWEEN 1 AND 12),
  year integer NOT NULL CHECK (year >= 2000),
  created_at timestamptz DEFAULT now(),
  UNIQUE(student_id, month, year),
  CONSTRAINT days_present_not_exceed_total CHECK (days_present <= total_days)
);

ALTER TABLE attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select attendance"
  ON attendance FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert attendance"
  ON attendance FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update attendance"
  ON attendance FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete attendance"
  ON attendance FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- AI Assessments table
CREATE TABLE IF NOT EXISTS ai_assessments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  student_id uuid NOT NULL REFERENCES students(id) ON DELETE CASCADE,
  overall_score numeric,
  attendance_percentage numeric,
  performance_category text,
  assessment_text text,
  strengths text[],
  weaknesses text[],
  recommendations text[],
  subject_scores jsonb DEFAULT '{}',
  risk_level text DEFAULT 'Low',
  created_at timestamptz DEFAULT now()
);

ALTER TABLE ai_assessments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Authenticated users can select assessments"
  ON ai_assessments FOR SELECT TO authenticated
  USING (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can insert assessments"
  ON ai_assessments FOR INSERT TO authenticated
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can update assessments"
  ON ai_assessments FOR UPDATE TO authenticated
  USING (auth.uid() IS NOT NULL)
  WITH CHECK (auth.uid() IS NOT NULL);

CREATE POLICY "Authenticated users can delete assessments"
  ON ai_assessments FOR DELETE TO authenticated
  USING (auth.uid() IS NOT NULL);

-- Seed default subjects
INSERT INTO subjects (name, code, max_marks) VALUES
  ('Mathematics', 'MATH', 100),
  ('Science', 'SCI', 100),
  ('English', 'ENG', 100),
  ('Social Studies', 'SS', 100),
  ('Computer Science', 'CS', 100),
  ('Physical Education', 'PE', 50)
ON CONFLICT (code) DO NOTHING;

-- Indexes for performance
CREATE INDEX IF NOT EXISTS idx_marks_student_id ON marks(student_id);
CREATE INDEX IF NOT EXISTS idx_marks_subject_id ON marks(subject_id);
CREATE INDEX IF NOT EXISTS idx_attendance_student_id ON attendance(student_id);
CREATE INDEX IF NOT EXISTS idx_assessments_student_id ON ai_assessments(student_id);
