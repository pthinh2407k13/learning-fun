import React, { useCallback, useEffect, useState } from 'react';
import { Download, Edit3, Plus, Search, Trash2, Upload, X } from 'lucide-react';
import { apiRequest } from '../api/client';
import { useToast } from '../hooks/useToast';
import { ConfirmModal } from '../components/common/ConfirmModal';
import {
  DIFFICULTY_LABELS,
  QUESTION_TYPE_LABELS,
  type DifficultyLevel,
  type Lesson,
  type Question,
  type QuestionType,
  type Subject,
} from '../types/models';

interface CurriculumResponse {
  subjects: Subject[];
  lessons: Lesson[];
}

interface ParsedCsvRow {
  rowNum: number;
  content: string;
  difficulty: DifficultyLevel;
  options: Array<{ option_key: string; content: string; is_correct: boolean }>;
  explanation: string;
  error?: string;
}

export const QuestionBankPage: React.FC = () => {
  const { showToast } = useToast();
  const [questions, setQuestions] = useState<Question[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [lessons, setLessons] = useState<Lesson[]>([]);
  const [loading, setLoading] = useState(true);

  // Filters
  const [search, setSearch] = useState('');
  const [subjectFilter, setSubjectFilter] = useState('ALL');
  const [typeFilter, setTypeFilter] = useState('ALL');
  const [diffFilter, setDiffFilter] = useState('ALL');

  // Create/Edit Modal
  const [editorOpen, setEditorOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [formLessonId, setFormLessonId] = useState('');
  const [formType, setFormType] = useState<QuestionType>('SINGLE_CHOICE');
  const [formDifficulty, setFormDifficulty] = useState<DifficultyLevel>('MEDIUM');
  const [formContent, setFormContent] = useState('');
  const [formExplanation, setFormExplanation] = useState('');
  const [formOptions, setFormOptions] = useState([
    { option_key: 'A', content: '', is_correct: true },
    { option_key: 'B', content: '', is_correct: false },
    { option_key: 'C', content: '', is_correct: false },
    { option_key: 'D', content: '', is_correct: false },
  ]);
  const [saving, setSaving] = useState(false);

  // Delete confirmation
  const [deleteTarget, setDeleteTarget] = useState<Question | null>(null);
  const [deleting, setDeleting] = useState(false);

  // CSV Import Modal
  const [importOpen, setImportOpen] = useState(false);
  const [csvRows, setCsvRows] = useState<ParsedCsvRow[]>([]);
  const [importLessonId, setImportLessonId] = useState('');
  const [importing, setImporting] = useState(false);

  const loadQuestions = useCallback(async () => {
    setLoading(true);
    try {
      const params = new URLSearchParams();
      if (subjectFilter !== 'ALL') params.set('subject_id', subjectFilter);
      if (typeFilter !== 'ALL') params.set('type', typeFilter);
      if (diffFilter !== 'ALL') params.set('difficulty', diffFilter);
      if (search.trim()) params.set('search', search.trim());
      const res = await apiRequest<{ questions: Question[] }>(`/api/questions?${params.toString()}`);
      setQuestions(res.questions);
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể tải ngân hàng câu hỏi.', 'error');
    } finally {
      setLoading(false);
    }
  }, [subjectFilter, typeFilter, diffFilter, search, showToast]);

  useEffect(() => {
    apiRequest<CurriculumResponse>('/api/curriculum').then((res) => {
      setSubjects(res.subjects);
      setLessons(res.lessons);
      if (res.lessons[0]) {
        setFormLessonId(res.lessons[0].id);
        setImportLessonId(res.lessons[0].id);
      }
    });
  }, []);

  useEffect(() => {
    const t = setTimeout(() => {
      loadQuestions();
    }, 180);
    return () => clearTimeout(t);
  }, [loadQuestions]);

  const openCreateModal = () => {
    setEditingId(null);
    setFormLessonId(lessons[0]?.id || 'les-math-1');
    setFormType('SINGLE_CHOICE');
    setFormDifficulty('MEDIUM');
    setFormContent('');
    setFormExplanation('');
    setFormOptions([
      { option_key: 'A', content: '', is_correct: true },
      { option_key: 'B', content: '', is_correct: false },
      { option_key: 'C', content: '', is_correct: false },
      { option_key: 'D', content: '', is_correct: false },
    ]);
    setEditorOpen(true);
  };

  const openEditModal = (q: Question) => {
    setEditingId(q.id);
    setFormLessonId(q.lesson_id);
    setFormType(q.type);
    setFormDifficulty(q.difficulty);
    setFormContent(q.content);
    setFormExplanation(q.explanation);
    setFormOptions(
      q.options.map((o) => ({
        option_key: o.option_key,
        content: o.content,
        is_correct: o.is_correct,
      }))
    );
    setEditorOpen(true);
  };

  const handleSaveQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanedOptions = formOptions.filter((o) => o.content.trim().length > 0);
    if (cleanedOptions.length === 0) {
      showToast('Vui lòng nhập ít nhất một phương án trả lời.', 'error');
      return;
    }
    if (!cleanedOptions.some((o) => o.is_correct)) {
      showToast('Vui lòng đánh dấu ít nhất một đáp án đúng.', 'error');
      return;
    }

    setSaving(true);
    try {
      const payload = {
        lesson_id: formLessonId,
        type: formType,
        difficulty: formDifficulty,
        content: formContent,
        explanation: formExplanation,
        options: cleanedOptions,
      };
      if (editingId) {
        await apiRequest(`/api/questions/${editingId}`, {
          method: 'PUT',
          body: JSON.stringify(payload),
        });
        showToast('Đã cập nhật câu hỏi thành công.', 'success');
      } else {
        await apiRequest('/api/questions', {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        showToast('Đã thêm câu hỏi mới vào ngân hàng.', 'success');
      }
      setEditorOpen(false);
      loadQuestions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi lưu câu hỏi.', 'error');
    } finally {
      setSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleting(true);
    try {
      await apiRequest(`/api/questions/${deleteTarget.id}`, { method: 'DELETE' });
      showToast('Đã xóa câu hỏi khỏi ngân hàng.', 'success');
      setDeleteTarget(null);
      loadQuestions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Không thể xóa câu hỏi.', 'error');
    } finally {
      setDeleting(false);
    }
  };

  const handleExportCsv = () => {
    const header = ['STT', 'Mon_Hoc', 'Dang_Cau_Hoi', 'Do_Kho', 'Noi_Dung', 'Dap_An_Dung', 'Giai_Thich'];
    const rows = questions.map((q, i) => {
      const correct = q.options
        .filter((o) => o.is_correct)
        .map((o) => `${o.option_key}: ${o.content}`)
        .join(' | ');
      const escape = (s: string) => `"${String(s || '').replace(/"/g, '""')}"`;
      return [
        i + 1,
        escape(q.subject_name || ''),
        escape(QUESTION_TYPE_LABELS[q.type]),
        escape(DIFFICULTY_LABELS[q.difficulty]),
        escape(q.content),
        escape(correct),
        escape(q.explanation),
      ].join(',');
    });
    const csvContent = '\uFEFF' + [header.join(','), ...rows].join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `ngan-hang-cau-hoi-lop7-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
    showToast(`Đã xuất ${questions.length} câu hỏi ra tệp CSV.`, 'success');
  };

  const handleDownloadCsvTemplate = () => {
    const sample =
      '\uFEFFNoiDung,DapAnA,DapAnB,DapAnC,DapAnD,DapAnDung,DoKho,GiaiThich\n' +
      '"Kết quả của (-2)^3 bằng bao nhiêu?","-8","8","-6","6","A","EASY","(-2) x (-2) x (-2) = -8."\n' +
      '"Kí hiệu hóa học của nguyên tố Oxygen là gì?","Ox","O","Og","O2","B","EASY","Nguyên tố Oxygen có kí hiệu hóa học là O."';
    const blob = new Blob([sample], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'mau-import-cau-hoi-lop7.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  const handleCsvFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const lines = text
      .replace(/^\uFEFF/, '')
      .split(/\r?\n/)
      .filter((l) => l.trim().length > 0);

    const parsed: ParsedCsvRow[] = [];
    const splitCsvLine = (line: string): string[] => {
      const result: string[] = [];
      let current = '';
      let inQuotes = false;
      for (let i = 0; i < line.length; i++) {
        const ch = line[i];
        if (ch === '"' && line[i + 1] === '"') {
          current += '"';
          i++;
        } else if (ch === '"') {
          inQuotes = !inQuotes;
        } else if (ch === ',' && !inQuotes) {
          result.push(current.trim());
          current = '';
        } else {
          current += ch;
        }
      }
      result.push(current.trim());
      return result;
    };

    lines.slice(1).forEach((line, idx) => {
      const cols = splitCsvLine(line);
      const [content, a, b, c, d, correctKey, diffRaw, explanation] = cols;
      const key = (correctKey || '').toUpperCase();
      const diff = (['EASY', 'MEDIUM', 'HARD', 'GENIUS'].includes((diffRaw || '').toUpperCase())
        ? diffRaw.toUpperCase()
        : 'MEDIUM') as DifficultyLevel;
      let rowError: string | undefined;
      if (!content || !a || !b) {
        rowError = 'Thiếu nội dung câu hỏi hoặc phương án A/B';
      } else if (!['A', 'B', 'C', 'D'].includes(key)) {
        rowError = 'Cột DapAnDung phải là A, B, C hoặc D';
      }

      parsed.push({
        rowNum: idx + 2,
        content: content || '',
        difficulty: diff,
        explanation: explanation || 'Đáp án theo chuẩn chương trình GDPT 2018 lớp 7.',
        options: [
          { option_key: 'A', content: a || '', is_correct: key === 'A' },
          { option_key: 'B', content: b || '', is_correct: key === 'B' },
          ...(c ? [{ option_key: 'C', content: c, is_correct: key === 'C' }] : []),
          ...(d ? [{ option_key: 'D', content: d, is_correct: key === 'D' }] : []),
        ],
        error: rowError,
      });
    });

    setCsvRows(parsed);
  };

  const handleConfirmImport = async () => {
    const valid = csvRows.filter((r) => !r.error);
    if (valid.length === 0) {
      showToast('Không có dòng hợp lệ nào để nhập.', 'error');
      return;
    }
    setImporting(true);
    try {
      const res = await apiRequest<{ imported: number }>('/api/questions/import', {
        method: 'POST',
        body: JSON.stringify({
          questions: valid.map((v) => ({
            lesson_id: importLessonId,
            type: 'SINGLE_CHOICE',
            difficulty: v.difficulty,
            content: v.content,
            explanation: v.explanation,
            options: v.options,
          })),
        }),
      });
      showToast(`Đã nhập thành công ${res.imported} câu hỏi từ CSV!`, 'success');
      setImportOpen(false);
      setCsvRows([]);
      loadQuestions();
    } catch (err) {
      showToast(err instanceof Error ? err.message : 'Lỗi nhập CSV.', 'error');
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl p-6 space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-white">Ngân hàng câu hỏi chuẩn Lớp 7</h2>
            <p className="text-sm text-slate-400 mt-0.5">
              Chỉ giáo viên và quản trị viên xem được đáp án đúng.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <button
              type="button"
              onClick={() => {
                setCsvRows([]);
                setImportOpen(true);
              }}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#122344] hover:bg-[#192F59] border border-[#223B6B] rounded-lg whitespace-nowrap"
            >
              <Upload className="w-4 h-4" />
              <span>Nhập CSV</span>
            </button>
            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex items-center gap-2 px-3.5 py-2 text-xs font-semibold text-slate-200 bg-[#122344] hover:bg-[#192F59] border border-[#223B6B] rounded-lg whitespace-nowrap"
            >
              <Download className="w-4 h-4" />
              <span>Xuất CSV</span>
            </button>
            <button
              type="button"
              onClick={openCreateModal}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg whitespace-nowrap"
            >
              <Plus className="w-4 h-4" />
              <span>Thêm câu hỏi</span>
            </button>
          </div>
        </div>

        {/* Search & Filters */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-2">
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Tìm nội dung câu hỏi..."
              className="w-full pl-9 pr-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500"
            />
          </div>
          <select
            value={subjectFilter}
            onChange={(e) => setSubjectFilter(e.target.value)}
            className="px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
          >
            <option value="ALL">Tất cả môn học</option>
            {subjects.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
          >
            <option value="ALL">Tất cả dạng câu hỏi</option>
            {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((t) => (
              <option key={t} value={t}>
                {QUESTION_TYPE_LABELS[t]}
              </option>
            ))}
          </select>
          <select
            value={diffFilter}
            onChange={(e) => setDiffFilter(e.target.value)}
            className="px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
          >
            <option value="ALL">Tất cả mức độ</option>
            {(Object.keys(DIFFICULTY_LABELS) as DifficultyLevel[]).map((d) => (
              <option key={d} value={d}>
                {DIFFICULTY_LABELS[d]}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Question Table */}
      <div className="bg-[#0C1830] border border-[#1B2E54] rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-10 text-center text-sm text-slate-400">Đang tải danh sách câu hỏi...</div>
        ) : questions.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-400">
            Không tìm thấy câu hỏi nào phù hợp với bộ lọc hiện tại.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-[#192B4E] bg-[#081226] text-xs font-semibold text-slate-400">
                  <th className="py-3.5 px-5">Nội dung câu hỏi</th>
                  <th className="py-3.5 px-4">Môn / Dạng</th>
                  <th className="py-3.5 px-4">Mức độ</th>
                  <th className="py-3.5 px-4">Đáp án đúng</th>
                  <th className="py-3.5 px-5 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#162647]">
                {questions.map((q) => {
                  const correctPreview = q.options
                    .filter((o) => o.is_correct)
                    .map((o) => `${o.option_key}: ${o.content}`)
                    .join(' · ');

                  return (
                    <tr key={q.id} className="hover:bg-[#10203E] align-top">
                      <td className="py-3.5 px-5 max-w-md">
                        <p className="font-medium text-slate-100 leading-snug">{q.content}</p>
                        <p className="text-xs text-slate-400 mt-1 line-clamp-2">{q.explanation}</p>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <div className="text-xs font-semibold text-slate-200">{q.subject_name}</div>
                        <div className="text-xs text-slate-400 mt-0.5">
                          {QUESTION_TYPE_LABELS[q.type]}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 whitespace-nowrap text-xs font-medium text-slate-300">
                        {DIFFICULTY_LABELS[q.difficulty]}
                      </td>
                      <td className="py-3.5 px-4 max-w-xs text-xs text-emerald-400 font-medium">
                        {correctPreview}
                      </td>
                      <td className="py-3.5 px-5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditModal(q)}
                            className="p-2 text-slate-400 hover:text-sky-400 hover:bg-sky-500/15 rounded-lg"
                            aria-label="Chỉnh sửa câu hỏi"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            type="button"
                            onClick={() => setDeleteTarget(q)}
                            className="p-2 text-slate-400 hover:text-rose-400 hover:bg-rose-500/15 rounded-lg"
                            aria-label="Xóa câu hỏi"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit Question Modal */}
      {editorOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 overflow-y-auto">
          <div className="bg-[#0D1A33] border border-[#1E3259] rounded-2xl shadow-2xl max-w-2xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#192B4E]">
              <h3 className="text-lg font-bold text-white">
                {editingId ? 'Chỉnh sửa câu hỏi' : 'Thêm câu hỏi mới vào ngân hàng'}
              </h3>
              <button
                type="button"
                onClick={() => setEditorOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveQuestion} className="mt-5 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Bài học</label>
                  <select
                    value={formLessonId}
                    onChange={(e) => setFormLessonId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
                  >
                    {lessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Dạng câu hỏi</label>
                  <select
                    value={formType}
                    onChange={(e) => setFormType(e.target.value as QuestionType)}
                    className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
                  >
                    {(Object.keys(QUESTION_TYPE_LABELS) as QuestionType[]).map((t) => (
                      <option key={t} value={t}>
                        {QUESTION_TYPE_LABELS[t]}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">Mức độ</label>
                  <select
                    value={formDifficulty}
                    onChange={(e) => setFormDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
                  >
                    {(Object.keys(DIFFICULTY_LABELS) as DifficultyLevel[]).map((d) => (
                      <option key={d} value={d}>
                        {DIFFICULTY_LABELS[d]}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Nội dung câu hỏi
                </label>
                <textarea
                  required
                  rows={3}
                  value={formContent}
                  onChange={(e) => setFormContent(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500"
                  placeholder="Nhập câu hỏi chuẩn kiến thức Lớp 7..."
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-2">
                  Các phương án trả lời (tích chọn đáp án đúng)
                </label>
                <div className="space-y-2.5">
                  {formOptions.map((opt, idx) => (
                    <div key={idx} className="flex items-center gap-2.5">
                      <input
                        type="checkbox"
                        checked={opt.is_correct}
                        onChange={(e) => {
                          const checked = e.target.checked;
                          setFormOptions((prev) =>
                            prev.map((item, i) => {
                              if (formType === 'SINGLE_CHOICE' || formType === 'TRUE_FALSE') {
                                return { ...item, is_correct: i === idx ? checked : false };
                              }
                              return i === idx ? { ...item, is_correct: checked } : item;
                            })
                          );
                        }}
                        className="w-4 h-4 accent-emerald-500"
                        aria-label={`Đáp án ${opt.option_key} đúng`}
                      />
                      <input
                        type="text"
                        value={opt.option_key}
                        onChange={(e) =>
                          setFormOptions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, option_key: e.target.value } : item
                            )
                          )
                        }
                        className="w-16 px-2 py-2 bg-[#071022] border border-[#1E345E] rounded-lg font-mono text-xs text-center font-bold text-sky-400"
                      />
                      <input
                        type="text"
                        value={opt.content}
                        onChange={(e) =>
                          setFormOptions((prev) =>
                            prev.map((item, i) =>
                              i === idx ? { ...item, content: e.target.value } : item
                            )
                          )
                        }
                        placeholder={`Nội dung phương án ${opt.option_key}`}
                        className="flex-1 px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500"
                      />
                    </div>
                  ))}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">
                  Giải thích sư phạm (hiển thị sau khi học sinh trả lời)
                </label>
                <textarea
                  required
                  rows={2}
                  value={formExplanation}
                  onChange={(e) => setFormExplanation(e.target.value)}
                  className="w-full px-3.5 py-2.5 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100 placeholder:text-slate-500"
                  placeholder="Giải thích ngắn gọn giúp học sinh hiểu bản chất..."
                />
              </div>

              <div className="pt-3 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setEditorOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-200 bg-[#142547] hover:bg-[#1B315C] border border-[#233B6B] rounded-lg"
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={saving}
                  className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg disabled:opacity-50"
                >
                  {saving ? 'Đang lưu...' : editingId ? 'Lưu cập nhật' : 'Tạo câu hỏi'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* CSV Import Modal */}
      {importOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 overflow-y-auto">
          <div className="bg-[#0D1A33] border border-[#1E3259] rounded-2xl shadow-2xl max-w-3xl w-full p-6 my-8">
            <div className="flex items-center justify-between pb-4 border-b border-[#192B4E]">
              <h3 className="text-lg font-bold text-white">Nhập câu hỏi hàng loạt từ CSV</h3>
              <button
                type="button"
                onClick={() => setImportOpen(false)}
                className="p-1 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="mt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-[#071022] border border-[#192C50]">
                <p className="text-xs text-slate-300">
                  Tải tệp mẫu chuẩn gồm 8 cột (NoiDung, DapAnA..D, DapAnDung, DoKho, GiaiThich).
                </p>
                <button
                  type="button"
                  onClick={handleDownloadCsvTemplate}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-sky-300 bg-sky-500/15 border border-sky-500/30 rounded-lg hover:bg-sky-500/25"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>Tải file CSV mẫu</span>
                </button>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Gán vào bài học
                  </label>
                  <select
                    value={importLessonId}
                    onChange={(e) => setImportLessonId(e.target.value)}
                    className="w-full px-3 py-2 bg-[#071022] border border-[#1E345E] rounded-lg text-sm text-slate-100"
                  >
                    {lessons.map((l) => (
                      <option key={l.id} value={l.id}>
                        {l.title}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1">
                    Chọn tệp .CSV
                  </label>
                  <input
                    type="file"
                    accept=".csv,text/csv"
                    onChange={handleCsvFileChange}
                    className="w-full text-xs text-slate-300 file:mr-3 file:py-2 file:px-3 file:rounded-lg file:border-0 file:bg-sky-600 file:text-white file:font-semibold"
                  />
                </div>
              </div>

              {csvRows.length > 0 && (
                <div className="max-h-60 overflow-y-auto border border-[#192C50] rounded-xl bg-[#071022]">
                  <table className="w-full text-xs text-left">
                    <thead className="bg-[#0B172E] border-b border-[#192C50] text-slate-400">
                      <tr>
                        <th className="py-2 px-3">Dòng</th>
                        <th className="py-2 px-3">Nội dung</th>
                        <th className="py-2 px-3">Trạng thái kiểm tra</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#162647]">
                      {csvRows.map((row) => (
                        <tr key={row.rowNum}>
                          <td className="py-2 px-3 font-mono text-slate-400">{row.rowNum}</td>
                          <td className="py-2 px-3 text-slate-200">{row.content || '(Trống)'}</td>
                          <td className="py-2 px-3">
                            {row.error ? (
                              <span className="text-rose-400 font-semibold">{row.error}</span>
                            ) : (
                              <span className="text-emerald-400 font-semibold">Hợp lệ</span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => setImportOpen(false)}
                  className="px-4 py-2 text-sm font-medium text-slate-200 bg-[#142547] border border-[#233B6B] rounded-lg"
                >
                  Đóng
                </button>
                <button
                  type="button"
                  disabled={importing || csvRows.filter((r) => !r.error).length === 0}
                  onClick={handleConfirmImport}
                  className="px-5 py-2 text-sm font-semibold text-white bg-sky-600 hover:bg-sky-500 rounded-lg disabled:opacity-40"
                >
                  {importing
                    ? 'Đang lưu...'
                    : `Xác nhận nhập ${csvRows.filter((r) => !r.error).length} câu hợp lệ`}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      <ConfirmModal
        open={Boolean(deleteTarget)}
        title="Xác nhận xóa câu hỏi"
        description="Câu hỏi này sẽ bị xóa khỏi ngân hàng và các bài tập liên quan. Bạn có chắc chắn muốn tiếp tục?"
        confirmLabel="Xóa câu hỏi"
        loading={deleting}
        onConfirm={handleConfirmDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </div>
  );
};
