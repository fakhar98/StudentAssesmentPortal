import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Student, Attendance } from '../types/database';
import { CalendarCheck, Save, ChevronDown } from 'lucide-react';

const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

const CURRENT_YEAR = new Date().getFullYear();
const YEARS = [CURRENT_YEAR - 1, CURRENT_YEAR, CURRENT_YEAR + 1];

interface AttendanceForm {
  total_days: string;
  days_present: string;
}

export default function AttendanceEntry() {
  const [students, setStudents] = useState<Student[]>([]);
  const [selectedStudent, setSelectedStudent] = useState('');
  const [selectedMonth, setSelectedMonth] = useState(new Date().getMonth() + 1);
  const [selectedYear, setSelectedYear] = useState(CURRENT_YEAR);
  const [form, setForm] = useState<AttendanceForm>({ total_days: '', days_present: '' });
  const [existing, setExisting] = useState<Attendance | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [loading, setLoading] = useState(true);
  const [allAttendance, setAllAttendance] = useState<{ student: Student; attendance: Attendance }[]>([]);

  useEffect(() => {
    supabase.from('students').select('*').order('name').then(({ data }) => {
      setStudents(data ?? []);
      setLoading(false);
    });
  }, []);

  useEffect(() => {
    loadMonthlyOverview();
  }, [selectedMonth, selectedYear, students]);

  useEffect(() => {
    if (!selectedStudent) { setForm({ total_days: '', days_present: '' }); setExisting(null); return; }
    loadExisting();
  }, [selectedStudent, selectedMonth, selectedYear]);

  async function loadExisting() {
    const { data } = await supabase
      .from('attendance')
      .select('*')
      .eq('student_id', selectedStudent)
      .eq('month', selectedMonth)
      .eq('year', selectedYear)
      .maybeSingle();

    setExisting(data);
    setForm({
      total_days: data ? String(data.total_days) : '',
      days_present: data ? String(data.days_present) : '',
    });
  }

  async function loadMonthlyOverview() {
    if (students.length === 0) return;
    const { data } = await supabase
      .from('attendance')
      .select('*')
      .eq('month', selectedMonth)
      .eq('year', selectedYear);

    const records = (data ?? []) as Attendance[];
    const mapped = records.map(a => ({
      student: students.find(s => s.id === a.student_id) as Student,
      attendance: a,
    })).filter(r => r.student);
    setAllAttendance(mapped);
  }

  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    if (!selectedStudent) return;
    const total = parseInt(form.total_days);
    const present = parseInt(form.days_present);
    if (isNaN(total) || isNaN(present) || present > total || total <= 0 || present < 0) return;

    setSaving(true);
    const payload = {
      student_id: selectedStudent,
      total_days: total,
      days_present: present,
      month: selectedMonth,
      year: selectedYear,
    };

    if (existing) {
      await supabase.from('attendance').update(payload).eq('id', existing.id);
    } else {
      await supabase.from('attendance').insert(payload);
    }

    setSaving(false);
    setSaved(true);
    setTimeout(() => setSaved(false), 2500);
    loadExisting();
    loadMonthlyOverview();
  }

  const percentage = form.total_days && form.days_present
    ? ((parseInt(form.days_present) / parseInt(form.total_days)) * 100).toFixed(1)
    : null;

  const student = students.find(s => s.id === selectedStudent);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-48">
        <div className="w-7 h-7 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="max-w-5xl space-y-5">
      {/* Period selector */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <h2 className="text-sm font-semibold text-slate-700 mb-4">Select Period</h2>
        <div className="flex flex-wrap gap-3">
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Month</label>
            <div className="relative">
              <select
                value={selectedMonth}
                onChange={e => setSelectedMonth(parseInt(e.target.value))}
                className="appearance-none border border-slate-200 rounded-xl px-3.5 py-2.5 pr-9 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white"
              >
                {MONTHS.map((m, i) => (
                  <option key={m} value={i + 1}>{m}</option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
          <div>
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Year</label>
            <div className="relative">
              <select
                value={selectedYear}
                onChange={e => setSelectedYear(parseInt(e.target.value))}
                className="appearance-none border border-slate-200 rounded-xl px-3.5 py-2.5 pr-9 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400 bg-white"
              >
                {YEARS.map(y => <option key={y} value={y}>{y}</option>)}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        {/* Entry form */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
          <h2 className="text-sm font-semibold text-slate-700 mb-4">Enter Attendance</h2>

          <div className="mb-4">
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
                    {s.name} (Class {s.class}{s.section})
                  </option>
                ))}
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" />
            </div>
          </div>

          {selectedStudent && (
            <form onSubmit={handleSave} className="space-y-4">
              {existing && (
                <div className="bg-blue-50 border border-blue-100 rounded-xl p-3 text-blue-700 text-xs">
                  Editing existing record for {MONTHS[selectedMonth - 1]} {selectedYear}
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">Total Working Days</label>
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={form.total_days}
                    onChange={e => setForm(f => ({ ...f, total_days: e.target.value }))}
                    required
                    placeholder="26"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-500 mb-1.5">Days Present</label>
                  <input
                    type="number"
                    min="0"
                    max={form.total_days || 31}
                    value={form.days_present}
                    onChange={e => setForm(f => ({ ...f, days_present: e.target.value }))}
                    required
                    placeholder="22"
                    className="w-full border border-slate-200 rounded-xl px-3.5 py-2.5 text-sm text-slate-700 focus:outline-none focus:ring-2 focus:ring-blue-500/20 focus:border-blue-400"
                  />
                </div>
              </div>

              {percentage !== null && (
                <div className="bg-slate-50 rounded-xl p-4">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-medium text-slate-600">Attendance Rate</span>
                    <span className={`text-sm font-bold ${
                      parseFloat(percentage) >= 75 ? 'text-emerald-600' :
                      parseFloat(percentage) >= 60 ? 'text-amber-600' : 'text-red-600'
                    }`}>{percentage}%</span>
                  </div>
                  <div className="w-full bg-slate-200 rounded-full h-2">
                    <div
                      className={`h-2 rounded-full transition-all ${
                        parseFloat(percentage) >= 75 ? 'bg-emerald-500' :
                        parseFloat(percentage) >= 60 ? 'bg-amber-500' : 'bg-red-500'
                      }`}
                      style={{ width: `${Math.min(parseFloat(percentage), 100)}%` }}
                    />
                  </div>
                  {parseFloat(percentage) < 75 && (
                    <p className="text-xs text-amber-600 mt-2">
                      Warning: Below 75% minimum attendance threshold
                    </p>
                  )}
                </div>
              )}

              <button
                type="submit"
                disabled={saving}
                className="w-full flex items-center justify-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white py-2.5 rounded-xl text-sm font-medium transition-colors"
              >
                <Save className="w-4 h-4" />
                {saving ? 'Saving...' : saved ? 'Saved Successfully!' : `Save ${MONTHS[selectedMonth - 1]} Attendance`}
              </button>
            </form>
          )}

          {!selectedStudent && (
            <div className="flex flex-col items-center justify-center py-8 gap-2 text-slate-400">
              <CalendarCheck className="w-8 h-8 text-slate-200" />
              <p className="text-sm">Select a student to enter attendance</p>
            </div>
          )}
        </div>

        {/* Monthly overview */}
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-700">
              {MONTHS[selectedMonth - 1]} {selectedYear} Overview
            </h2>
            <p className="text-xs text-slate-400 mt-0.5">{allAttendance.length} records entered</p>
          </div>

          {allAttendance.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 gap-2">
              <CalendarCheck className="w-8 h-8 text-slate-200" />
              <p className="text-slate-400 text-sm">No attendance recorded for this month</p>
            </div>
          ) : (
            <div className="divide-y divide-slate-50 max-h-80 overflow-y-auto">
              {allAttendance.map(({ student: s, attendance: a }) => {
                const pct = ((a.days_present / a.total_days) * 100);
                return (
                  <div key={a.id} className="px-5 py-3.5 flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-slate-100 flex items-center justify-center flex-shrink-0">
                      <span className="text-slate-600 font-bold text-xs">
                        {s.name.split(' ').map((n: string) => n[0]).join('').slice(0, 2).toUpperCase()}
                      </span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-slate-800 text-sm font-medium truncate">{s.name}</p>
                      <div className="flex items-center gap-2 mt-1">
                        <div className="flex-1 bg-slate-100 rounded-full h-1.5">
                          <div
                            className={`h-1.5 rounded-full ${pct >= 75 ? 'bg-emerald-500' : pct >= 60 ? 'bg-amber-500' : 'bg-red-500'}`}
                            style={{ width: `${Math.min(pct, 100)}%` }}
                          />
                        </div>
                        <span className="text-xs text-slate-500 flex-shrink-0">{pct.toFixed(0)}%</span>
                      </div>
                    </div>
                    <div className="text-right flex-shrink-0">
                      <p className="text-slate-600 text-xs font-medium">{a.days_present}/{a.total_days}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
