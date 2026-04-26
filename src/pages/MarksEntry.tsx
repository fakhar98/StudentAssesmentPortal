import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Student, Subject, Mark, ExamType } from '../types/database';
import { BookOpen, Save, Trash2, Plus, ChevronDown } from 'lucide-react';

const EXAM_TYPES: ExamType[] = ['Unit Test', 'Midterm', 'Final', 'Assignment'];

interface MarkRow {
  subject_id: string;
  marks_obtained: string;
  exam_type: ExamType;
  remarks: string;
  existingId?: string;
}

export default function MarksEntry() {
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedExamType, setSelectedExamType] = useState<ExamType>('Midterm');
  const [rows, setRows] = useState<MarkRow[]>([]);
  const [existing, setExisting] = useState<Mark[]>([]);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [studentsRes, subjectsRes] = await Promise.all([
        supabase.from('students').select('*').order('name'),
        supabase.from('subjects').select('*').order('name'),
      ]);
      setStudents(studentsRes.data ?? []);
      setSubjects(subjectsRes.data ?? []);
      setLoading(false);
    }
    load();
  }, []);

  useEffect(() => {
    if (!selectedStudent) { setRows([]); setExisting([]); return; }
    loadExistingMarks();
  }, [selectedStudent, selectedExamType]);

  async function loadExistingMarks() {
    const { data } = await supabase
      .from('marks')
      .select('*')
      .eq('student_id', selectedStudent)
      .eq('exam_type', selectedExamType);

    const existingMarks = data ?? [];
    setExisting(existingMarks);

    const newRows: MarkRow[] = subjects.map(sub => {
      const found = existingMarks.find(m => m.subject_id === sub.id);
      return {
        subject_id: sub.id,
        marks_obtained: found ? String(found.marks_obtained) : '',
        exam_type: selectedExamType,
        remarks: found?.remarks ?? '',
        existingId: found?.id,
      };
    });
    setRows(newRows);
  }

  function updateRow(index: number, field: keyof MarkRow, value: string) {
    setRows(prev => prev.map((r, i) => i === index ? { ...r, [field]: value } : r));
  }

  async function handleSave() {
    if (!selectedStudent) return;
    setSaving(true);

    for (const row of rows) {
      if (row.marks_obtained === '') continue;
      const val = parseFloat(row.marks_obtained);
      if (isNaN(val)) continue;

      const sub = subjects.find(s => s.id === row.subject_id);
      const maxMarks = sub?.max_marks ?? 100;
      if (val < 0 || val > maxMarks) continue;

      const payload = {
        student_id: selectedStudent,
        subject_id: row.subject_id,
        marks_obtained: val,
        exam_type: selectedExamType,
        remarks: row.remarks,
      };

      if (row.existingId) {
        await supabase.from('marks').update(payload).eq('id', row.existingId);
      } else {
        await supabase.from('marks').insert(payload);
      }
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    loadExistingMarks();
  }

  async function handleDeleteMark(id: string) {
    await supabase.from('marks').delete().eq('id', id);
    loadExistingMarks();
  }

  const student = students.find(s => s.id === selectedStudent);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-4xl space-y-5">
      {/* Selector bar */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h2 className="text-sm font-semibold text-slate-700 mb-4">Select Student & Exam</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Student</label>
            <div className="relative">
              <select
                value={selectedStudent}
                onChange={e => setSelectedStudent(e.target.value)}
                className="w-full appearance-none border border-slate-200 rounded-xl px-3.5 py-2.5 pr-9 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white"
              >
                <option value="">-- Select a student --</option>
                {students.map(s => (
                  <option key={s.id} value={s.id}>
                    {s.name} (Class {s.class}{s.section}, Roll #{s.roll_number})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Exam Type</label>
            <div className="flex gap-2 flex-wrap">
              {EXAM_TYPES.map(t => (
                <button
                  key={t}
                  onClick={() => setSelectedExamType(t)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-medium transition-colors ${
                    selectedExamType === t
                      ? 'bg-blue-500 text-white'
                      : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Marks table */}
      {selectedStudent ? (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between">
            <div>
              <h2 className="font-semibold text-slate-800 text-sm">
                {student?.name} &mdash; {selectedExamType}
              </h2>
              <p className="text-slate-400 text-xs mt-0.5">
                Class {student?.class}{student?.section} &middot; Enter marks for each subject
              </p>
            </div>
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white px-4 py-2 rounded-xl text-xs font-semibold transition-colors"
            >
              <Save className="w-3.5 h-3.5" />
              {saving ? 'Saving...' : saved ? 'Saved!' : 'Save Marks'}
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full">
              <thead>
                <tr className="border-b border-slate-100 bg-slate-50/50">
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Subject</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Max Marks</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Marks Obtained</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Percentage</th>
                  <th className="px-5 py-3 text-left text-xs font-semibold text-slate-500 uppercase tracking-wide">Remarks</th>
                  <th className="px-5 py-3"></th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-50">
                {rows.map((row, i) => {
                  const sub = subjects.find(s => s.id === row.subject_id);
                  const pct = row.marks_obtained ? ((parseFloat(row.marks_obtained) / (sub?.max_marks ?? 100)) * 100).toFixed(1) : null;
                  const pctNum = pct ? parseFloat(pct) : null;
                  return (
                    <tr key={row.subject_id} className="hover:bg-slate-50/50 transition-colors">
                      <td className="px-5 py-3">
                        <div className="flex items-center gap-2">
                          <div className="w-7 h-7 rounded-lg bg-blue-50 flex items-center justify-center">
                            <BookOpen className="w-3.5 h-3.5 text-blue-500" />
                          </div>
                          <div>
                            <p className="text-slate-800 text-sm font-medium">{sub?.name}</p>
                            <p className="text-slate-400 text-xs">{sub?.code}</p>
                          </div>
                        </div>
                      </td>
                      <td className="px-5 py-3 text-slate-600 text-sm">{sub?.max_marks}</td>
                      <td className="px-5 py-3">
                        <input
                          type="number"
                          min="0"
                          max={sub?.max_marks}
                          value={row.marks_obtained}
                          onChange={e => updateRow(i, 'marks_obtained', e.target.value)}
                          placeholder="—"
                          className="w-20 border border-slate-200 rounded-lg px-2.5 py-1.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        />
                      </td>
                      <td className="px-5 py-3">
                        {pctNum !== null ? (
                          <span className={`text-xs font-semibold px-2 py-1 rounded-lg ${
                            pctNum >= 75 ? 'bg-emerald-100 text-emerald-700' :
                            pctNum >= 50 ? 'bg-blue-100 text-blue-700' :
                            pctNum >= 35 ? 'bg-amber-100 text-amber-700' :
                            'bg-red-100 text-red-700'
                          }`}>{pct}%</span>
                        ) : <span className="text-slate-300 text-xs">—</span>}
                      </td>
                      <td className="px-5 py-3">
                        <input
                          type="text"
                          value={row.remarks}
                          onChange={e => updateRow(i, 'remarks', e.target.value)}
                          placeholder="Optional"
                          className="w-32 border border-slate-200 rounded-lg px-2.5 py-1.5 text-xs text-slate-600 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                        />
                      </td>
                      <td className="px-5 py-3">
                        {row.existingId && (
                          <button
                            onClick={() => handleDeleteMark(row.existingId!)}
                            className="w-7 h-7 flex items-center justify-center rounded-lg text-slate-300 hover:text-red-500 hover:bg-red-50 transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          <div className="px-6 py-3 bg-slate-50/50 border-t border-slate-100">
            <p className="text-xs text-slate-400">
              {existing.length} of {subjects.length} subjects have marks recorded for {selectedExamType}
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-12 h-12 bg-slate-100 rounded-2xl flex items-center justify-center">
            <Plus className="w-6 h-6 text-slate-400" />
          </div>
          <p className="text-slate-500 text-sm">Select a student to enter marks</p>
        </div>
      )}
    </div>
  );
}
