import React, { useEffect, useState } from 'react';
import { CheckCircle2, FileText, Save, Sparkles } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../hooks/useToast';
import {
  DIFFICULTY_LABELS,
  type DifficultyLevel,
  type Lesson,
  type QuestionType,
  type Subject,
} from '../types/models';

interface GeneratedDraft {
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  explanation: string;
  options: Array<{ option_key: string; content: string; is_correct: boolean }>;
  selected?: boolean;
}

const SAMPLE_LESSON_TEXT = `Bài 1: Nguyên tử - Chương trình KHTN 7 (Kết nối tri thức)
Mọi vật thể tự nhiên hay nhân tạo đều được tạo nên từ chất, và các chất được tạo nên từ những hạt vô cùng nhỏ bé gọi là nguyên tử.
Nguyên tử trung hòa về điện, gồm hai phần:
1. Hạt nhân nằm ở tâm nguyên tử, mang điện tích dương, được cấu tạo bởi hạt proton (mang điện tích dương +1) và hạt neutron (không mang điện).
2. Vỏ nguyên tử gồm các hạt electron (mang điện tích âm -1) chuyển động rất nhanh xung quanh hạt nhân theo từng lớp.
Trong một nguyên tử, số hạt proton luôn bằng số hạt electron. Khối lượng nguyên tử tập trung chủ yếu ở hạt nhân vì khối lượng electron rất nhỏ (khoảng 0,00055 amu) so với proton và neutron (khoảng 1 amu).`;

export const AiQuizGeneratorPage: React.FC = () => {
  const { showToast } = useToast();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);

  const [subjectName, setSubjectName] = useState('Khoa học tự nhiên 7');
  const [lessonId, setLessonId] = useState('les-sci-1');
  const [topicTitle, setTopicTitle] = useState('Cấu tạo nguyên tử và khối lượng nguyên tử');
  const [questionCount, setQuestionCount] = useState(5);
  const [documentText, setDocumentText] = useState(SAMPLE_LESSON_TEXT);

  const [generating, setGenerating] = useState(false);
  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [drafts, setDrafts] = useState<GeneratedDraft[]>([]);

  useEffect(() => {
    apiRequest<{ subjects: Subject[]; lessons: Lesson[] }>('/api/curriculum').then((res) => {
      setSubjects(res.subjects);
      setLessons(res.lessons);
      if (res.lessons[2]) setLessonId(res.lessons[2].id);
    });
  }, []);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    setDocumentText(text.slice(0, 10000));
    showToast(`Đã đọc nội dung từ tệp ${file.name}`, 'info');
  };

  const handleGenerate = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setGenerating(true);
    try {
      const res = await apiRequest<{ questions: GeneratedDraft[] }>('/api/ai/generate-quiz', {
        method: 'POST',
        body: JSON.stringify({
          documentText,
          subjectName,
          topicTitle,
          questionCount,
        }),
      });
      setDrafts(res.questions.map((q) => ({ ...q, selected: true })));
      showToast(`AI đã biên soạn xong ${res.questions.length} câu hỏi chuẩn Lớp 7!`, 'success');
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI.';
      setErrorMsg(msg);
      showToast(msg, 'error');
    } finally {
      setGenerating(false);
    }
  };

  const handleSaveToBank = async () => {
    const chosen = drafts.filter((d) => d.selected);
    if (chosen.length === 0) {
      showToast('Vui lòng chọn ít nhất 1 câu hỏi để lưu.', 'error');
      return;
    }
    setSaving(true);
    try {
      const res = await apiRequest<{ imported: number }>('/api/questions/import', {
        method: 'POST',
        body: JSON.stringify({
          questions: chosen.map((d) => ({
            lesson_id: lessonId,
            type: d.type,
            difficulty: d.difficulty,
            content: d.content,
            explanation: d.explanation,
            options: d.options,
          })),
        }),
      });
      showToast(`Đã lưu ${res.imported} câu hỏi vào Ngân hàng câu hỏi!`, 'success');
      setDrafts([]);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể lưu câu hỏi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Left Input Form */}
      <form
        onSubmit={handleGenerate}
        className="lg:col-span-5 bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6 space-y-4"
      >
        <div className="flex items-center gap-2.5 pb-4 border-b border-[#192B4E]">
          <div className="w-9 h-9 rounded-lg bg-sky-500/15 border border-sky-400/30 text-sky-400 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base font-bold text-white">Biên soạn câu hỏi bằng AI</h2>
            <p className="text-xs text-slate-400">Chuẩn GDPT 2018 · Phân bổ 3 mức nhận thức</p>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Môn học Lớp 7</label>
          <select
            value={subjectName}
            onChange={(e) => setSubjectName(e.target.value)}
            className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
          >
            {subjects.map((s) => (
              <option key={s.id} value={s.name}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-300 mb-1">Lưu vào bài học</label>
          <select
            value={lessonId}
            onChange={(e) => setLessonId(e.target.value)}
            className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
          >
            {lessons.map((l) => (
              <option key={l.id} value={l.id}>
                {l.title}
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-3 gap-3">
          <div className="col-span-2">
            <label className="block text-xs font-semibold text-slate-300 mb-1">Chủ đề bài học</label>
            <input
              type="text"
              required
              value={topicTitle}
              onChange={(e) => setTopicTitle(e.target.value)}
              className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-300 mb-1">Số câu</label>
            <input
              type="number"
              min={1}
              max={10}
              value={questionCount}
              onChange={(e) => setQuestionCount(Number(e.target.value))}
              className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm font-mono tabular-nums text-slate-100"
            />
          </div>
        </div>

        <div>
          <div className="flex items-center justify-between mb-1">
            <label className="text-xs font-semibold text-slate-300">Nội dung tài liệu giảng dạy</label>
            <label className="inline-flex items-center gap-1 text-xs font-semibold text-sky-400 cursor-pointer hover:underline">
              <FileText className="w-3.5 h-3.5" />
              <span>Tải tệp .txt/.md</span>
              <input type="file" accept=".txt,.md" onChange={handleFileUpload} className="hidden" />
            </label>
          </div>
          <textarea
            required
            rows={8}
            value={documentText}
            onChange={(e) => setDocumentText(e.target.value)}
            placeholder="Dán nội dung giáo án hoặc bài đọc sách giáo khoa lớp 7..."
            className="w-full px-3.5 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500 leading-relaxed"
          />
        </div>

        {errorMsg && (
          <div className="p-3 rounded-lg bg-rose-950/60 border border-rose-500/40 text-xs text-rose-200 font-medium">
            {errorMsg}
          </div>
        )}

        <button
          type="submit"
          disabled={generating}
          className="w-full flex items-center justify-center gap-2 py-2.5 px-4 bg-sky-600 hover:bg-sky-500 text-white font-semibold text-sm rounded-lg transition-colors disabled:opacity-50"
        >
          <Sparkles className="w-4 h-4" />
          <span>{generating ? 'AI đang biên soạn câu hỏi...' : 'Sinh bộ câu hỏi chuẩn Lớp 7'}</span>
        </button>
      </form>

      {/* Right Generated Review Panel */}
      <div className="lg:col-span-7 bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[#192B4E]">
          <div>
            <h3 className="text-base font-bold text-white">
              Xem trước & duyệt câu hỏi ({drafts.filter((d) => d.selected).length}/{drafts.length})
            </h3>
            <p className="text-xs text-slate-400 mt-0.5">
              Giáo viên kiểm duyệt trước khi đưa vào Ngân hàng câu hỏi chính thức
            </p>
          </div>
          {drafts.length > 0 && (
            <button
              type="button"
              disabled={saving}
              onClick={handleSaveToBank}
              className="inline-flex items-center gap-2 px-4 py-2 bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold rounded-lg disabled:opacity-50 whitespace-nowrap"
            >
              <Save className="w-4 h-4" />
              <span>{saving ? 'Đang lưu...' : 'Lưu các câu đã chọn vào Ngân hàng'}</span>
            </button>
          )}
        </div>

        {drafts.length === 0 ? (
          <div className="py-16 text-center">
            <p className="text-sm font-medium text-slate-300">
              Chưa có bộ câu hỏi nào được tạo trong phiên này.
            </p>
            <p className="text-xs text-slate-400 mt-1">
              Nhấn <strong className="text-slate-200">Sinh bộ câu hỏi chuẩn Lớp 7</strong> ở cột trái để AI phân tích tài liệu bài giảng.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-[#162647] mt-3">
            {drafts.map((q, idx) => (
              <div key={idx} className="py-4">
                <div className="flex items-start gap-3">
                  <input
                    type="checkbox"
                    checked={Boolean(q.selected)}
                    onChange={(e) =>
                      setDrafts((prev) =>
                        prev.map((item, i) =>
                          i === idx ? { ...item, selected: e.target.checked } : item
                        )
                      )
                    }
                    className="mt-1 w-4 h-4 accent-sky-500"
                  />
                  <div className="flex-1">
                    <div className="text-xs text-slate-400 font-medium mb-1">
                      Câu {idx + 1} · {DIFFICULTY_LABELS[q.difficulty]}
                    </div>
                    <p className="text-sm font-bold text-white leading-snug">{q.content}</p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 mt-3">
                      {q.options.map((opt) => (
                        <div
                          key={opt.option_key}
                          className={`px-3 py-2 rounded-lg border text-xs flex items-center gap-2 ${
                            opt.is_correct
                              ? 'bg-emerald-950/60 border-emerald-500/40 text-emerald-200 font-semibold'
                              : 'bg-[#071022] border-[#192C50] text-slate-300'
                          }`}
                        >
                          {opt.is_correct && <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />}
                          <span>
                            <strong>{opt.option_key}.</strong> {opt.content}
                          </span>
                        </div>
                      ))}
                    </div>
                    <p className="text-xs text-slate-300 mt-2.5">
                      <strong className="text-sky-400">Giải thích sư phạm:</strong> {q.explanation}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
