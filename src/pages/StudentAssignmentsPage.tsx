import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ArrowRight, Calendar, CheckCircle2, Clock } from 'lucide-react';
import { apiRequest } from '../api/client';
import { GAME_CATALOG, type Assignment } from '../types/models';

export const StudentAssignmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [filter, setFilter] = useState<'ALL' | 'PENDING' | 'COMPLETED'>('ALL');
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    apiRequest<{ assignments: Assignment[] }>('/api/assignments')
      .then((res) => setAssignments(res.assignments))
      .finally(() => setLoading(false));
  }, []);

  const filtered = assignments.filter((a) => {
    if (filter === 'PENDING') return !a.completed;
    if (filter === 'COMPLETED') return Boolean(a.completed);
    return true;
  });

  return (
    <div className="space-y-6">
      <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-white">Danh sách bài tập được giao</h2>
          <p className="text-sm text-slate-400 mt-1">
            Hoàn thành đúng hạn để đạt tối đa điểm XP và củng cố kiến thức lớp 7.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-[#071022] border border-[#192C50] rounded-lg self-start">
          {(
            [
              { id: 'ALL', label: 'Tất cả' },
              { id: 'PENDING', label: 'Chưa làm' },
              { id: 'COMPLETED', label: 'Đã hoàn thành' },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setFilter(tab.id)}
              className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors whitespace-nowrap ${
                filter === tab.id
                  ? 'bg-sky-600 text-white'
                  : 'text-slate-400 hover:text-slate-100'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {loading ? (
        <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-10 text-center text-sm text-slate-400">
          Đang tải danh sách bài tập...
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-10 text-center text-sm text-slate-400">
          Không có bài tập nào trong mục này.
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((asg) => {
            const gameMeta = GAME_CATALOG.find((g) => g.type === asg.game_type);
            const used = asg.attempts_used || 0;
            const limitReached = used >= asg.max_attempts;

            return (
              <div
                key={asg.id}
                className="bg-[#0C1830] border border-[#1B2E54] rounded-xl p-5 flex flex-col justify-between gap-4 hover:border-sky-500/50 transition-colors"
              >
                <div>
                  <div className="text-xs font-medium text-slate-400 flex items-center gap-2">
                    <span className="font-semibold text-sky-400">
                      {gameMeta?.title || asg.game_type}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span>{asg.class_name}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">{asg.question_count} câu hỏi</span>
                  </div>
                  <h3 className="text-base font-bold text-white mt-1.5">{asg.title}</h3>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-300 mt-3">
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 text-slate-500" />
                      Hạn nộp: {new Date(asg.deadline).toLocaleDateString('vi-VN')}
                    </span>
                    <span className="inline-flex items-center gap-1 tabular-nums">
                      <Clock className="w-3.5 h-3.5 text-slate-500" />
                      Lượt đã làm: {used}/{asg.max_attempts}
                    </span>
                  </div>
                </div>

                <div className="pt-4 border-t border-[#162647] flex items-center justify-between gap-3">
                  {asg.completed ? (
                    <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
                      <CheckCircle2 className="w-4 h-4" />
                      Điểm cao nhất: {asg.best_score} XP
                    </span>
                  ) : (
                    <span className="text-xs font-medium text-amber-400">Chưa hoàn thành</span>
                  )}

                  <button
                    type="button"
                    disabled={limitReached}
                    onClick={() => navigate(`/play/${asg.game_type}?assignmentId=${asg.id}`)}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-xs font-semibold bg-sky-600 hover:bg-sky-500 text-white transition-colors disabled:opacity-40 whitespace-nowrap"
                  >
                    <span>{limitReached ? 'Hết lượt' : asg.completed ? 'Làm lại' : 'Bắt đầu'}</span>
                    {!limitReached && <ArrowRight className="w-3.5 h-3.5" />}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
