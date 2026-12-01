import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Play, Plus, Trash2 } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../hooks/useToast';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  GAME_CATALOG,
  type Assignment,
  type Classroom,
  type GameType,
  type Question,
} from '../types/models';

export const TeacherAssignmentsPage: React.FC = () => {
  const navigate = useNavigate();
  const { showToast } = useToast();
  const [assignments, setAssignments] = useState<Assignment[]>([]);
  const [classes, setClasses] = useState<Classroom[]>([]);
  const [questions, setQuestions] = useState<Question[]>([]);
  const [loading, setLoading] = useState(true);

  const [title, setTitle] = useState('');
  const [classId, setClassId] = useState('cls-7a1');
  const [gameType, setGameType] = useState<GameType>('ARENA');
  const [deadline, setDeadline] = useState(() => {
    const d = new Date(Date.now() + 5 * 24 * 60 * 60 * 1000);
    return d.toISOString().slice(0, 10);
  });
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [selectedQuestionIds, setSelectedQuestionIds] = useState<string[]>([]);
  const [creating, setCreating] = useState(false);

  const [deleteTarget, setDeleteTarget] = useState<Assignment | null>(null);
  const [deleting, setDeleting] = useState(false);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [asgRes, dashRes, qRes] = await Promise.all([
        apiRequest<{ assignments: Assignment[] }>('/api/assignments'),
        apiRequest<{ classes: Classroom[] }>('/api/dashboard/teacher'),
        apiRequest<{ questions: Question[] }>('/api/questions'),
      ]);
      setAssignments(asgRes.assignments);
      setClasses(dashRes.classes);
      setQuestions(qRes.questions);
      if (dashRes.classes[0]) setClassId(dashRes.classes[0].id);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi tải danh sách bài tập.', 'error');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const toggleQuestion = (qid: string) => {
    setSelectedQuestionIds((prev) =>
      prev.includes(qid) ? prev.filter((id) => id !== qid) : [...prev, qid]
    );
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    setCreating(true);
    try {
      await apiRequest('/api/assignments', {
        method: 'POST',
        body: JSON.stringify({
          class_id: classId,
          title,
          game_type: gameType,
          deadline,
          max_attempts: maxAttempts,
          question_ids: selectedQuestionIds,
        }),
      });
      showToast('Đã giao bài tập trò chơi mới cho lớp!', 'success');
      setTitle('');
      setSelectedQuestionIds([]);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể giao bài tập.', 'error');
    } finally {
      setCreating(false);
    }
  };

  const handleDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/assignments/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Đã xóa bài tập.', 'success');
      setDeleteTarget(null);
      loadAll();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi xóa bài tập.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left: Create Assignment Form */}
      <form
        onSubmit={handleCreate}
        className="lg:col-span-5 bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6 space-y-4"
      >
        <div className="pb-3 border-b border-[#192B4E]">
          <h2 className="text-base font-bold text-white">Giao bài tập trò chơi mới</h2>
          <p className="text-xs text-slate-400 mt-0.5">
            Chọn hình thức trong 8 trò chơi; nếu không chọn tay câu hỏi, hệ thống tự lọc câu tương thích.
          </p>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Tiêu đề bài tập</label>
          <input
            type="text"
            required
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="Ví dụ: Ôn tập chương 2 KHTN 7"
            className="w-full px-3.5 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500"
          />
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Lớp nhận bài</label>
            <select
              value={classId}
              onChange={(e) => setClassId(e.target.value)}
              className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
            >
              {classes.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Loại trò chơi</label>
            <select
              value={gameType}
              onChange={(e) => setGameType(e.target.value as GameType)}
              className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
            >
              {GAME_CATALOG.map((g) => (
                <option key={g.type} value={g.type}>
                  {g.title}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Hạn hoàn thành</label>
            <input
              type="date"
              required
              value={deadline}
              onChange={(e) => setDeadline(e.target.value)}
              className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm font-mono text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Số lượt tối đa</label>
            <input
              type="number"
              min={1}
              max={10}
              value={maxAttempts}
              onChange={(e) => setMaxAttempts(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm font-mono tabular-nums text-slate-100"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1.5">
            Chọn câu hỏi thủ công ({selectedQuestionIds.length} đã chọn — để trống để tự chọn)
          </label>
          <div className="max-h-48 overflow-y-auto bg-[#071022] border border-[#192C50] rounded-xl divide-y divide-[#162647]">
            {questions.slice(0, 20).map((q) => (
              <label
                key={q.id}
                className="flex items-start gap-2.5 p-2.5 hover:bg-[#10203E] cursor-pointer text-xs"
              >
                <input
                  type="checkbox"
                  checked={selectedQuestionIds.includes(q.id)}
                  onChange={() => toggleQuestion(q.id)}
                  className="mt-0.5 accent-sky-500"
                />
                <span className="text-slate-300 line-clamp-2">{q.content}</span>
              </label>
            ))}
          </div>
        </div>

        <button
          type="submit"
          disabled={creating}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white text-sm font-semibold rounded-lg disabled:opacity-50"
        >
          <Plus className="w-4 h-4" />
          <span>{creating ? 'Đang giao bài...' : 'Phát hành bài tập'}</span>
        </button>
      </form>

      {/* Right: Existing Assignments List */}
      <div className="lg:col-span-7 bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6">
        <h3 className="text-base font-bold text-white pb-4 border-b border-[#192B4E]">
          Danh sách bài tập đã phát hành ({assignments.length})
        </h3>

        {loading ? (
          <p className="py-10 text-center text-sm text-slate-400">Đang tải danh sách bài tập...</p>
        ) : (
          <div className="divide-y divide-[#162647] mt-2">
            {assignments.map((asg) => {
              const gameMeta = GAME_CATALOG.find((g) => g.type === asg.game_type);
              return (
                <div
                  key={asg.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-white">{asg.title}</p>
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-400 mt-1">
                      <span className="font-semibold text-sky-400">{gameMeta?.title}</span>
                      <span aria-hidden="true">·</span>
                      <span>{asg.class_name}</span>
                      <span aria-hidden="true">·</span>
                      <span className="tabular-nums">{asg.question_count} câu hỏi</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1 tabular-nums">
                        <Calendar className="w-3.5 h-3.5" />
                        Hạn {new Date(asg.deadline).toLocaleDateString('vi-VN')}
                      </span>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => navigate(`/play/${asg.game_type}?assignmentId=${asg.id}`)}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-100 bg-[#122344] hover:bg-[#192F59] border border-[#223B6B] rounded-lg"
                    >
                      <Play className="w-3.5 h-3.5 text-sky-400" />
                      <span>Chơi thử</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setDeleteTarget(asg)}
                      className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded-lg"
                      aria-label="Xóa bài tập"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa bài tập"
        description={`Bạn có chắc muốn xóa bài tập "${deleteTarget?.title}"?`}
        confirmLabel="Xóa bài tập"
        loading={deleting}
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
