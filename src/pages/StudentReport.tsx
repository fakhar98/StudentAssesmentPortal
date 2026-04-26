import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import type { Student, AiAssessment, Subject } from '../types/database';
import {
  Brain, ChevronDown, TrendingUp, TrendingDown, AlertTriangle,
  Award, CheckCircle, XCircle, Lightbulb, BarChart3, User, Sparkles,
} from 'lucide-react';

interface StudentReportProps {
  initialStudentId?: string;
}

interface SubjectScore {
  name: string;
  code: string;
  score: number;
  max: number;
  pct: number;
}

function RiskBadge({ level }: { level: string | null }) {
  const styles: Record<string, string> = {
    'Low': 'bg-emerald-100 text-emerald-700 border-emerald-200',
    'Medium': 'bg-amber-100 text-amber-700 border-amber-200',
    'High': 'bg-orange-100 text-orange-700 border-orange-200',
    'Critical': 'bg-red-100 text-red-700 border-red-200',
  };
  return (
    <span className={`px-3 py-1 rounded-full text-xs font-semibold border ${styles[level ?? 'Low'] ?? 'bg-slate-100 text-slate-600'}`}>
      Risk: {level ?? 'Low'}
    </span>
  );
}

function CategoryBadge({ cat }: { cat: string | null }) {
  const styles: Record<string, string> = {
    'Excellent': 'bg-emerald-500',
    'Good': 'bg-blue-500',
    'Average': 'bg-amber-500',
    'Below Average': 'bg-orange-500',
    'Poor': 'bg-red-500',
  };
  const color = Object.entries(styles).find(([k]) => cat?.startsWith(k))?.[1] ?? 'bg-slate-400';
  return (
    <span className={`px-3 py-1.5 rounded-xl text-xs font-bold text-white ${color}`}>
      {cat}
    </span>
  );
}

function ScoreCircle({ score }: { score: number }) {
  const r = 44;
  const circ = 2 * Math.PI * r;
  const fill = (score / 100) * circ;
  const color = score >= 75 ? '#10b981' : score >= 50 ? '#3b82f6' : score >= 35 ? '#f59e0b' : '#ef4444';
  return (
    <div className="relative inline-flex items-center justify-center">
      <svg width="120" height="120" className="-rotate-90">
        <circle cx="60" cy="60" r={r} stroke="#f1f5f9" strokeWidth="8" fill="none" />
        <circle
          cx="60" cy="60" r={r}
          stroke={color}
          strokeWidth="8"
          fill="none"
          strokeDasharray={`${fill} ${circ}`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dasharray 0.8s ease' }}
        />
      </svg>
      <div className="absolute text-center">
        <p className="text-2xl font-bold text-slate-800">{score.toFixed(0)}</p>
        <p className="text-xs text-slate-400">/ 100</p>
      </div>
    </div>
  );
}

function SubjectBar({ sub }: { sub: SubjectScore }) {
  const color = sub.pct >= 75 ? 'bg-emerald-500' : sub.pct >= 50 ? 'bg-blue-500' : sub.pct >= 35 ? 'bg-amber-500' : 'bg-red-500';
  return (
    <div className="flex items-center gap-3">
      <div className="w-20 text-xs text-slate-500 text-right flex-shrink-0">{sub.code}</div>
      <div className="flex-1 bg-slate-100 rounded-full h-2.5 overflow-hidden">
        <div
          className={`h-2.5 rounded-full transition-all duration-700 ${color}`}
          style={{ width: `${sub.pct}%` }}
        />
      </div>
      <div className="w-14 text-xs text-slate-600 font-medium flex-shrink-0">
        {sub.score}/{sub.max} <span className="text-slate-400">({sub.pct.toFixed(0)}%)</span>
      </div>
    </div>
  );
}

export default function StudentReport({ initialStudentId }: StudentReportProps) {
  const [students, setStudents] = useState<Student[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedStudent, setSelectedStudent] = useState(initialStudentId ?? '');
  const [assessment, setAssessment] = useState<AiAssessment | null>(null);
  const [subjectScores, setSubjectScores] = useState<SubjectScore[]>([]);
  const [generating, setGenerating] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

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
    if (selectedStudent) loadAssessment();
  }, [selectedStudent]);

  async function loadAssessment() {
    const { data } = await supabase
      .from('ai_assessments')
      .select('*')
      .eq('student_id', selectedStudent)
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();
    setAssessment(data);
    if (data?.subject_scores) buildSubjectScores(data.subject_scores as Record<string, number>);
  }

  function buildSubjectScores(scores: Record<string, number>) {
    const rows: SubjectScore[] = subjects
      .map(sub => ({
        name: sub.name,
        code: sub.code,
        score: scores[sub.id] ?? 0,
        max: sub.max_marks,
        pct: scores[sub.id] ? (scores[sub.id] / sub.max_marks) * 100 : 0,
      }))
      .filter(s => s.score > 0);
    setSubjectScores(rows);
  }

  async function generateAssessment() {
    if (!selectedStudent) return;
    setGenerating(true);
    setError('');

    try {
      const supabaseUrl = import.meta.env.VITE_SUPABASE_URL as string;
      const anonKey = import.meta.env.VITE_SUPABASE_ANON_KEY as string;
      const { data: { session } } = await supabase.auth.getSession();

      const response = await fetch(`${supabaseUrl}/functions/v1/assess-student`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${session?.access_token ?? anonKey}`,
          'apikey': anonKey,
        },
        body: JSON.stringify({ student_id: selectedStudent }),
      });

      if (!response.ok) {
        const body = await response.json().catch(() => ({}));
        throw new Error(body.error ?? 'Assessment generation failed');
      }

      await loadAssessment();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate assessment');
    }

    setGenerating(false);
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
    <div className="max-w-5xl space-y-5">
      {/* Student selector */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
        <div className="flex flex-col sm:flex-row gap-4 sm:items-end">
          <div className="flex-1">
            <label className="block text-xs font-medium text-slate-500 mb-1.5">Select Student</label>
            <div className="relative">
              <select
                value={selectedStudent}
                onChange={e => { setSelectedStudent(e.target.value); setAssessment(null); setSubjectScores([]); }}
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
          {selectedStudent && (
            <button
              onClick={generateAssessment}
              disabled={generating}
              className="flex items-center gap-2 bg-blue-500 hover:bg-blue-600 disabled:opacity-60 text-white px-5 py-2.5 rounded-xl text-sm font-semibold transition-all shadow-sm hover:shadow-md whitespace-nowrap"
            >
              {generating ? (
                <>
                  <div className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                  Analyzing...
                </>
              ) : (
                <>
                  <Sparkles className="w-4 h-4" />
                  {assessment ? 'Re-generate Assessment' : 'Generate AI Assessment'}
                </>
              )}
            </button>
          )}
        </div>

        {error && (
          <div className="mt-3 bg-red-50 border border-red-100 rounded-xl p-3 text-red-600 text-xs">
            {error}
          </div>
        )}
      </div>

      {!selectedStudent && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-14 h-14 bg-blue-50 rounded-2xl flex items-center justify-center">
            <Brain className="w-7 h-7 text-blue-400" />
          </div>
          <p className="text-slate-600 font-medium">AI-Powered Student Assessment</p>
          <p className="text-slate-400 text-sm text-center max-w-sm">
            Select a student to generate a comprehensive AI assessment based on their marks and attendance.
          </p>
        </div>
      )}

      {selectedStudent && !assessment && !generating && (
        <div className="bg-white rounded-2xl border border-slate-100 shadow-sm flex flex-col items-center justify-center py-16 gap-3">
          <div className="w-14 h-14 bg-slate-100 rounded-2xl flex items-center justify-center">
            <BarChart3 className="w-7 h-7 text-slate-400" />
          </div>
          <p className="text-slate-600 font-medium">No Assessment Yet</p>
          <p className="text-slate-400 text-sm">
            Click "Generate AI Assessment" to analyze {student?.name}'s performance.
          </p>
        </div>
      )}

      {assessment && student && (
        <div className="space-y-5">
          {/* Header card */}
          <div className="bg-gradient-to-br from-slate-800 to-slate-900 rounded-2xl p-6 text-white">
            <div className="flex flex-col sm:flex-row gap-5 sm:items-start">
              <div className="w-14 h-14 bg-white/10 rounded-2xl flex items-center justify-center flex-shrink-0">
                <User className="w-7 h-7 text-white/80" />
              </div>
              <div className="flex-1">
                <div className="flex flex-wrap items-center gap-3 mb-1">
                  <h2 className="text-xl font-bold">{student.name}</h2>
                  {assessment.performance_category && (
                    <CategoryBadge cat={assessment.performance_category} />
                  )}
                </div>
                <p className="text-slate-400 text-sm">
                  Class {student.class} - Section {student.section} &middot; Roll #{student.roll_number}
                </p>
                <div className="flex flex-wrap gap-2 mt-3">
                  <RiskBadge level={assessment.risk_level} />
                  <span className="px-3 py-1 rounded-full bg-white/10 text-xs text-slate-300">
                    Assessed {new Date(assessment.created_at).toLocaleDateString('en-IN', { day: 'numeric', month: 'short', year: 'numeric' })}
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-center gap-1 flex-shrink-0">
                <ScoreCircle score={assessment.overall_score ?? 0} />
                <p className="text-xs text-slate-400">Overall Score</p>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 mt-5">
              <div className="bg-white/5 rounded-xl p-3.5">
                <p className="text-slate-400 text-xs mb-1">Academic Score</p>
                <p className="text-white text-xl font-bold">{assessment.overall_score?.toFixed(1) ?? '--'}%</p>
              </div>
              <div className="bg-white/5 rounded-xl p-3.5">
                <p className="text-slate-400 text-xs mb-1">Attendance</p>
                <p className={`text-xl font-bold ${
                  (assessment.attendance_percentage ?? 0) >= 75 ? 'text-emerald-400' :
                  (assessment.attendance_percentage ?? 0) >= 60 ? 'text-amber-400' : 'text-red-400'
                }`}>
                  {assessment.attendance_percentage?.toFixed(1) ?? '--'}%
                </p>
              </div>
              <div className="bg-white/5 rounded-xl p-3.5">
                <p className="text-slate-400 text-xs mb-1">Subjects Assessed</p>
                <p className="text-white text-xl font-bold">{subjectScores.length}</p>
              </div>
            </div>
          </div>

          {/* Assessment text */}
          {assessment.assessment_text && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Brain className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-800">AI Assessment Report</h3>
              </div>
              <div className="text-slate-600 text-sm leading-relaxed whitespace-pre-line bg-slate-50 rounded-xl p-4 border border-slate-100">
                {assessment.assessment_text}
              </div>
            </div>
          )}

          {/* Subject performance */}
          {subjectScores.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-6">
              <div className="flex items-center gap-2 mb-5">
                <div className="w-8 h-8 bg-amber-100 rounded-lg flex items-center justify-center">
                  <BarChart3 className="w-4 h-4 text-amber-600" />
                </div>
                <h3 className="font-semibold text-slate-800">Subject-wise Performance</h3>
              </div>
              <div className="space-y-3.5">
                {subjectScores.sort((a, b) => b.pct - a.pct).map(sub => (
                  <SubjectBar key={sub.code} sub={sub} />
                ))}
              </div>
              <div className="flex items-center gap-4 mt-4 pt-4 border-t border-slate-100 flex-wrap text-xs text-slate-500">
                {[['bg-emerald-500', '>=75% Good'], ['bg-blue-500', '50-74% Average'], ['bg-amber-500', '35-49% Weak'], ['bg-red-500', '<35% Critical']].map(([c, l]) => (
                  <div key={l} className="flex items-center gap-1.5">
                    <div className={`w-3 h-2 rounded-full ${c}`} />
                    <span>{l}</span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Strengths & Weaknesses */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {assessment.strengths && assessment.strengths.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-emerald-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-4 h-4 text-emerald-600" />
                  </div>
                  <h3 className="font-semibold text-slate-800">Strengths</h3>
                </div>
                <ul className="space-y-2.5">
                  {assessment.strengths.map((s, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <CheckCircle className="w-4 h-4 text-emerald-500 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-600 text-sm">{s}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}

            {assessment.weaknesses && assessment.weaknesses.length > 0 && (
              <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
                <div className="flex items-center gap-2 mb-4">
                  <div className="w-8 h-8 bg-red-100 rounded-lg flex items-center justify-center">
                    <TrendingDown className="w-4 h-4 text-red-500" />
                  </div>
                  <h3 className="font-semibold text-slate-800">Areas for Improvement</h3>
                </div>
                <ul className="space-y-2.5">
                  {assessment.weaknesses.map((w, i) => (
                    <li key={i} className="flex items-start gap-2.5">
                      <XCircle className="w-4 h-4 text-red-400 flex-shrink-0 mt-0.5" />
                      <span className="text-slate-600 text-sm">{w}</span>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>

          {/* Recommendations */}
          {assessment.recommendations && assessment.recommendations.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-100 shadow-sm p-5">
              <div className="flex items-center gap-2 mb-4">
                <div className="w-8 h-8 bg-blue-100 rounded-lg flex items-center justify-center">
                  <Lightbulb className="w-4 h-4 text-blue-600" />
                </div>
                <h3 className="font-semibold text-slate-800">Personalized Recommendations</h3>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {assessment.recommendations.map((r, i) => (
                  <div key={i} className="flex items-start gap-3 bg-blue-50 rounded-xl p-3.5 border border-blue-100">
                    <div className="w-6 h-6 bg-blue-500 rounded-lg flex items-center justify-center flex-shrink-0 mt-0.5">
                      <span className="text-white text-xs font-bold">{i + 1}</span>
                    </div>
                    <p className="text-slate-700 text-sm">{r}</p>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Alert for high risk */}
          {(assessment.risk_level === 'High' || assessment.risk_level === 'Critical') && (
            <div className="bg-red-50 border border-red-200 rounded-2xl p-5 flex items-start gap-3">
              <AlertTriangle className="w-5 h-5 text-red-500 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-red-700 text-sm">Immediate Attention Required</p>
                <p className="text-red-600 text-sm mt-1">
                  This student is at {assessment.risk_level?.toLowerCase()} risk. Immediate intervention by parents, teachers, and counselors is strongly recommended to prevent academic failure.
                </p>
              </div>
            </div>
          )}

          {assessment.performance_category === 'Excellent' && (
            <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-5 flex items-start gap-3">
              <Award className="w-5 h-5 text-emerald-600 flex-shrink-0 mt-0.5" />
              <div>
                <p className="font-semibold text-emerald-700 text-sm">Outstanding Performance</p>
                <p className="text-emerald-600 text-sm mt-1">
                  {student.name} demonstrates exceptional academic performance. Consider recommending advanced courses or competitive examinations to further challenge their capabilities.
                </p>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
