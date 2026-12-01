import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import {
  BookOpen,
  CheckCircle2,
  ClipboardList,
  School,
  Sparkles,
  Users,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { GAME_CATALOG, type Assignment, type Classroom } from '../types/models';

interface TeacherDashboardData {
  stats: {
    total_classes: number;
    total_students: number;
    total_questions: number;
    total_assignments: number;
  };
  classes: Classroom[];
  assignments: Array<
    Assignment & {
      submission_count: number;
      avg_score: number;
    }
  >;
  student_progress: Array<{
    id: string;
    full_name: string;
    email: string;
    xp_points: number;
    level: number;
    sessions_completed: number;
    avg_score: number;
  }>;
}

export const TeacherDashboardPage: React.FC = () => {
  const { userProfile } = useAuth();
  const [data, setData] = useState<TeacherDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    apiRequest<TeacherDashboardData>('/api/dashboard/teacher')
      .then(setData)
      .catch((err) => setError(err instanceof Error ? err.message : 'Lỗi tải dữ liệu giáo viên.'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 bg-[#071529] border border-cyan-500/20 rounded-2xl" />
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#071529] border border-cyan-500/20 rounded-2xl" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-[#071529] border border-rose-500/40 rounded-2xl text-sm text-rose-300">
        {error || 'Không thể tải dữ liệu giảng dạy.'}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Glowing Cyan-Navy Welcome Banner matching reference */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B2244] via-[#081A36] to-[#06243B] border border-cyan-500/30 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_-14px_rgba(6,182,212,0.28)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/35 text-xs font-semibold text-cyan-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Học kỳ I · Năm học 2026 - 2027</span>
            </div>
            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Xin chào, {userProfile?.full_name || 'Giáo viên'}!
            </h2>
            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Hệ thống đã đồng bộ <strong className="text-white">{data.stats.total_students} học sinh</strong> trên{' '}
              <strong className="text-white">{data.stats.total_classes} lớp Khối 7</strong> cùng{' '}
              <span className="font-mono font-bold text-cyan-300">{data.stats.total_questions} câu hỏi</span> chuẩn GDPT 2018.
            </p>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 min-w-[210px]">
            <Link
              to="/teacher/ai-generator"
              className="flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-sm font-bold rounded-xl shadow-lg shadow-emerald-500/25 transition-all whitespace-nowrap"
            >
              <Sparkles className="w-4 h-4" />
              <span>AI Sinh câu hỏi ngay</span>
            </Link>
            <Link
              to="/teacher/assignments"
              className="flex items-center justify-center gap-2 px-5 py-3 bg-[#071A32]/90 hover:bg-[#0C2545] border border-cyan-500/35 text-cyan-200 text-sm font-semibold rounded-xl transition-colors whitespace-nowrap"
            >
              <ClipboardList className="w-4 h-4 text-cyan-400" />
              <span>Giao bài tập mới</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4-column Compact Single-Row KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-cyan-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Tổng học sinh
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_students}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              Trong {data.stats.total_classes} lớp học
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/35 text-cyan-400 flex items-center justify-center shrink-0">
            <Users className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-emerald-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Lớp phụ trách
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_classes}
            </div>
            <div className="text-[11px] text-emerald-400 font-medium mt-1 truncate">
              ↑ Khối 7 · GDPT 2018
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
            <School className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-purple-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Kho câu hỏi
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_questions}
            </div>
            <Link
              to="/teacher/questions"
              className="text-[11px] font-medium text-cyan-400 hover:text-cyan-300 mt-1 inline-block truncate"
            >
              Mở kho câu hỏi →
            </Link>
          </div>
          <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-400/35 text-purple-400 flex items-center justify-center shrink-0">
            <BookOpen className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-amber-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Bài đã giao
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.stats.total_assignments}
            </div>
            <div className="text-[11px] text-amber-400 font-medium mt-1 truncate">
              Đủ 8 trò chơi
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>
      </section>

      {/* Student XP Chart + Class List */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-7 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-cyan-500/15">
            <div>
              <h3 className="text-base font-bold text-white">So sánh điểm XP học sinh</h3>
              <p className="text-xs text-slate-400 mt-0.5">
                Phản ánh mức độ tích cực luyện tập trên hệ thống
              </p>
            </div>
            <Users className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="h-64 pt-5">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data.student_progress.map((st) => ({
                  name: st.full_name.split(' ').slice(-2).join(' '),
                  xp: st.xp_points,
                }))}
                margin={{ top: 8, right: 12, left: -12, bottom: 8 }}
              >
                <CartesianGrid strokeDasharray="3 3" stroke="#102C4B" vertical={false} />
                <XAxis dataKey="name" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                <Tooltip
                  formatter={(v) => [`${v} XP`, 'Tổng XP']}
                  contentStyle={{
                    backgroundColor: '#051022',
                    borderRadius: '10px',
                    border: '1px solid rgba(34,211,238,0.3)',
                    color: '#f1f5f9',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="xp" fill="#22d3ee" radius={[6, 6, 0, 0]} maxBarSize={42} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-5 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
          <div className="flex items-center justify-between pb-4 border-b border-cyan-500/15">
            <h3 className="text-base font-bold text-white">Danh sách lớp học của bạn</h3>
            <BookOpen className="w-5 h-5 text-cyan-400" />
          </div>
          <div className="divide-y divide-cyan-500/10 mt-2">
            {data.classes.map((cls) => (
              <div key={cls.id} className="py-4 flex items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-white">{cls.name}</p>
                  <p className="text-xs text-slate-400 mt-0.5">
                    {cls.school_name} · Năm học {cls.academic_year}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-lg bg-cyan-500/10 border border-cyan-400/30 font-mono tabular-nums text-xs font-bold text-cyan-300">
                  {cls.student_count} HS
                </span>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Assignments Summary Table */}
      <section className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="text-base font-bold text-white">Thống kê bài tập đã giao</h3>
          <Link to="/teacher/assignments" className="text-xs font-semibold text-cyan-400 hover:underline">
            Quản lý bài tập
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-cyan-500/15 text-[11px] font-bold uppercase tracking-wider text-cyan-400/90">
                <th className="py-3 pr-4">Tên bài tập</th>
                <th className="py-3 px-4">Lớp</th>
                <th className="py-3 px-4">Trò chơi</th>
                <th className="py-3 px-4 text-right">Lượt nộp</th>
                <th className="py-3 px-4 text-right">Điểm TB</th>
                <th className="py-3 pl-4 text-right">Hạn nộp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-cyan-500/10">
              {data.assignments.map((asg) => {
                const gameMeta = GAME_CATALOG.find((g) => g.type === asg.game_type);
                return (
                  <tr key={asg.id} className="hover:bg-cyan-500/5 transition-colors">
                    <td className="py-3 pr-4 font-medium text-slate-100">{asg.title}</td>
                    <td className="py-3 px-4 text-slate-300">{asg.class_name}</td>
                    <td className="py-3 px-4 text-slate-300">{gameMeta?.title || asg.game_type}</td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-200">
                      {asg.submission_count}
                    </td>
                    <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-cyan-400">
                      {asg.avg_score} XP
                    </td>
                    <td className="py-3 pl-4 text-right font-mono tabular-nums text-slate-400">
                      {new Date(asg.deadline).toLocaleDateString('vi-VN')}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
};
