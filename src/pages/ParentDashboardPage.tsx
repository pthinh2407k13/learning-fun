import React, { useEffect, useState } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Award, Calendar, Clock, GraduationCap, Sparkles, Timer, Zap } from 'lucide-react';
import { apiRequest } from '../api/client';
import { GAME_CATALOG, type GameSession, type GameType, type Profile } from '../types/models';

interface ChildReport {
  relationship: string;
  profile: Profile;
  class_name: string;
  total_sessions: number;
  total_time_minutes: number;
  avg_score: number;
  recent_sessions: GameSession[];
  pending_assignments: Array<{
    id: string;
    title: string;
    game_type: GameType;
    deadline: string;
  }>;
}

export const ParentDashboardPage: React.FC = () => {
  const [children, setChildren] = useState<ChildReport[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ children: ChildReport[] }>('/api/dashboard/parent')
      .then((res) => setChildren(res.children))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="bg-[#071529] border border-cyan-500/20 rounded-2xl p-10 text-center text-sm text-slate-400">
        Đang tải báo cáo học tập của con...
      </div>
    );
  }

  if (children.length === 0) {
    return (
      <div className="bg-[#071529] border border-cyan-500/20 rounded-2xl p-10 text-center">
        <h2 className="text-lg font-bold text-white">Chưa có học sinh nào được liên kết</h2>
        <p className="text-sm text-slate-400 mt-2">
          Vui lòng liên hệ Quản trị viên nhà trường để liên kết tài khoản phụ huynh với hồ sơ học sinh Lớp 7.
        </p>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      {children.map((child) => {
        const chartData = [...child.recent_sessions]
          .reverse()
          .map((s, idx) => ({
            label: `Phiên ${idx + 1}`,
            score: s.total_score,
          }));

        return (
          <div key={child.profile.id} className="space-y-6">
            {/* Glowing Child Overview Hero */}
            <section className="bg-gradient-to-br from-[#0B2244] via-[#081A36] to-[#06243B] border border-cyan-500/30 rounded-2xl p-6 sm:p-8 shadow-[0_0_40px_-14px_rgba(6,182,212,0.25)] flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="space-y-2.5">
                <div className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/35 text-xs font-semibold text-cyan-300">
                  <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
                  <span>
                    {child.relationship} · {child.class_name} · Năm học 2026 - 2027
                  </span>
                </div>
                <div className="flex items-center gap-3.5 pt-1">
                  <div className="w-12 h-12 rounded-xl bg-gradient-to-br from-sky-400 to-cyan-500 text-white flex items-center justify-center shrink-0 shadow-lg shadow-cyan-500/25">
                    <GraduationCap className="w-6 h-6" />
                  </div>
                  <div>
                    <h2 className="text-2xl sm:text-3xl font-extrabold text-white">
                      {child.profile.full_name}
                    </h2>
                    <p className="text-sm text-slate-300 mt-0.5">
                      Cấp độ {child.profile.level} · Tổng tích lũy{' '}
                      <span className="font-mono font-bold text-cyan-300">
                        {child.profile.xp_points} XP
                      </span>
                    </p>
                  </div>
                </div>
              </div>
            </section>

            {/* 4-column Compact Single-Row KPI Strip */}
            <section className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
                    Tổng điểm XP
                  </div>
                  <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
                    {child.profile.xp_points}
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 truncate">Cấp độ {child.profile.level}</div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-cyan-500/10 border border-cyan-400/35 text-cyan-400 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
              </div>

              <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
                    Số phiên học
                  </div>
                  <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
                    {child.total_sessions}
                  </div>
                  <div className="text-[11px] text-emerald-400 font-medium mt-1 truncate">↑ Duy trì đều</div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-emerald-500/10 border border-emerald-400/35 text-emerald-400 flex items-center justify-center shrink-0">
                  <Award className="w-4 h-4" />
                </div>
              </div>

              <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
                    Điểm TB
                  </div>
                  <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
                    {child.avg_score} XP
                  </div>
                  <div className="text-[11px] text-slate-400 mt-1 truncate">Mỗi phiên chơi</div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-purple-500/15 border border-purple-400/35 text-purple-400 flex items-center justify-center shrink-0">
                  <GraduationCap className="w-4 h-4" />
                </div>
              </div>

              <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-xl p-3.5 sm:p-4 flex items-center justify-between gap-2.5">
                <div className="min-w-0">
                  <div className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-cyan-400 truncate">
                    Thời lượng
                  </div>
                  <div className="mt-1 text-xl sm:text-2xl font-extrabold font-mono tabular-nums text-white leading-tight">
                    {child.total_time_minutes}p
                  </div>
                  <div className="text-[11px] text-amber-400 font-medium mt-1 truncate">
                    {child.pending_assignments.length} bài chưa làm
                  </div>
                </div>
                <div className="w-9 h-9 rounded-lg bg-amber-500/10 border border-amber-400/35 text-amber-400 flex items-center justify-center shrink-0">
                  <Timer className="w-4 h-4" />
                </div>
              </div>
            </section>

            {/* Chart + Pending Deadlines */}
            <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-7 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
                <h3 className="text-base font-bold text-white pb-4 border-b border-cyan-500/15">
                  Biểu đồ tiến bộ điểm XP qua các phiên học
                </h3>
                <div className="h-60 pt-5">
                  <ResponsiveContainer width="100%" height="100%">
                    <AreaChart data={chartData} margin={{ top: 8, right: 12, left: -16, bottom: 4 }}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#102C4B" vertical={false} />
                      <XAxis dataKey="label" tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <YAxis tick={{ fontSize: 12, fill: '#94a3b8' }} axisLine={false} tickLine={false} />
                      <Tooltip
                        formatter={(v) => [`${v} XP`, 'Điểm đạt được']}
                        contentStyle={{
                          backgroundColor: '#051022',
                          borderRadius: '10px',
                          border: '1px solid rgba(34,211,238,0.3)',
                          color: '#f1f5f9',
                          fontSize: '12px',
                        }}
                      />
                      <Area
                        type="monotone"
                        dataKey="score"
                        stroke="#22d3ee"
                        fill="#0891b2"
                        fillOpacity={0.22}
                        strokeWidth={2.5}
                      />
                    </AreaChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="lg:col-span-5 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
                <h3 className="text-base font-bold text-white pb-4 border-b border-cyan-500/15">
                  Bài tập chưa hoàn thành ({child.pending_assignments.length})
                </h3>
                {child.pending_assignments.length === 0 ? (
                  <p className="py-10 text-center text-sm text-emerald-400 font-medium">
                    Tuyệt vời! Con đã hoàn thành toàn bộ bài tập được giao.
                  </p>
                ) : (
                  <div className="divide-y divide-cyan-500/10 mt-2">
                    {child.pending_assignments.map((asg) => {
                      const gameMeta = GAME_CATALOG.find((g) => g.type === asg.game_type);
                      return (
                        <div key={asg.id} className="py-3.5">
                          <p className="text-sm font-semibold text-slate-100">{asg.title}</p>
                          <div className="flex items-center gap-2 text-xs text-slate-400 mt-1">
                            <span>{gameMeta?.title}</span>
                            <span aria-hidden="true">·</span>
                            <span className="inline-flex items-center gap-1 text-amber-400 font-medium tabular-nums">
                              <Calendar className="w-3.5 h-3.5" />
                              Hạn {new Date(asg.deadline).toLocaleDateString('vi-VN')}
                            </span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </section>

            {/* Recent Session History */}
            <section className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl p-6">
              <h3 className="text-base font-bold text-white mb-4">
                Nhật ký luyện tập chi tiết của {child.profile.full_name}
              </h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-cyan-500/15 text-[11px] font-bold uppercase tracking-wider text-cyan-400/90">
                      <th className="py-3 pr-4">Nội dung</th>
                      <th className="py-3 px-4">Trò chơi</th>
                      <th className="py-3 px-4 text-right">Điểm đạt</th>
                      <th className="py-3 px-4 text-right">Thời gian</th>
                      <th className="py-3 pl-4 text-right">Ngày thực hiện</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cyan-500/10">
                    {child.recent_sessions.map((s) => {
                      const gameMeta = GAME_CATALOG.find((g) => g.type === s.game_type);
                      return (
                        <tr key={s.id} className="hover:bg-cyan-500/5 transition-colors">
                          <td className="py-3 pr-4 font-medium text-slate-100">
                            {s.assignment_title || 'Luyện tập tự do'}
                          </td>
                          <td className="py-3 px-4 text-slate-300">{gameMeta?.title || s.game_type}</td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-cyan-400">
                            <span className="inline-flex items-center gap-1 justify-end">
                              <Award className="w-3.5 h-3.5 text-amber-400" />
                              {s.total_score} XP
                            </span>
                          </td>
                          <td className="py-3 px-4 text-right font-mono tabular-nums text-slate-300">
                            <span className="inline-flex items-center gap-1 justify-end">
                              <Clock className="w-3.5 h-3.5 text-slate-500" />
                              {s.time_spent_seconds}s
                            </span>
                          </td>
                          <td className="py-3 pl-4 text-right font-mono tabular-nums text-slate-400">
                            {new Date(s.created_at).toLocaleDateString('vi-VN')}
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
      })}
    </div>
  );
};
