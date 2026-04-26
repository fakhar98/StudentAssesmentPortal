import "jsr:@supabase/functions-js/edge-runtime.d.ts";
import { createClient } from "npm:@supabase/supabase-js@2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "GET, POST, PUT, DELETE, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, Authorization, X-Client-Info, Apikey",
};

interface SubjectStat {
  subject_id: string;
  subject_name: string;
  subject_code: string;
  max_marks: number;
  avg_score: number;
  percentage: number;
  exam_count: number;
}

function getPerformanceCategory(pct: number): string {
  if (pct >= 85) return "Excellent";
  if (pct >= 70) return "Good";
  if (pct >= 55) return "Average";
  if (pct >= 40) return "Below Average";
  return "Poor - Needs Immediate Attention";
}

function getRiskLevel(academicPct: number, attendancePct: number): string {
  if (academicPct < 35 || attendancePct < 60) return "Critical";
  if (academicPct < 50 || attendancePct < 75) return "High";
  if (academicPct < 60 || attendancePct < 80) return "Medium";
  return "Low";
}

function buildAssessmentText(
  studentName: string,
  overallPct: number,
  attendancePct: number | null,
  category: string,
  subjectStats: SubjectStat[],
  strengths: string[],
  weaknesses: string[],
): string {
  const lines: string[] = [];

  lines.push(`STUDENT PERFORMANCE ASSESSMENT REPORT`);
  lines.push(`======================================`);
  lines.push(`Student: ${studentName}`);
  lines.push(`Generated: ${new Date().toLocaleDateString("en-IN", { day: "numeric", month: "long", year: "numeric" })}`);
  lines.push(``);

  lines.push(`EXECUTIVE SUMMARY`);
  lines.push(`-----------------`);

  const summaryMap: Record<string, string> = {
    "Excellent": `${studentName} demonstrates outstanding academic performance with an overall score of ${overallPct.toFixed(1)}%. This student exhibits strong mastery across subjects and serves as a model student. Their consistent performance indicates excellent study habits, deep subject understanding, and strong analytical skills.`,
    "Good": `${studentName} shows commendable academic performance with an overall score of ${overallPct.toFixed(1)}%. The student has a solid grasp of most subjects with room for targeted improvement. With focused effort in weaker areas, this student has significant potential to achieve excellence.`,
    "Average": `${studentName} achieves a moderate performance level with an overall score of ${overallPct.toFixed(1)}%. While the student demonstrates understanding in certain areas, there are clear opportunities for academic growth. Consistent study habits and targeted assistance in weaker subjects can significantly improve outcomes.`,
    "Below Average": `${studentName} is performing below expected academic standards with an overall score of ${overallPct.toFixed(1)}%. The student requires additional support and structured intervention to improve academic performance. Early engagement with teachers and focused study plans are essential.`,
    "Poor - Needs Immediate Attention": `${studentName} is at serious academic risk with an overall score of ${overallPct.toFixed(1)}%. Immediate intervention is strongly recommended. This student requires intensive support from teachers, counselors, and parents to prevent academic failure. A personalized improvement plan should be developed urgently.`,
  };

  const summaryKey = Object.keys(summaryMap).find((k) => category.startsWith(k)) ?? "Average";
  lines.push(summaryMap[summaryKey]);
  lines.push(``);

  lines.push(`ATTENDANCE ANALYSIS`);
  lines.push(`-------------------`);
  if (attendancePct === null) {
    lines.push(`No attendance records found for this student. Recording attendance is critical for comprehensive assessment.`);
  } else if (attendancePct >= 90) {
    lines.push(`Excellent attendance of ${attendancePct.toFixed(1)}%. ${studentName} demonstrates exceptional commitment to their education through near-perfect attendance. This dedication is a strong positive indicator of academic success.`);
  } else if (attendancePct >= 75) {
    lines.push(`Satisfactory attendance of ${attendancePct.toFixed(1)}%. ${studentName} meets the minimum attendance threshold. Improving attendance further could positively impact academic performance and ensure no learning gaps.`);
  } else if (attendancePct >= 60) {
    lines.push(`Concerning attendance of ${attendancePct.toFixed(1)}%. ${studentName}'s attendance is below the recommended 75% threshold. This pattern is likely contributing to academic gaps and must be addressed immediately with parental involvement.`);
  } else {
    lines.push(`Critical attendance deficit of ${attendancePct.toFixed(1)}%. ${studentName}'s attendance is severely below acceptable levels. This student is at high risk of missing foundational concepts. Immediate intervention involving parents, school administration, and counselors is mandatory.`);
  }
  lines.push(``);

  lines.push(`ACADEMIC PERFORMANCE ANALYSIS`);
  lines.push(`-----------------------------`);

  if (subjectStats.length === 0) {
    lines.push(`No marks records found. Please enter marks to generate a detailed academic analysis.`);
  } else {
    const topSubjects = subjectStats.filter((s) => s.percentage >= 70).sort((a, b) => b.percentage - a.percentage);
    const weakSubjects = subjectStats.filter((s) => s.percentage < 50).sort((a, b) => a.percentage - b.percentage);
    const avgSubjects = subjectStats.filter((s) => s.percentage >= 50 && s.percentage < 70);

    if (topSubjects.length > 0) {
      lines.push(`Strong subjects (≥70%): ${topSubjects.map((s) => `${s.subject_name} (${s.percentage.toFixed(0)}%)`).join(", ")}.`);
    }
    if (avgSubjects.length > 0) {
      lines.push(`Moderate subjects (50-70%): ${avgSubjects.map((s) => `${s.subject_name} (${s.percentage.toFixed(0)}%)`).join(", ")}.`);
    }
    if (weakSubjects.length > 0) {
      lines.push(`Weak subjects (<50%): ${weakSubjects.map((s) => `${s.subject_name} (${s.percentage.toFixed(0)}%)`).join(", ")}. Immediate remediation required.`);
    }

    lines.push(``);

    const avgExams = subjectStats.reduce((sum, s) => sum + s.exam_count, 0) / subjectStats.length;
    lines.push(`Assessment based on ${subjectStats.length} subject(s) with an average of ${avgExams.toFixed(1)} exam(s) per subject.`);
  }

  lines.push(``);

  if (strengths.length > 0) {
    lines.push(`KEY STRENGTHS`);
    lines.push(`------------`);
    strengths.forEach((s, i) => lines.push(`${i + 1}. ${s}`));
    lines.push(``);
  }

  if (weaknesses.length > 0) {
    lines.push(`AREAS REQUIRING IMPROVEMENT`);
    lines.push(`---------------------------`);
    weaknesses.forEach((w, i) => lines.push(`${i + 1}. ${w}`));
    lines.push(``);
  }

  lines.push(`ACADEMIC RISK CLASSIFICATION`);
  lines.push(`----------------------------`);
  const risk = getRiskLevel(overallPct, attendancePct ?? 100);
  const riskDesc: Record<string, string> = {
    "Low": "Student is on a positive academic trajectory with minimal risk of failure.",
    "Medium": "Student shows some areas of concern that require monitoring and moderate intervention.",
    "High": "Student is at significant risk of academic underperformance. Structured support is needed.",
    "Critical": "Student faces critical academic risk. Immediate multi-stakeholder intervention is essential.",
  };
  lines.push(`Risk Level: ${risk}`);
  lines.push(riskDesc[risk]);

  return lines.join("\n");
}

function generateStrengths(
  overallPct: number,
  attendancePct: number | null,
  subjectStats: SubjectStat[],
): string[] {
  const strengths: string[] = [];

  if (overallPct >= 75) strengths.push("Strong overall academic performance demonstrating consistent effort and understanding");
  if (overallPct >= 85) strengths.push("Exceptional command over subject matter, achieving distinction-level scores");

  if (attendancePct !== null && attendancePct >= 90) strengths.push("Outstanding attendance record showing high dedication and commitment to learning");
  else if (attendancePct !== null && attendancePct >= 75) strengths.push("Maintains satisfactory attendance meeting academic requirements");

  const topSubs = subjectStats.filter((s) => s.percentage >= 75);
  if (topSubs.length > 0) {
    strengths.push(`Demonstrates strong proficiency in ${topSubs.map((s) => s.subject_name).join(" and ")}`);
  }

  const perfectSubs = subjectStats.filter((s) => s.percentage >= 90);
  if (perfectSubs.length > 0) {
    strengths.push(`Near-mastery level performance in ${perfectSubs.map((s) => s.subject_name).join(" and ")}`);
  }

  if (subjectStats.length >= 4) {
    const consistent = subjectStats.filter((s) => s.percentage >= 55).length;
    if (consistent >= Math.floor(subjectStats.length * 0.75)) {
      strengths.push("Demonstrates consistent performance across multiple subjects without major gaps");
    }
  }

  if (strengths.length === 0) {
    if (attendancePct !== null && attendancePct >= 60) {
      strengths.push("Shows commitment to attending classes despite academic challenges");
    }
    const bestSub = subjectStats.sort((a, b) => b.percentage - a.percentage)[0];
    if (bestSub && bestSub.percentage >= 40) {
      strengths.push(`Shows relative strength in ${bestSub.subject_name} which can serve as a foundation for improvement`);
    }
  }

  return strengths.slice(0, 5);
}

function generateWeaknesses(
  overallPct: number,
  attendancePct: number | null,
  subjectStats: SubjectStat[],
): string[] {
  const weaknesses: string[] = [];

  if (attendancePct !== null && attendancePct < 75) {
    weaknesses.push(`Attendance rate of ${attendancePct.toFixed(1)}% is below the 75% minimum threshold, causing significant learning gaps`);
  }
  if (attendancePct !== null && attendancePct < 60) {
    weaknesses.push("Critically low attendance is resulting in missed instruction that cannot be self-compensated");
  }

  const failingSubs = subjectStats.filter((s) => s.percentage < 35);
  if (failingSubs.length > 0) {
    weaknesses.push(`Failing or near-failing performance in ${failingSubs.map((s) => s.subject_name).join(", ")} requires urgent remediation`);
  }

  const weakSubs = subjectStats.filter((s) => s.percentage >= 35 && s.percentage < 50);
  if (weakSubs.length > 0) {
    weaknesses.push(`Below-average scores in ${weakSubs.map((s) => s.subject_name).join(", ")} indicate foundational gaps needing structured support`);
  }

  if (overallPct < 40) weaknesses.push("Overall academic performance is significantly below grade-level expectations");
  else if (overallPct < 55) weaknesses.push("Academic performance falls below the expected standard for this class level");

  if (subjectStats.length >= 3) {
    const scores = subjectStats.map((s) => s.percentage);
    const maxPct = Math.max(...scores);
    const minPct = Math.min(...scores);
    if (maxPct - minPct > 40) {
      weaknesses.push("High variance in subject scores indicates uneven study focus and inconsistent preparation strategies");
    }
  }

  return weaknesses.slice(0, 5);
}

function generateRecommendations(
  overallPct: number,
  attendancePct: number | null,
  subjectStats: SubjectStat[],
  category: string,
): string[] {
  const recs: string[] = [];

  if (attendancePct !== null && attendancePct < 75) {
    recs.push("Prioritize attendance immediately — aim for 100% attendance for the next 2 months to recover missed content and establish consistency");
  }

  const failingSubs = subjectStats.filter((s) => s.percentage < 40);
  if (failingSubs.length > 0) {
    recs.push(`Enroll in remedial classes or seek one-on-one tutoring for ${failingSubs.map((s) => s.subject_name).join(", ")} to address foundational knowledge gaps`);
  }

  const weakSubs = subjectStats.filter((s) => s.percentage >= 40 && s.percentage < 60);
  if (weakSubs.length > 0) {
    recs.push(`Dedicate additional 30-45 minutes daily for practice in ${weakSubs.map((s) => s.subject_name).join(", ")} using past papers and concept summaries`);
  }

  if (category === "Excellent") {
    recs.push("Participate in olympiads, competitive exams (JEE/NEET/SAT), and academic clubs to further stretch intellectual capabilities");
    recs.push("Consider peer tutoring or mentoring programs to reinforce your own understanding while helping classmates");
  } else if (category === "Good") {
    recs.push("Focus on converting strong subject scores into excellence by reviewing errors in assessments and practicing application-level problems");
    recs.push("Create a structured revision timetable with spaced repetition to consolidate knowledge before final exams");
  } else if (category === "Average") {
    recs.push("Implement the Pomodoro technique (25-min focused study blocks) to improve concentration and cover syllabus systematically");
    recs.push("Schedule weekly review sessions with teachers for weak subjects and maintain an error notebook to track and revisit mistakes");
  } else {
    recs.push("Work with a counselor to create a personalized academic improvement plan with weekly milestones and progress checkpoints");
    recs.push("Break subjects into small daily achievable goals rather than attempting bulk study to build momentum and confidence");
  }

  const topSub = subjectStats.sort((a, b) => b.percentage - a.percentage)[0];
  if (topSub && overallPct < 70) {
    recs.push(`Leverage strength in ${topSub.subject_name} as motivation and use similar learning strategies to improve weaker subjects`);
  }

  if (overallPct >= 70) {
    recs.push("Maintain a healthy balance between academics and extracurricular activities to support holistic development and prevent burnout");
  }

  return recs.slice(0, 5);
}

Deno.serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response(null, { status: 200, headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL")!;
    const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!;
    const adminClient = createClient(supabaseUrl, serviceRoleKey);

    const { student_id } = await req.json();
    if (!student_id) {
      return new Response(JSON.stringify({ error: "student_id is required" }), {
        status: 400,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch student
    const { data: student, error: studentErr } = await adminClient
      .from("students")
      .select("*")
      .eq("id", student_id)
      .maybeSingle();

    if (studentErr || !student) {
      return new Response(JSON.stringify({ error: "Student not found" }), {
        status: 404,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    // Fetch marks with subject info
    const { data: marksData } = await adminClient
      .from("marks")
      .select("*, subjects(id, name, code, max_marks)")
      .eq("student_id", student_id);

    const marks = marksData ?? [];

    // Fetch attendance
    const { data: attendanceData } = await adminClient
      .from("attendance")
      .select("*")
      .eq("student_id", student_id);

    const attendance = attendanceData ?? [];

    // Calculate attendance percentage
    let attendancePct: number | null = null;
    if (attendance.length > 0) {
      const totalDays = attendance.reduce((sum: number, a: { total_days: number }) => sum + a.total_days, 0);
      const presentDays = attendance.reduce((sum: number, a: { days_present: number }) => sum + a.days_present, 0);
      attendancePct = totalDays > 0 ? (presentDays / totalDays) * 100 : null;
    }

    // Build subject stats
    const subjectMap = new Map<string, { name: string; code: string; max: number; scores: number[] }>();

    for (const m of marks) {
      const sub = (m as { subjects: { id: string; name: string; code: string; max_marks: number } }).subjects;
      if (!sub) continue;
      if (!subjectMap.has(sub.id)) {
        subjectMap.set(sub.id, { name: sub.name, code: sub.code, max: sub.max_marks, scores: [] });
      }
      subjectMap.get(sub.id)!.scores.push(Number((m as { marks_obtained: number }).marks_obtained));
    }

    const subjectStats: SubjectStat[] = Array.from(subjectMap.entries()).map(([id, data]) => {
      const avgScore = data.scores.reduce((a, b) => a + b, 0) / data.scores.length;
      return {
        subject_id: id,
        subject_name: data.name,
        subject_code: data.code,
        max_marks: data.max,
        avg_score: avgScore,
        percentage: (avgScore / data.max) * 100,
        exam_count: data.scores.length,
      };
    });

    // Calculate overall academic score (weighted average percentage)
    let overallPct = 0;
    if (subjectStats.length > 0) {
      const totalWeightedScore = subjectStats.reduce((sum, s) => sum + (s.avg_score / s.max_marks) * 100, 0);
      overallPct = totalWeightedScore / subjectStats.length;
    }

    const category = getPerformanceCategory(overallPct);
    const riskLevel = getRiskLevel(overallPct, attendancePct ?? 100);

    const strengths = generateStrengths(overallPct, attendancePct, subjectStats);
    const weaknesses = generateWeaknesses(overallPct, attendancePct, subjectStats);
    const recommendations = generateRecommendations(overallPct, attendancePct, subjectStats, category);
    const assessmentText = buildAssessmentText(
      student.name,
      overallPct,
      attendancePct,
      category,
      subjectStats,
      strengths,
      weaknesses,
    );

    // Build subject scores object (subject_id -> avg_score)
    const subjectScores: Record<string, number> = {};
    subjectStats.forEach((s) => {
      subjectScores[s.subject_id] = s.avg_score;
    });

    // Delete old assessment for this student and insert new
    await adminClient.from("ai_assessments").delete().eq("student_id", student_id);

    const { data: savedAssessment, error: saveErr } = await adminClient
      .from("ai_assessments")
      .insert({
        student_id,
        overall_score: overallPct,
        attendance_percentage: attendancePct,
        performance_category: category,
        assessment_text: assessmentText,
        strengths,
        weaknesses,
        recommendations,
        subject_scores: subjectScores,
        risk_level: riskLevel,
      })
      .select()
      .single();

    if (saveErr) {
      return new Response(JSON.stringify({ error: saveErr.message }), {
        status: 500,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      });
    }

    return new Response(JSON.stringify({ success: true, assessment: savedAssessment }), {
      status: 200,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  } catch (err) {
    return new Response(JSON.stringify({ error: err instanceof Error ? err.message : "Internal server error" }), {
      status: 500,
      headers: { ...corsHeaders, "Content-Type": "application/json" },
    });
  }
});
