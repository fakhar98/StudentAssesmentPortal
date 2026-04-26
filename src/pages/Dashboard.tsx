import { useEffect, useState } from 'react';
import { supabase } from '../lib/supabase';
import { Users, BookOpen, CalendarCheck, TrendingUp, AlertTriangle, Award, ChevronRight } from 'lucide-react';
import type { Student, AiAssessment } from '../types/database';

interface Stats {
  totalStudents: number;
  totalMarksEntries: number;
  totalAttendanceRecords: number;
  totalAssessments: number;
  riskStudents: number;
  excellentStudents: number;
}

interface RecentAssessment {
  student: Student;
  assessment: AiAssessment;
}

interface DashboardProps {
  onViewReport: (studentId: string) => void;
}

function StatCard({ icon: Icon, label, value, color }: {
  icon: React.ElementType;
  label: string;
  value: number;
  color: string;
}) {
  return (
    <div className="bg-white rounded-2xl p-6 border border-slate-100 shadow-sm">
      <div className={`inline-flex items-center justify-center w-11 h-11 rounded-xl mb-4 ${color}`}>
        <Icon className="w-5 h-5" />
      </div>
      <p className="text-3xl font-bold text-slate-800">{value}</p>
      <p className="text-slate-500 text-sm mt-1">{label}</p>
    </div>
  );
}

function PerformanceBadge({ category }: { category: string | null }) {
  const styles: Record<string, string> = {
    'Excellent': 'bg-emerald-100 text-emerald-700',
    'Good': 'bg-blue-100 text-blue-700',
    'Average': 'bg-amber-100 text-amber-700',
    'Below Average': 'bg-orange-100 text-orange-700',
    'Poor': 'bg-red-100 text-red-700',
  };
  const style = Object.entries(styles).find(([k]) => category?.startsWith(k))?.[1] ?? 'bg-slate-100 text-slate-600';
  return (
    <span className={`px-2.5 py-1 rounded-lg text-xs font-semibold ${style}`}>
      {category ?? 'N/A'}
    </span>
  );
}

export default function Dashboard({ onViewReport }: DashboardProps) {
  const [stats, setStats] = useState<Stats>({
    totalStudents: 0,
    totalMarksEntries: 0,
    totalAttendanceRecords: 0,
    totalAssessments: 0,
    riskStudents: 0,
    excellentStudents: 0,
  });
  const [recent, setRecent] = useState<RecentAssessment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function load() {
      const [studentsRes, marksRes, attendanceRes, assessmentsRes] = await Promise.all([
        supabase.from('students').select('*'),
        supabase.from('marks').select('id'),
        supabase.from('attendance').select('id'),
        supabase.from('ai_assessments').select('*').order('created_at', { ascending: false }).limit(5),
      ]);

      const assessments = assessmentsRes.data ?? [];
      const students = studentsRes.data ?? [];

      const riskStudents = assessments.filter(a => a.risk_level === 'High' || a.risk_level === 'Critical').length;
      const excellentStudents = assessments.filter(a => a.performance_category === 'Excellent').length;

      setStats({
        totalStudents: students.length,
        totalMarksEntries: marksRes.data?.length ?? 0,
        totalAttendanceRecords: attendanceRes.data?.length ?? 0,
        totalAssessments: assessments.length,
        riskStudents,
        excellentStudents,
      });

      const recentWithStudents = assessments.slice(0, 5).map(a => ({
        student: students.find(s => s.id === a.student_id) as Student,
        assessment: a as AiAssessment,
      })).filter(r => r.student);

      setRecent(recentWithStudents);
      setLoading(false);
    }
    load();
  }, []);

  if (loading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="w-8 h-8 border-2 border-blue-500 border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  return (
    <div className="space-y-6 max-w-7xl">
      {/* Stats grid */}
      <div className="grid grid-cols-2 lg:grid-cols-3 xl:grid-cols-6 gap-4">
        <StatCard icon={Users} label="Total Students" value={stats.totalStudents} color="bg-blue-100 text-blue-600" />
        <StatCard icon={BookOpen} label="Marks Records" value={stats.totalMarksEntries} color="bg-violet-100 text-violet-600" />
        <StatCard icon={CalendarCheck} label="Attendance Records" value={stats.totalAttendanceRecords} color="bg-teal-100 text-teal-600" />
        <StatCard icon={TrendingUp} label="AI Assessments" value={stats.totalAssessments} color="bg-amber-100 text-amber-600" />
        <StatCard icon={Award} label="Excellent Students" value={stats.excellentStudents} color="bg-emerald-100 text-emerald-600" />
        <StatCard icon={AlertTriangle} label="At-Risk Students" value={stats.riskStudents} color="bg-red-100 text-red-600" />
      </div>

      {/* Recent assessments */}
      <div className="bg-white rounded-2xl border border-slate-100 shadow-sm">
        <div className="px-6 py-4 border-b border-slate-100">
          <h2 className="font-semibold text-slate-800">Recent Assessments</h2>
          <p className="text-slate-500 text-xs mt-0.5">Latest AI-generated student evaluations</p>
        </div>
        {recent.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <TrendingUp className="w-10 h-10 text-slate-200 mx-auto mb-3" />
            <p className="text-slate-400 text-sm">No assessments yet. Generate your first assessment from the Assessments page.</p>
          </div>
        ) : (
          <div className="divide-y divide-slate-50">
            {recent.map(({ student, assessment }) => (
              <div key={assessment.id} className="px-6 py-4 flex items-center gap-4 hover:bg-slate-50 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-blue-50 flex items-center justify-center flex-shrink-0">
                  <span className="text-blue-600 font-bold text-sm">
                    {student.name.split(' ').map(n => n[0]).join('').slice(0, 2).toUpperCase()}
                  </span>
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-slate-800 font-medium text-sm truncate">{student.name}</p>
                  <p className="text-slate-400 text-xs">
                    Class {student.class}{student.section} &middot; Roll #{student.roll_number}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="text-right hidden sm:block">
                    <p className="text-slate-800 font-semibold text-sm">{assessment.overall_score?.toFixed(1) ?? '--'}%</p>
                    <p className="text-slate-400 text-xs">Overall</p>
                  </div>
                  <PerformanceBadge category={assessment.performance_category} />
                  <button
                    onClick={() => onViewReport(student.id)}
                    className="text-slate-300 hover:text-blue-500 transition-colors"
                  >
                    <ChevronRight className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Quick tips */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {[
          { title: 'Add Students', desc: 'Register new students with their roll numbers and class details.', color: 'border-blue-200 bg-blue-50', text: 'text-blue-700' },
          { title: 'Enter Marks & Attendance', desc: 'Record exam scores and monthly attendance for each student.', color: 'border-teal-200 bg-teal-50', text: 'text-teal-700' },
          { title: 'Generate AI Assessment', desc: 'Get detailed AI analysis of student performance with recommendations.', color: 'border-amber-200 bg-amber-50', text: 'text-amber-700' },
        ].map(tip => (
          <div key={tip.title} className={`rounded-2xl border p-5 ${tip.color}`}>
            <p className={`font-semibold text-sm ${tip.text}`}>{tip.title}</p>
            <p className={`text-xs mt-1 ${tip.text} opacity-80`}>{tip.desc}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
