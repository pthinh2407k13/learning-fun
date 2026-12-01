import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowRight,
  Award,
  BookOpenCheck,
  Calendar,
  CheckCircle2,
  Clock,
  Gamepad2,
  Sparkles,
  Trophy,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { GAME_CATALOG, type Assignment, type GameSession, type Profile } from '../types/models';

interface StudentDashboardData {
  profile: Profile;
  assignments: Assignment[];
  recent_sessions: GameSession[];
  subject_stats: Array<{
    subject_id: string;
    subject_name: string;
    code: string;
    color_code: string;
    answered: number;
    accuracy: number;
  }>;
}

export const StudentDashboardPage: React.FC = () => {
  const navigate = useNavigate();
  const [data, setData] = useState<StudentDashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    apiRequest<StudentDashboardData>('/api/dashboard/student')
      .then((res) => {
        if (active) setData(res);
      })
      .catch((err) => {
        if (active) setError(err instanceof Error ? err.message : 'Không thể tải dữ liệu.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return (
      <div className="space-y-6 animate-pulse">
        <div className="h-44 bg-[#071529] rounded-2xl border border-cyan-500/20" />
        <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-[#071529] rounded-2xl border border-cyan-500/20" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="p-6 bg-[#071529] border border-rose-500/40 rounded-2xl text-rose-300 text-sm">
        {error || 'Không thể hiển thị bảng điều khiển học sinh.'}
      </div>
    );
  }

  const completedAssignments = data.assignments.filter((a) => a.completed).length;
  const pendingAssignments = data.assignments.filter((a) => !a.completed);
  const nextLevelXp = data.profile.level * 180;
  const levelProgressPct = Math.min(100, Math.round(((data.profile.xp_points % 180) / 180) * 100));
  const avgSessionScore =
    data.recent_sessions.length > 0
      ? Math.round(
          data.recent_sessions.reduce((s, x) => s + x.total_score, 0) / data.recent_sessions.length
        )
      : 0;

  return (
    <div className="space-y-6">
      {/* Glowing Cyan-Navy Welcome Banner */}
      <section className="relative overflow-hidden bg-gradient-to-br from-[#0B2244] via-[#081A36] to-[#06243B] border border-cyan-500/30 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_-14px_rgba(6,182,212,0.28)]">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/35 text-xs font-semibold text-cyan-300">
              <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
              <span>Học kỳ I · Năm học 2026 - 2027</span>
            </div>

            <h2 className="text-2xl sm:text-4xl font-extrabold text-white tracking-tight">
              Xin chào, {data.profile.full_name}!
            </h2>

            <p className="text-sm sm:text-base text-slate-300 leading-relaxed">
              Bạn đang ở <strong className="text-white">Cấp độ {data.profile.level}</strong> với{' '}
              <span className="font-mono tabular-nums font-bold text-cyan-300">
                {data.profile.xp_points} XP
              </span>
              . Còn{' '}
              <span className="font-mono tabular-nums font-semibold text-emerald-400">
                {Math.max(0, nextLevelXp - data.profile.xp_points)} XP
              </span>{' '}
              nữa để thăng cấp tiếp theo và đang có{' '}
              <strong className="text-white">{pendingAssignments.length} bài tập</strong> chờ hoàn thành.
            </p>

            <div className="pt-1 max-w-md">
              <div className="h-2 bg-[#040D1C] rounded-full overflow-hidden border border-cyan-500/25">
                <div
                  className="h-full bg-gradient-to-r from-cyan-400 to-emerald-400 rounded-full transition-all"
                  style={{ width: `${levelProgressPct}%` }}
                />
              </div>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row lg:flex-col gap-3 shrink-0 min-w-[210px]">
            <Link
              to="/games"
              className="flex items-center justify-center gap-2 px-5 py-3 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-sm rounded-xl shadow-lg shadow-emerald-500/25 transition-all whitespace-nowrap"
            >
              <Gamepad2 className="w-4 h-4" />
              <span>Mở 8 Trò chơi ngay</span>
            </Link>
            <Link
              to="/leaderboard"
              className="flex items-center justify-center gap-2 px-5 py-3 bg-[#071A32]/90 hover:bg-[#0C2545] border border-cyan-500/35 text-cyan-200 font-semibold text-sm rounded-xl transition-colors whitespace-nowrap"
            >
              <Trophy className="w-4 h-4 text-cyan-400" />
              <span>Xem bảng xếp hạng</span>
            </Link>
          </div>
        </div>
      </section>

      {/* 4-Column Compact Single-Row KPI Cards */}
      <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-cyan-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Tổng điểm XP
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.profile.xp_points}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              Cấp độ {data.profile.level}
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/35 text-cyan-400 flex items-center justify-center shrink-0">
            <Zap className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-emerald-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Bài hoàn thành
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {completedAssignments} / {data.assignments.length}
            </div>
            <div className="text-[11px] text-emerald-400 font-medium mt-1 truncate">
              ↑ Còn {pendingAssignments.length} bài mở
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
            <CheckCircle2 className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-purple-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Số phiên chơi
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {data.recent_sessions.length}
            </div>
            <div className="text-[11px] text-slate-400 mt-1 truncate">
              Đã lưu chấm điểm
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-400/35 text-purple-400 flex items-center justify-center shrink-0">
            <BookOpenCheck className="w-4 h-4" />
          </div>
        </div>

        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 hover:border-amber-400/45 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5 transition-colors">
          <div className="min-w-0">
            <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
              Điểm TB phiên
            </div>
            <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
              {avgSessionScore} XP
            </div>
            <div className="text-[11px] text-amber-400 font-medium mt-1 truncate">
              Các lượt gần nhất
            </div>
          </div>
          <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
            <Award className="w-4 h-4" />
          </div>
        </div>
      </section>

      {/* Pending Assignments */}
      <section className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
        <div className="flex items-center justify-between pb-4 border-b border-cyan-500/15">
          <div>
            <h3 className="text-base font-bold text-white">Bài tập trò chơi được giao</h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Chọn một bài tập để bắt đầu phiên chấm điểm bảo mật
            </p>
          </div>
          <Link
            to="/student/assignments"
            className="text-xs font-semibold text-cyan-400 hover:text-cyan-300 whitespace-nowrap"
          >
            Xem tất cả
          </Link>
        </div>

        {data.assignments.length === 0 ? (
          <p className="py-10 text-center text-sm text-slate-400">
            Hiện chưa có bài tập nào được giao cho lớp của bạn.
          </p>
        ) : (
          <div className="divide-y divide-cyan-500/10 mt-2">
            {data.assignments.slice(0, 5).map((asg) => {
              const gameInfo = GAME_CATALOG.find((g) => g.type === asg.game_type);
              const dueDate = new Date(asg.deadline).toLocaleDateString('vi-VN');
              return (
                <div
                  key={asg.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="font-semibold text-sm text-slate-100 truncate">{asg.title}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 mt-1">
                      <span className="text-cyan-300 font-medium">{gameInfo?.title || asg.game_type}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{asg.question_count || 0} câu hỏi</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" /> Hạn {dueDate}
                      </span>
                      {asg.completed && (
                        <>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1 text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Cao nhất {asg.best_score} XP
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => navigate(`/play/${asg.game_type}?assignmentId=${asg.id}`)}
                    className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-bold bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white shadow-md shadow-emerald-500/15 transition-all whitespace-nowrap shrink-0"
                  >
                    <span>{asg.completed ? 'Chơi lại' : 'Làm bài'}</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Recent Sessions Table */}
      <section className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
        <h3 className="text-base font-bold text-white mb-4">Lịch sử phiên trò chơi gần đây</h3>
        {data.recent_sessions.length === 0 ? (
          <p className="text-sm text-slate-400 py-6 text-center">
            Chưa có phiên chơi nào. Hãy chọn một trò chơi để bắt đầu tích lũy XP!
          </p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-cyan-500/15 text-[11px] font-bold uppercase tracking-wider text-cyan-400/90">
                  <th className="py-3 pr-4">Bài tập / Chế độ</th>
                  <th className="py-3 px-4">Trò chơi</th>
                  <th className="py-3 px-4 text-right">Điểm XP</th>
                  <th className="py-3 px-4 text-right">Thời gian</th>
                  <th className="py-3 pl-4 text-right">Ngày chơi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-cyan-500/10">
                {data.recent_sessions.map((sess) => {
                  const gameInfo = GAME_CATALOG.find((g) => g.type === sess.game_type);
                  return (
                    <tr key={sess.id} className="hover:bg-cyan-500/5 transition-colors">
                      <td className="py-3 pr-4 font-medium text-slate-100">
                        {sess.assignment_title || 'Luyện tập tự do'}
                      </td>
                      <td className="py-3 px-4 text-slate-300">{gameInfo?.title || sess.game_type}</td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-cyan-400">
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Award className="w-3.5 h-3.5 text-amber-400" />
                          {sess.total_score} XP
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                        <span className="inline-flex items-center gap-1 justify-end">
                          <Clock className="w-3.5 h-3.5 text-slate-500" />
                          {sess.time_spent_seconds}s
                        </span>
                      </td>
                      <td className="py-3 pl-4 text-right font-mono tabular-nums text-slate-400">
                        {new Date(sess.created_at).toLocaleDateString('vi-VN')}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
};
