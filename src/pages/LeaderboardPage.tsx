import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Award,
  BookOpen,
  Calculator,
  CheckCircle2,
  ClipboardList,
  Cpu,
  Crown,
  FlaskConical,
  Gamepad2,
  Globe2,
  Languages,
  Medal,
  Sparkles,
  Trophy,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import type { Subject, UserRole } from '../types/models';

interface OverallLeaderboardRow {
  rank: number;
  id: string;
  full_name: string;
  class_name: string;
  xp_points: number;
  level: number;
  completed_sessions: number;
  answered_count: number;
  accuracy: number;
  top_subject_name: string;
}

interface SubjectLeaderboardRow {
  rank: number;
  id: string;
  full_name: string;
  class_name: string;
  level: number;
  subject_xp: number;
  answered_count: number;
  correct_count: number;
  accuracy: number;
  sessions_count: number;
}

interface SubjectLeaderSummary {
  subject_id: string;
  subject_name: string;
  code: string;
  color_code: string;
  leader_id: string | null;
  leader_name: string | null;
  leader_class: string | null;
  leader_xp: number;
  leader_accuracy: number;
  participant_count: number;
}

interface CurrentUserSubjectStatus {
  has_practiced: boolean;
  rank: number | null;
  subject_xp: number;
  answered_count: number;
  correct_count: number;
  accuracy: number;
}

interface LeaderboardApiResponse {
  leaderboard: OverallLeaderboardRow[];
  subjects: Subject[];
  subject_leaders: SubjectLeaderSummary[];
  by_subject: Record<string, SubjectLeaderboardRow[]>;
  class_options?: string[];
  current_user_status?: {
    role: UserRole;
    has_any_practice: boolean;
    overall_rank: number | null;
    by_subject: Record<string, CurrentUserSubjectStatus>;
  };
}

const SUBJECT_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  MATH: Calculator,
  NATURAL_SCI: FlaskConical,
  LIT: BookOpen,
  ENG: Languages,
  HIST_GEO: Globe2,
  IT: Cpu,
};

const SUBJECT_STYLES: Record<
  string,
  { badge: string; borderHover: string; bar: string; text: string }
> = {
  MATH: {
    badge: 'bg-sky-500/15 border-sky-400/35 text-sky-400',
    borderHover: 'hover:border-sky-400/50',
    bar: 'bg-sky-400',
    text: 'text-sky-400',
  },
  NATURAL_SCI: {
    badge: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-400',
    borderHover: 'hover:border-emerald-400/50',
    bar: 'bg-emerald-400',
    text: 'text-emerald-400',
  },
  LIT: {
    badge: 'bg-amber-500/15 border-amber-400/35 text-amber-400',
    borderHover: 'hover:border-amber-400/50',
    bar: 'bg-amber-400',
    text: 'text-amber-400',
  },
  ENG: {
    badge: 'bg-indigo-500/15 border-indigo-400/35 text-indigo-400',
    borderHover: 'hover:border-indigo-400/50',
    bar: 'bg-indigo-400',
    text: 'text-indigo-400',
  },
  HIST_GEO: {
    badge: 'bg-teal-500/15 border-teal-400/35 text-teal-400',
    borderHover: 'hover:border-teal-400/50',
    bar: 'bg-teal-400',
    text: 'text-teal-400',
  },
  IT: {
    badge: 'bg-purple-500/15 border-purple-400/35 text-purple-400',
    borderHover: 'hover:border-purple-400/50',
    bar: 'bg-purple-400',
    text: 'text-purple-400',
  },
};

export const LeaderboardPage: React.FC = () => {
  const { userProfile } = useAuth();
  const [data, setData] = useState<LeaderboardApiResponse | null>(null);
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('ALL');
  const [selectedClass, setSelectedClass] = useState<string>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<LeaderboardApiResponse>('/api/leaderboard')
      .then((res) => setData(res))
      .finally(() => setLoading(false));
  }, []);

  const isStudent = userProfile?.role === 'STUDENT';

  const classOptions = useMemo(() => {
    if (!data) return [];
    if (data.class_options && data.class_options.length > 0) {
      return data.class_options;
    }
    return Array.from(new Set(data.leaderboard.map((r) => r.class_name))).sort();
  }, [data]);

  const activeSubject = useMemo(() => {
    if (!data || selectedSubjectId === 'ALL') return null;
    return data.subjects.find((s) => s.id === selectedSubjectId) || null;
  }, [data, selectedSubjectId]);

  const filteredOverall = useMemo(() => {
    if (!data) return [];
    const base =
      selectedClass === 'ALL'
        ? data.leaderboard
        : data.leaderboard.filter((r) => r.class_name === selectedClass);
    return base.map((row, i) => ({ ...row, displayRank: i + 1 }));
  }, [data, selectedClass]);

  const filteredSubjectRows = useMemo(() => {
    if (!data || selectedSubjectId === 'ALL') return [];
    const raw = data.by_subject[selectedSubjectId] || [];
    const base =
      selectedClass === 'ALL' ? raw : raw.filter((r) => r.class_name === selectedClass);
    return base.map((row, i) => ({ ...row, displayRank: i + 1 }));
  }, [data, selectedSubjectId, selectedClass]);

  const activeSubjectStatus: CurrentUserSubjectStatus | null = useMemo(() => {
    if (!data || !activeSubject) return null;
    return data.current_user_status?.by_subject?.[activeSubject.id] || null;
  }, [data, activeSubject]);

  const hasAnyPractice = data?.current_user_status?.has_any_practice ?? true;

  const activeStyle = activeSubject
    ? SUBJECT_STYLES[activeSubject.code] || SUBJECT_STYLES.MATH
    : SUBJECT_STYLES.MATH;

  return (
    <div className="space-y-6">
      {/* Glowing Header Banner */}
      <section className="bg-gradient-to-br from-[#0B2244] via-[#081A36] to-[#06243B] border border-cyan-500/30 rounded-2xl p-6 shadow-[0_0_40px_-14px_rgba(6,182,212,0.25)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-cyan-500/10 border border-cyan-400/35 text-xs font-semibold text-cyan-300">
            <Sparkles className="w-3.5 h-3.5 text-cyan-400" />
            <span>
              {activeSubject
                ? `Bảng xếp hạng môn ${activeSubject.name}`
                : 'Xếp hạng Tổng hợp & Theo từng môn Khối 7'}
            </span>
          </div>
          <h2 className="text-xl sm:text-2xl font-extrabold text-white">
            {activeSubject ? `Bảng xếp hạng ${activeSubject.name}` : 'Bảng xếp hạng Khối 7'}
          </h2>
          <p className="text-sm text-slate-300">
            {activeSubject
              ? `Chỉ những học sinh đã thực hiện bài tập môn ${activeSubject.name} mới được ghi nhận vào bảng xếp hạng môn này.`
              : 'Học sinh cần hoàn thành ít nhất một bài tập thuộc từng môn học để được xếp hạng ở môn tương ứng.'}
          </p>
        </div>

        <div className="flex items-center gap-3 shrink-0">
          {classOptions.length > 1 && (
            <select
              value={selectedClass}
              onChange={(e) => setSelectedClass(e.target.value)}
              aria-label="Lọc theo lớp"
              className="px-3.5 py-2 rounded-xl bg-[#07162B] border border-cyan-500/30 text-xs font-semibold text-cyan-200 focus:outline-none focus:border-cyan-400"
            >
              <option value="ALL">Tất cả các lớp</option>
              {classOptions.map((cls) => (
                <option key={cls} value={cls}>
                  {cls}
                </option>
              ))}
            </select>
          )}
          <div className="w-12 h-12 rounded-xl bg-amber-500/10 border border-amber-400/35 flex items-center justify-center shrink-0">
            <Trophy className="w-6 h-6 text-amber-400" />
          </div>
        </div>
      </section>

      {/* Subject Filter Tabs */}
      {data && (
        <section className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSubjectId('ALL')}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
              selectedSubjectId === 'ALL'
                ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 shadow-[0_0_16px_-4px_rgba(34,211,238,0.4)]'
                : 'bg-[#071529] border-cyan-500/20 text-slate-300 hover:border-cyan-400/40 hover:text-white'
            }`}
          >
            <Trophy className="w-3.5 h-3.5 text-amber-400" />
            <span>Tổng hợp Khối 7</span>
          </button>

          {data.subjects.map((sub) => {
            const Icon = SUBJECT_ICONS[sub.code] || BookOpen;
            const isSelected = selectedSubjectId === sub.id;
            const subStatus = data.current_user_status?.by_subject?.[sub.id];
            const unpracticedByMe = isStudent && subStatus && !subStatus.has_practiced;

            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubjectId(sub.id)}
                title={
                  unpracticedByMe
                    ? `Bạn chưa thực hiện bài tập môn ${sub.name}`
                    : `Xem bảng xếp hạng môn ${sub.name}`
                }
                className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                  isSelected
                    ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 shadow-[0_0_16px_-4px_rgba(34,211,238,0.4)]'
                    : 'bg-[#071529] border-cyan-500/20 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
              >
                <Icon className="w-3.5 h-3.5 text-cyan-400" />
                <span>{sub.name.replace(' 7', '')}</span>
                {unpracticedByMe && (
                  <span
                    className="w-2 h-2 rounded-full bg-amber-400 shrink-0"
                    aria-label="Chưa làm bài tập"
                  />
                )}
              </button>
            );
          })}
        </section>
      )}

      {loading || !data ? (
        <div className="bg-[#071529] border border-cyan-500/20 rounded-2xl p-10 text-center text-sm text-slate-400">
          Đang tải bảng xếp hạng các môn học...
        </div>
      ) : selectedSubjectId === 'ALL' ? (
        <>
          {/* Notice when current student has not done ANY exercise yet */}
          {isStudent && !hasAnyPractice && (
            <section className="bg-amber-500/10 border border-amber-400/40 rounded-2xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start gap-3.5">
                <div className="w-10 h-10 rounded-xl bg-amber-500/15 border border-amber-400/35 flex items-center justify-center shrink-0">
                  <AlertCircle className="w-5 h-5 text-amber-400" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-sm sm:text-base font-bold text-amber-200">
                    Bạn chưa thực hiện bài tập và không có trong bảng xếp hạng
                  </h3>
                  <p className="text-xs sm:text-sm text-slate-300">
                    Hãy chọn một môn học và hoàn thành ít nhất 1 bài tập hoặc trò chơi giáo dục để bắt đầu tính điểm XP và xuất hiện trên bảng xếp hạng Khối 7.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2.5 shrink-0">
                <Link
                  to="/games"
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-bold transition-all"
                >
                  <Gamepad2 className="w-4 h-4" />
                  <span>Học & làm bài ngay</span>
                </Link>
              </div>
            </section>
          )}

          {/* Subject Champions Overview Grid */}
          <section className="space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-sm font-bold uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                <Crown className="w-4 h-4 text-amber-400" />
                <span>Quán quân theo từng môn học</span>
              </h3>
              <span className="text-xs text-slate-400">
                Bấm vào từng môn để xem bảng xếp hạng riêng
              </span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {data.subject_leaders.map((item) => {
                const Icon = SUBJECT_ICONS[item.code] || BookOpen;
                const style = SUBJECT_STYLES[item.code] || SUBJECT_STYLES.MATH;
                const mySubStatus = data.current_user_status?.by_subject?.[item.subject_id];

                return (
                  <button
                    key={item.subject_id}
                    type="button"
                    onClick={() => setSelectedSubjectId(item.subject_id)}
                    className={`text-left bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 ${style.borderHover} rounded-2xl p-4 transition-all group flex flex-col justify-between gap-3`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-xs font-bold uppercase tracking-wider text-cyan-400 truncate">
                          {item.subject_name}
                        </p>
                        <p className="text-base font-extrabold text-white mt-1.5 truncate flex items-center gap-1.5">
                          <Medal className="w-4 h-4 text-amber-400 shrink-0" />
                          <span className="truncate">
                            {item.leader_name || 'Chưa có học sinh xếp hạng'}
                          </span>
                        </p>
                        <div className="flex items-center gap-2 text-xs text-slate-400 mt-1.5 font-mono tabular-nums">
                          <span>{item.leader_class || 'Khối 7'}</span>
                          <span aria-hidden="true">·</span>
                          <span className={`font-bold ${style.text}`}>{item.leader_xp} XP</span>
                          <span aria-hidden="true">·</span>
                          <span className="text-emerald-400">{item.participant_count} HS đã làm</span>
                        </div>
                      </div>
                      <div
                        className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${style.badge}`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                    </div>

                    {isStudent && mySubStatus && (
                      <div className="pt-2.5 border-t border-cyan-500/15 flex items-center justify-between text-xs">
                        {mySubStatus.has_practiced ? (
                          <span className="inline-flex items-center gap-1.5 text-emerald-400 font-semibold">
                            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              Bạn: Hạng #{mySubStatus.rank} · {mySubStatus.subject_xp} XP
                            </span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 text-amber-400 font-semibold">
                            <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>Chưa làm bài · Chưa có hạng</span>
                          </span>
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Overall Leaderboard Table */}
          <section className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-cyan-500/15 flex items-center justify-between">
              <h3 className="text-base font-bold text-white">Bảng xếp hạng Tổng hợp Khối 7</h3>
              <span className="text-xs text-slate-400 font-mono tabular-nums">
                {filteredOverall.length} học sinh đã tham gia
              </span>
            </div>

            {filteredOverall.length === 0 ? (
              <div className="p-10 text-center text-sm text-slate-400">
                Chưa có học sinh nào hoàn thành bài tập để xuất hiện trong bảng xếp hạng.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-cyan-500/15 bg-[#051022] text-[11px] font-bold uppercase tracking-wider text-cyan-400/90">
                      <th className="py-3.5 px-6">Hạng</th>
                      <th className="py-3.5 px-4">Học sinh</th>
                      <th className="py-3.5 px-4">Lớp</th>
                      <th className="py-3.5 px-4">Môn nổi bật</th>
                      <th className="py-3.5 px-4 text-right">Cấp độ</th>
                      <th className="py-3.5 px-4 text-right">Phiên</th>
                      <th className="py-3.5 px-6 text-right">Tổng XP</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cyan-500/10">
                    {filteredOverall.map((r) => {
                      const isSelf = r.id === userProfile?.id;
                      return (
                        <tr
                          key={r.id}
                          className={
                            isSelf
                              ? 'bg-cyan-500/10 font-semibold'
                              : 'hover:bg-cyan-500/5 transition-colors'
                          }
                        >
                          <td className="py-4 px-6 font-mono tabular-nums font-bold text-white">
                            <span className="inline-flex items-center gap-1.5">
                              {r.displayRank <= 3 && (
                                <Medal
                                  className={`w-4 h-4 ${
                                    r.displayRank === 1
                                      ? 'text-amber-400'
                                      : r.displayRank === 2
                                        ? 'text-slate-300'
                                        : 'text-amber-600'
                                  }`}
                                />
                              )}
                              #{r.displayRank}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-slate-100">
                            {r.full_name}{' '}
                            {isSelf && <span className="text-xs text-cyan-400">(Bạn)</span>}
                          </td>
                          <td className="py-4 px-4 text-slate-300">{r.class_name}</td>
                          <td className="py-4 px-4">
                            <span className="inline-flex px-2.5 py-1 rounded-lg bg-[#051022] border border-cyan-500/20 text-xs font-medium text-cyan-300">
                              {r.top_subject_name}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-slate-200">
                            Cấp {r.level}
                          </td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-slate-300">
                            {r.completed_sessions}
                          </td>
                          <td className="py-4 px-6 text-right font-mono tabular-nums font-bold text-cyan-400">
                            <span className="inline-flex items-center gap-1 justify-end">
                              <Award className="w-4 h-4 text-amber-400" />
                              {r.xp_points} XP
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      ) : (
        <>
          {/* Current Student Participation Status Banner for Selected Subject */}
          {isStudent && activeSubject && activeSubjectStatus && (
            activeSubjectStatus.has_practiced ? (
              <section className="bg-emerald-500/10 border border-emerald-400/35 rounded-2xl px-5 py-3.5 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-3">
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0" />
                  <p className="text-sm text-slate-200">
                    Bạn đang đứng{' '}
                    <span className="font-bold text-emerald-300 font-mono tabular-nums">
                      Hạng #{activeSubjectStatus.rank}
                    </span>{' '}
                    môn <span className="font-bold text-white">{activeSubject.name}</span> với{' '}
                    <span className="font-bold text-cyan-300 font-mono tabular-nums">
                      {activeSubjectStatus.subject_xp} XP
                    </span>{' '}
                    ({activeSubjectStatus.correct_count}/{activeSubjectStatus.answered_count} câu đúng ·{' '}
                    {activeSubjectStatus.accuracy}%).
                  </p>
                </div>
                <Link
                  to={`/games?subjectId=${activeSubject.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-bold transition-all"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>Luyện thêm để tăng hạng</span>
                </Link>
              </section>
            ) : (
              <section className="bg-amber-500/10 border border-amber-400/45 rounded-2xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-[0_0_28px_-12px_rgba(245,158,11,0.35)]">
                <div className="flex items-start gap-3.5">
                  <div className="w-11 h-11 rounded-xl bg-amber-500/15 border border-amber-400/40 flex items-center justify-center shrink-0">
                    <AlertCircle className="w-5 h-5 text-amber-400" />
                  </div>
                  <div className="space-y-1">
                    <h3 className="text-sm sm:text-base font-extrabold text-amber-200">
                      Bạn chưa thực hiện bài tập môn {activeSubject.name} và không có trong bảng xếp hạng
                    </h3>
                    <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
                      Hãy học và hoàn thành ít nhất 1 bài tập hoặc trò chơi thuộc môn{' '}
                      <span className="font-semibold text-white">{activeSubject.name}</span> để hệ thống ghi nhận điểm XP và đưa bạn vào bảng xếp hạng của môn này.
                    </p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                  <Link
                    to={`/games?subjectId=${activeSubject.id}`}
                    className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-bold transition-all shadow-lg shadow-emerald-950/50"
                  >
                    <Gamepad2 className="w-4 h-4" />
                    <span>Học & làm bài {activeSubject.name.replace(' 7', '')}</span>
                  </Link>
                  <Link
                    to="/assignments"
                    className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl bg-[#07162B] border border-cyan-500/30 hover:border-cyan-400/60 text-cyan-200 text-xs font-semibold transition-all"
                  >
                    <ClipboardList className="w-3.5 h-3.5" />
                    <span>Bài tập được giao</span>
                  </Link>
                </div>
              </section>
            )
          )}

          {/* Top 3 Podium Cards for Selected Subject */}
          {filteredSubjectRows.length > 0 && (
            <section className="grid grid-cols-1 md:grid-cols-3 gap-3.5">
              {filteredSubjectRows.slice(0, 3).map((r) => {
                const isSelf = r.id === userProfile?.id;
                const medalColor =
                  r.displayRank === 1
                    ? 'text-amber-400 bg-amber-500/15 border-amber-400/40'
                    : r.displayRank === 2
                      ? 'text-slate-200 bg-slate-400/15 border-slate-300/35'
                      : 'text-amber-500 bg-amber-600/15 border-amber-500/35';

                return (
                  <div
                    key={r.id}
                    className={`bg-gradient-to-b from-[#08172E] to-[#061224] border rounded-2xl p-4 flex items-center justify-between gap-3 ${
                      r.displayRank === 1 ? 'border-amber-400/45' : 'border-cyan-500/20'
                    }`}
                  >
                    <div className="min-w-0">
                      <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                        Hạng #{r.displayRank} · {r.class_name}
                      </div>
                      <p className="text-base font-extrabold text-white mt-1 truncate">
                        {r.full_name}{' '}
                        {isSelf && <span className="text-xs text-cyan-400">(Bạn)</span>}
                      </p>
                      <div className="flex items-center gap-2.5 text-xs mt-1.5 font-mono tabular-nums">
                        <span className={`font-bold ${activeStyle.text}`}>{r.subject_xp} XP</span>
                        <span className="text-emerald-400">{r.accuracy}% chính xác</span>
                      </div>
                    </div>
                    <div
                      className={`w-10 h-10 rounded-xl border flex items-center justify-center shrink-0 ${medalColor}`}
                    >
                      <Medal className="w-5 h-5" />
                    </div>
                  </div>
                );
              })}
            </section>
          )}

          {/* Subject-Specific Detailed Leaderboard Table */}
          <section className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-2xl overflow-hidden">
            <div className="px-6 py-4 border-b border-cyan-500/15 flex flex-wrap items-center justify-between gap-3">
              <div>
                <h3 className="text-base font-bold text-white">
                  Chi tiết xếp hạng môn {activeSubject?.name}
                </h3>
                <p className="text-xs text-slate-400 mt-0.5">
                  Chỉ hiển thị các học sinh đã thực hiện bài tập thuộc môn {activeSubject?.name} ({filteredSubjectRows.length} học sinh)
                </p>
              </div>
              {isStudent && activeSubject && (
                <Link
                  to={`/games?subjectId=${activeSubject.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white text-xs font-bold transition-all"
                >
                  <Gamepad2 className="w-3.5 h-3.5" />
                  <span>
                    {activeSubjectStatus?.has_practiced ? 'Luyện thêm môn này' : 'Bắt đầu làm bài môn này'}
                  </span>
                </Link>
              )}
            </div>

            {filteredSubjectRows.length === 0 ? (
              <div className="p-10 text-center space-y-2">
                <p className="text-sm font-semibold text-slate-200">
                  Chưa có học sinh nào thực hiện bài tập môn {activeSubject?.name}
                  {selectedClass !== 'ALL' ? ` tại ${selectedClass}` : ''}.
                </p>
                <p className="text-xs text-slate-400">
                  Hãy là người đầu tiên hoàn thành bài tập để dẫn đầu bảng xếp hạng môn học này!
                </p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm text-left">
                  <thead>
                    <tr className="border-b border-cyan-500/15 bg-[#051022] text-[11px] font-bold uppercase tracking-wider text-cyan-400/90">
                      <th className="py-3.5 px-6">Hạng</th>
                      <th className="py-3.5 px-4">Học sinh</th>
                      <th className="py-3.5 px-4">Lớp</th>
                      <th className="py-3.5 px-4 text-right">Câu đúng / Đã làm</th>
                      <th className="py-3.5 px-4">Độ chính xác</th>
                      <th className="py-3.5 px-6 text-right">Điểm XP môn</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-cyan-500/10">
                    {filteredSubjectRows.map((r) => {
                      const isSelf = r.id === userProfile?.id;
                      return (
                        <tr
                          key={r.id}
                          className={
                            isSelf
                              ? 'bg-cyan-500/10 font-semibold'
                              : 'hover:bg-cyan-500/5 transition-colors'
                          }
                        >
                          <td className="py-4 px-6 font-mono tabular-nums font-bold text-white">
                            <span className="inline-flex items-center gap-1.5">
                              {r.displayRank <= 3 && (
                                <Medal
                                  className={`w-4 h-4 ${
                                    r.displayRank === 1
                                      ? 'text-amber-400'
                                      : r.displayRank === 2
                                        ? 'text-slate-300'
                                        : 'text-amber-600'
                                  }`}
                                />
                              )}
                              #{r.displayRank}
                            </span>
                          </td>
                          <td className="py-4 px-4 text-slate-100">
                            {r.full_name}{' '}
                            {isSelf && <span className="text-xs text-cyan-400">(Bạn)</span>}
                          </td>
                          <td className="py-4 px-4 text-slate-300">{r.class_name}</td>
                          <td className="py-4 px-4 text-right font-mono tabular-nums text-slate-200">
                            {r.correct_count} / {r.answered_count}
                          </td>
                          <td className="py-4 px-4">
                            <div className="flex items-center gap-2.5 min-w-[120px]">
                              <div className="flex-1 h-2 bg-[#040D1C] rounded-full overflow-hidden border border-cyan-500/20">
                                <div
                                  className={`h-full rounded-full ${activeStyle.bar}`}
                                  style={{ width: `${r.accuracy}%` }}
                                />
                              </div>
                              <span className="font-mono tabular-nums text-xs font-semibold text-slate-200 w-9 text-right">
                                {r.accuracy}%
                              </span>
                            </div>
                          </td>
                          <td className="py-4 px-6 text-right font-mono tabular-nums font-bold text-cyan-400">
                            <span className="inline-flex items-center gap-1 justify-end">
                              <Award className="w-4 h-4 text-amber-400" />
                              {r.subject_xp} XP
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </>
      )}
    </div>
  );
};
