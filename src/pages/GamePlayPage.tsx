import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import {
  ArrowLeft,
  BookOpen,
  CheckCircle2,
  Clock,
  Gamepad2,
  Layers,
  Play,
  RotateCcw,
  SlidersHorizontal,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import { useAuth } from '../hooks/useAuth';
import { useSound } from '../hooks/useSound';
import { useToast } from '../hooks/useToast';
import {
  DIFFICULTY_LABELS,
  GAME_CATALOG,
  type DifficultyLevel,
  type GameSession,
  type GameType,
  type StudentQuestion,
  type Subject,
  type SubmitAnswerResponse,
} from '../types/models';
import { ArenaGameEngine } from '../components/games/ArenaGame/ArenaGameEngine';
import { SpeedRaceGameEngine } from '../components/games/SpeedRaceGame/SpeedRaceGameEngine';
import { SecretDecoderEngine } from '../components/games/SecretDecoder/SecretDecoderEngine';
import { SmartMatchEngine } from '../components/games/SmartMatch/SmartMatchEngine';
import { Challenge60sEngine } from '../components/games/Challenge60s/Challenge60sEngine';
import { CrosswordPuzzleEngine } from '../components/games/CrosswordPuzzle/CrosswordPuzzleEngine';
import { DiscoveryMapEngine } from '../components/games/DiscoveryMap/DiscoveryMapEngine';
import { KnowledgeLabEngine } from '../components/games/KnowledgeLab/KnowledgeLabEngine';
import { ConfettiBurst, VictoryStars } from '../components/games/GameFeedbackFX';

interface StartSessionResponse {
  session: GameSession;
  questions: StudentQuestion[];
}

type DifficultyOption = 'ALL' | DifficultyLevel;

const LOBBY_DIFFICULTIES: Array<{
  value: DifficultyOption;
  label: string;
  desc: string;
  xpNote: string;
  activeBorder: string;
  badgeClass: string;
}> = [
  {
    value: 'ALL',
    label: 'Tổng hợp',
    desc: 'Trộn nhiều mức độ câu hỏi',
    xpNote: '10 - 25 XP',
    activeBorder: 'border-cyan-400/70 bg-cyan-500/12 shadow-[0_0_20px_-6px_rgba(34,211,238,0.45)]',
    badgeClass: 'text-cyan-300',
  },
  {
    value: 'EASY',
    label: 'Nhận biết',
    desc: 'Kiến thức nền tảng cơ bản',
    xpNote: '10 XP / câu',
    activeBorder: 'border-emerald-400/70 bg-emerald-500/12 shadow-[0_0_20px_-6px_rgba(16,185,129,0.4)]',
    badgeClass: 'text-emerald-300',
  },
  {
    value: 'MEDIUM',
    label: 'Thông hiểu',
    desc: 'Hiểu bản chất & giải thích',
    xpNote: '15 XP / câu',
    activeBorder: 'border-sky-400/70 bg-sky-500/12 shadow-[0_0_20px_-6px_rgba(56,189,248,0.4)]',
    badgeClass: 'text-sky-300',
  },
  {
    value: 'HARD',
    label: 'Vận dụng',
    desc: 'Áp dụng giải bài tập thực tế',
    xpNote: '20 XP / câu',
    activeBorder: 'border-amber-400/70 bg-amber-500/12 shadow-[0_0_20px_-6px_rgba(245,158,11,0.4)]',
    badgeClass: 'text-amber-300',
  },
  {
    value: 'GENIUS',
    label: 'Nâng cao',
    desc: 'Tư duy sâu & câu hỏi thử thách',
    xpNote: '25 XP / câu',
    activeBorder: 'border-purple-400/70 bg-purple-500/12 shadow-[0_0_20px_-6px_rgba(168,85,247,0.4)]',
    badgeClass: 'text-purple-300',
  },
];

export const GamePlayPage: React.FC = () => {
  const { gameType } = useParams<{ gameType: string }>();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { syncXpLevel, getDefaultHomePath } = useAuth();
  const { showToast } = useToast();
  const sound = useSound();

  const assignmentId = searchParams.get('assignmentId');
  const initialSubjectId = searchParams.get('subjectId') || 'ALL';
  const rawParamDiff = (searchParams.get('difficulty') || 'ALL').toUpperCase();
  const initialDifficulty: DifficultyOption = ['ALL', 'EASY', 'MEDIUM', 'HARD', 'GENIUS'].includes(
    rawParamDiff
  )
    ? (rawParamDiff as DifficultyOption)
    : 'ALL';

  const normalizedGameType = (gameType || 'ARENA').toUpperCase() as GameType;
  const gameMeta = GAME_CATALOG.find((g) => g.type === normalizedGameType) || GAME_CATALOG[0];

  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>(initialSubjectId);
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyOption>(initialDifficulty);

  const [hasStarted, setHasStarted] = useState(false);
  const [session, setSession] = useState<GameSession | null>(null);
  const [questions, setQuestions] = useState<StudentQuestion[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [summary, setSummary] = useState<{
    finalScore: number;
    correctCount: number;
    elapsedSeconds: number;
  } | null>(null);

  useEffect(() => {
    apiRequest<{ subjects: Subject[] }>('/api/curriculum')
      .then((res) => setSubjects(res.subjects))
      .catch(() => {});
  }, []);

  // Reset lobby whenever route gameType or assignmentId changes
  useEffect(() => {
    setHasStarted(false);
    setSession(null);
    setQuestions([]);
    setSummary(null);
    setError(null);
    setSelectedSubject(searchParams.get('subjectId') || 'ALL');
    const diffParam = (searchParams.get('difficulty') || 'ALL').toUpperCase();
    setSelectedDifficulty(
      ['ALL', 'EASY', 'MEDIUM', 'HARD', 'GENIUS'].includes(diffParam)
        ? (diffParam as DifficultyOption)
        : 'ALL'
    );
  }, [normalizedGameType, assignmentId, searchParams]);

  const startSession = useCallback(async () => {
    setHasStarted(true);
    setLoading(true);
    setError(null);
    setSummary(null);
    try {
      const data = await apiRequest<StartSessionResponse>('/api/game-sessions/start', {
        method: 'POST',
        body: JSON.stringify({
          game_type: normalizedGameType,
          assignment_id: assignmentId || undefined,
          subject_id: !assignmentId && selectedSubject !== 'ALL' ? selectedSubject : undefined,
          difficulty: !assignmentId ? selectedDifficulty : undefined,
        }),
      });
      setSession(data.session);
      setQuestions(data.questions);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Không thể khởi tạo phiên trò chơi.');
    } finally {
      setLoading(false);
    }
  }, [normalizedGameType, assignmentId, selectedSubject, selectedDifficulty]);

  const handleReturnToLobby = () => {
    setHasStarted(false);
    setSession(null);
    setQuestions([]);
    setSummary(null);
    setError(null);
  };

  const handleSubmitAnswer = useCallback(
    async (questionId: string, payload: Record<string, unknown>): Promise<SubmitAnswerResponse> => {
      if (!session) throw new Error('Phiên trò chơi chưa sẵn sàng.');
      const res = await apiRequest<SubmitAnswerResponse>(
        `/api/game-sessions/${session.id}/submit-answer`,
        {
          method: 'POST',
          body: JSON.stringify({ question_id: questionId, ...payload }),
        }
      );
      syncXpLevel(res.new_xp, res.new_level);
      return res;
    },
    [session, syncXpLevel]
  );

  const handleFinish = useCallback(
    async (finalScore: number, correctCount: number, elapsedSeconds: number) => {
      setSummary({ finalScore, correctCount, elapsedSeconds });
      if (session) {
        try {
          await apiRequest(`/api/game-sessions/${session.id}/complete`, {
            method: 'POST',
            body: JSON.stringify({ time_spent_seconds: elapsedSeconds }),
          });
          showToast(`Hoàn thành phiên chơi! Bạn nhận được ${finalScore} XP.`, 'success');
        } catch {
          // summary still displayed
        }
      }
    },
    [session, showToast]
  );

  const selectedSubjectName =
    selectedSubject === 'ALL'
      ? 'Tất cả môn Lớp 7'
      : subjects.find((s) => s.id === selectedSubject)?.name || 'Môn đã chọn';

  const selectedDifficultyLabel =
    selectedDifficulty === 'ALL' ? 'Tổng hợp' : DIFFICULTY_LABELS[selectedDifficulty];

  const renderEngine = () => {
    if (!session || questions.length === 0) return null;
    const props = {
      sessionId: session.id,
      questions,
      onSubmitAnswer: handleSubmitAnswer,
      onFinish: handleFinish,
      sound,
    };

    switch (session.game_type) {
      case 'RACE':
        return <SpeedRaceGameEngine {...props} />;
      case 'DECODE':
        return <SecretDecoderEngine {...props} />;
      case 'MATCH':
        return <SmartMatchEngine {...props} />;
      case 'CHALLENGE_60S':
        return <Challenge60sEngine {...props} />;
      case 'CROSSWORD':
        return <CrosswordPuzzleEngine {...props} />;
      case 'MAP_EXP':
        return <DiscoveryMapEngine {...props} />;
      case 'LAB':
        return <KnowledgeLabEngine {...props} />;
      case 'ARENA':
      default:
        return <ArenaGameEngine {...props} />;
    }
  };

  return (
    <div className="space-y-6">
      {/* Top Game Control Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => navigate(-1)}
            className="flex items-center gap-1.5 px-3 py-2 rounded-xl bg-[#071529] border border-cyan-500/25 text-xs sm:text-sm font-semibold text-slate-200 hover:border-cyan-400/50 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Quay lại</span>
          </button>
          <div>
            <h2 className="text-base sm:text-lg font-extrabold text-white">{gameMeta.title}</h2>
            <p className="text-xs text-slate-400">
              {session?.assignment_title
                ? session.assignment_title
                : assignmentId
                  ? 'Bài tập được giao'
                  : `${selectedSubjectName} · Mức độ: ${selectedDifficultyLabel}`}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={sound.toggleMute}
          className="flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#071529] border border-cyan-500/25 text-xs font-semibold text-slate-200 hover:border-cyan-400/50 transition-colors"
        >
          {sound.muted ? (
            <VolumeX className="w-4 h-4 text-slate-500" />
          ) : (
            <Volume2 className="w-4 h-4 text-cyan-400" />
          )}
          <span>{sound.muted ? 'Đang tắt âm' : 'Âm thanh bật'}</span>
        </button>
      </div>

      {/* Pre-Game Lobby: Choose Subject & Difficulty + Explicit Start Button */}
      {!hasStarted && (
        <section className="max-w-3xl mx-auto bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/30 rounded-2xl p-6 sm:p-7 shadow-[0_0_40px_-16px_rgba(6,182,212,0.28)] space-y-6">
          <div className="flex items-start gap-4 pb-5 border-b border-cyan-500/15">
            <div className="w-12 h-12 rounded-xl bg-cyan-500/15 border border-cyan-400/35 text-cyan-300 flex items-center justify-center shrink-0">
              <Gamepad2 className="w-6 h-6" />
            </div>
            <div className="min-w-0">
              <h3 className="text-xl font-extrabold text-white">{gameMeta.title}</h3>
              <p className="text-sm text-slate-300 mt-1">{gameMeta.subtitle}</p>
            </div>
          </div>

          {!assignmentId ? (
            <>
              {/* Subject Selection */}
              <div className="space-y-2.5">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
                  <BookOpen className="w-3.5 h-3.5" />
                  <span>Chọn môn học</span>
                </label>
                <div className="flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedSubject('ALL')}
                    className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                      selectedSubject === 'ALL'
                        ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200'
                        : 'bg-[#051022] border-cyan-500/20 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                    }`}
                  >
                    Tất cả môn
                  </button>
                  {subjects.map((sub) => (
                    <button
                      key={sub.id}
                      type="button"
                      onClick={() => setSelectedSubject(sub.id)}
                      className={`px-3.5 py-2 rounded-xl text-xs font-bold border transition-all ${
                        selectedSubject === sub.id
                          ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200'
                          : 'bg-[#051022] border-cyan-500/20 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                      }`}
                    >
                      {sub.name.replace(' 7', '')}
                    </button>
                  ))}
                </div>
              </div>

              {/* Difficulty Level Selection */}
              <div className="space-y-2.5">
                <label className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-cyan-400">
                  <Layers className="w-3.5 h-3.5" />
                  <span>Chọn mức độ câu hỏi</span>
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
                  {LOBBY_DIFFICULTIES.map((lvl) => {
                    const isSelected = selectedDifficulty === lvl.value;
                    return (
                      <button
                        key={lvl.value}
                        type="button"
                        onClick={() => setSelectedDifficulty(lvl.value)}
                        className={`text-left p-3.5 rounded-xl border transition-all ${
                          isSelected
                            ? lvl.activeBorder
                            : 'bg-[#051022] border-cyan-500/15 hover:border-cyan-400/40'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span className="text-sm font-bold text-white">{lvl.label}</span>
                          <span className={`text-[11px] font-mono font-bold ${lvl.badgeClass}`}>
                            {lvl.xpNote}
                          </span>
                        </div>
                        <p className="text-xs text-slate-400 mt-1">{lvl.desc}</p>
                      </button>
                    );
                  })}
                </div>
              </div>
            </>
          ) : (
            <div className="p-4 rounded-xl bg-[#051022] border border-cyan-500/20 text-sm text-slate-300">
              Bạn đang chuẩn bị làm <strong className="text-white">bài tập giáo viên giao</strong>. Đồng hồ đếm ngược chỉ bắt đầu chạy sau khi bạn nhấn nút <strong className="text-emerald-400">Bắt đầu làm bài</strong> bên dưới.
            </div>
          )}

          {/* Primary Start Action */}
          <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-400">
              Đồng hồ chỉ bắt đầu đếm khi bạn nhấn nút bắt đầu.
            </p>
            <button
              type="button"
              onClick={startSession}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-xl bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-extrabold text-sm shadow-lg shadow-emerald-500/25 transition-all active:scale-[0.98]"
            >
              <Play className="w-4 h-4 fill-current" />
              <span>{assignmentId ? 'Bắt đầu làm bài' : 'Bắt đầu chơi'}</span>
            </button>
          </div>
        </section>
      )}

      {hasStarted && loading && (
        <div className="bg-[#08172E] border border-cyan-500/25 rounded-2xl p-12 flex flex-col items-center justify-center gap-3">
          <div className="w-9 h-9 rounded-full border-2 border-cyan-500/20 border-t-cyan-400 animate-spin" />
          <p className="text-sm font-medium text-slate-300">
            Đang tải bộ câu hỏi mức độ {selectedDifficultyLabel}...
          </p>
        </div>
      )}

      {hasStarted && error && !loading && (
        <div className="bg-[#08172E] border border-rose-500/40 rounded-2xl p-8 text-center">
          <p className="text-base font-bold text-rose-300">{error}</p>
          <div className="mt-5 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={handleReturnToLobby}
              className="px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-white text-sm font-semibold"
            >
              Chọn lại mức độ
            </button>
            <button
              type="button"
              onClick={() => navigate('/games')}
              className="px-4 py-2 rounded-xl bg-[#071529] border border-cyan-500/25 text-slate-200 text-sm font-semibold"
            >
              Về danh sách 8 trò chơi
            </button>
          </div>
        </div>
      )}

      {hasStarted && !loading && !error && summary && (() => {
        const accuracyPct =
          questions.length > 0 ? Math.round((summary.correctCount / questions.length) * 100) : 0;
        const rankTitle =
          accuracyPct >= 85
            ? 'Siêu sao Tri thức Lớp 7!'
            : accuracyPct >= 60
              ? 'Phong độ Xuất sắc!'
              : 'Chiến binh Kiên trì!';

        return (
          <div className="relative bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/30 rounded-2xl p-8 max-w-2xl mx-auto text-center overflow-hidden shadow-[0_0_40px_-14px_rgba(16,185,129,0.3)]">
            <ConfettiBurst burstKey={summary.finalScore + summary.elapsedSeconds + 1} />
            <VictoryStars accuracyPct={accuracyPct} />

            <p className="text-xs font-extrabold uppercase tracking-wider text-amber-400 mb-1">
              {rankTitle}
            </p>
            <h3 className="text-2xl font-extrabold text-white">Hoàn thành {gameMeta.title}!</h3>
            <p className="text-sm text-slate-300 mt-1.5">
              Độ chính xác <strong className="text-emerald-400 font-mono">{accuracyPct}%</strong> · Kết quả đã được cập nhật vào bảng xếp hạng môn học.
            </p>

            <div className="grid grid-cols-3 gap-4 my-7">
              <div className="p-4 rounded-xl bg-[#051022] border border-cyan-500/20">
                <div className="text-xs text-slate-400">Điểm nhận được</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-cyan-400">
                  +{summary.finalScore} XP
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#051022] border border-cyan-500/20">
                <div className="text-xs text-slate-400">Số câu đúng</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-emerald-400 flex items-center justify-center gap-1">
                  <CheckCircle2 className="w-5 h-5" />
                  {summary.correctCount}/{questions.length}
                </div>
              </div>
              <div className="p-4 rounded-xl bg-[#051022] border border-cyan-500/20">
                <div className="text-xs text-slate-400">Thời gian</div>
                <div className="mt-1 text-2xl font-bold font-mono tabular-nums text-white flex items-center justify-center gap-1">
                  <Clock className="w-5 h-5 text-slate-400" />
                  {summary.elapsedSeconds}s
                </div>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={startSession}
                className="flex items-center gap-2 px-5 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-sm rounded-xl"
              >
                <RotateCcw className="w-4 h-4" />
                <span>Chơi lại ngay</span>
              </button>
              {!assignmentId && (
                <button
                  type="button"
                  onClick={handleReturnToLobby}
                  className="flex items-center gap-2 px-5 py-2.5 bg-[#071A32] hover:bg-[#0D2748] border border-cyan-500/35 text-cyan-200 font-semibold text-sm rounded-xl"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span>Đổi mức độ / môn</span>
                </button>
              )}
              <button
                type="button"
                onClick={() => navigate('/games')}
                className="px-5 py-2.5 bg-[#051022] hover:bg-[#0C1E3A] border border-cyan-500/20 text-slate-200 font-semibold text-sm rounded-xl"
              >
                Chọn trò chơi khác
              </button>
              <button
                type="button"
                onClick={() => navigate(getDefaultHomePath())}
                className="px-5 py-2.5 bg-[#051022] hover:bg-[#0C1E3A] border border-cyan-500/20 text-slate-300 font-semibold text-sm rounded-xl"
              >
                Về trang chủ
              </button>
            </div>
          </div>
        );
      })()}

      {hasStarted && !loading && !error && !summary && renderEngine()}
    </div>
  );
};
