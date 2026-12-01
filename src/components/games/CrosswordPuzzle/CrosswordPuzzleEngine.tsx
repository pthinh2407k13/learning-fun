import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Grid3X3, Lightbulb, Send, XCircle } from 'lucide-react';
import type { SubmitAnswerResponse } from '../../../types/models';
import type { GameEngineProps } from '../types';
import {
  ConfettiBurst,
  FloatingXpPopup,
  GameMascotBanner,
  pickCheerMessage,
  type FloatingPopState,
  type MascotMood,
} from '../GameFeedbackFX';

export const CrosswordPuzzleEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [activeIdx, setActiveIdx] = useState(0);
  const [inputs, setInputs] = useState<Record<string, string>>({});
  const [results, setResults] = useState<Record<string, SubmitAnswerResponse>>({});
  const [submitting, setSubmitting] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [showTip, setShowTip] = useState(false);

  const [burstKey, setBurstKey] = useState(0);
  const [floatingPop, setFloatingPop] = useState<FloatingPopState | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState(
    'Gõ từng chữ cái để thắp sáng hàng ngang! Viết liền không dấu nhé bạn.'
  );

  const startedAtRef = useRef(Date.now());
  const activeQ = questions[activeIdx];
  const answeredCount = Object.keys(results).length;
  const allAnswered = answeredCount === questions.length;

  const getWordLength = (qIdx: number): number => {
    const q = questions[qIdx];
    const lenOpt = q?.options.find((o) => o.option_key === 'LENGTH');
    const n = Number(lenOpt?.option_content || 7);
    return Number.isFinite(n) && n > 0 ? n : 7;
  };

  const handleSubmitRow = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeQ || submitting || results[activeQ.question_id]) return;
    const raw = (inputs[activeQ.question_id] || '').trim();
    if (!raw) return;

    setSubmitting(true);
    try {
      const res = await onSubmitAnswer(activeQ.question_id, { text_answer: raw });
      setResults((prev) => ({ ...prev, [activeQ.question_id]: res }));
      setTotalScore(res.total_score);
      setShowTip(false);

      if (res.is_correct) {
        const nextStreak = streak + 1;
        setCorrectCount((c) => c + 1);
        setStreak(nextStreak);
        setBurstKey((k) => k + 1);
        if (nextStreak >= 2) sound.playCombo();
        else sound.playCorrect();
        setMascotMood(nextStreak >= 2 ? 'combo' : 'happy');
        setMascotMsg(`Hàng ngang số ${activeIdx + 1} sáng rực rồi! ${pickCheerMessage('happy', activeIdx)}`);
        setFloatingPop({
          id: Date.now(),
          text: `+${res.earned_points} XP`,
          subtext: `Mở hàng #${activeIdx + 1}`,
          tone: 'emerald',
        });
      } else {
        setStreak(0);
        sound.playWrong();
        setMascotMood('encourage');
        setMascotMsg(`Từ khóa là "${res.correct_keys[0]}". Ghi nhớ để giải các hàng tiếp theo nhé!`);
      }

      const nextUnanswered = questions.findIndex(
        (q, i) => i !== activeIdx && !results[q.question_id] && q.question_id !== activeQ.question_id
      );
      if (nextUnanswered !== -1) {
        setTimeout(() => setActiveIdx(nextUnanswered), 850);
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleComplete = () => {
    sound.playComplete();
    const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    onFinish(totalScore, correctCount, elapsed);
  };

  return (
    <div className="relative bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl p-5 sm:p-7 overflow-hidden">
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cyan-500/15">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-teal-500/15 border border-teal-400/35 text-teal-300 flex items-center justify-center">
            <Grid3X3 className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-extrabold text-white">Ô chữ kiến thức Lớp 7</h2>
            <p className="text-xs text-slate-400">
              Chọn từng hàng ngang và nhập từ khóa viết liền không dấu ({answeredCount}/{questions.length} hàng)
            </p>
          </div>
        </div>
        <div className="font-mono tabular-nums text-lg font-extrabold text-teal-400">{totalScore} XP</div>
      </div>

      <div className="mt-4">
        <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />
      </div>

      {/* Visual Crossword Rows */}
      <div className="my-5 space-y-2.5 overflow-x-auto pb-1">
        {questions.map((q, idx) => {
          const wordLen = getWordLength(idx);
          const res = results[q.question_id];
          const displayWord = res
            ? (res.correct_keys[0] || inputs[q.question_id] || '').toUpperCase()
            : (inputs[q.question_id] || '').replace(/\s+/g, '').toUpperCase();
          const isCurrent = idx === activeIdx;

          return (
            <button
              key={q.question_id}
              type="button"
              onClick={() => {
                sound.playClick();
                setActiveIdx(idx);
                setShowTip(false);
              }}
              className={`w-full flex items-center gap-3 p-2.5 rounded-xl border text-left transition-colors ${
                isCurrent
                  ? 'bg-teal-500/12 border-teal-400/70'
                  : 'bg-[#051022] border-cyan-500/20 hover:border-cyan-400/45'
              }`}
            >
              <span className="w-7 h-7 rounded-md bg-[#08172E] border border-cyan-500/30 text-cyan-300 font-mono text-xs font-bold flex items-center justify-center shrink-0">
                {idx + 1}
              </span>

              <div className="flex items-center gap-1.5 flex-wrap">
                {Array.from({ length: wordLen }).map((_, cellIdx) => {
                  const char = displayWord[cellIdx] || '';
                  const isKeyCol = cellIdx === 1;
                  let cellStyle = 'bg-[#08172E] border-cyan-500/25 text-slate-100';
                  if (res?.is_correct) {
                    cellStyle = 'bg-emerald-500/20 border-emerald-400 text-emerald-200';
                  } else if (res && !res.is_correct) {
                    cellStyle = 'bg-rose-950/70 border-rose-500/70 text-rose-200';
                  } else if (isKeyCol) {
                    cellStyle = 'bg-amber-500/15 border-amber-400/60 text-amber-300';
                  }
                  return (
                    <motion.span
                      key={cellIdx}
                      animate={char ? { scale: [1, 1.12, 1] } : { scale: 1 }}
                      transition={{ duration: 0.16 }}
                      className={`w-8 h-9 sm:w-9 sm:h-10 rounded-md border flex items-center justify-center font-mono font-extrabold text-sm ${cellStyle}`}
                    >
                      {char}
                    </motion.span>
                  );
                })}
              </div>

              <div className="ml-auto shrink-0">
                {res?.is_correct && <CheckCircle2 className="w-5 h-5 text-emerald-400" />}
                {res && !res.is_correct && <XCircle className="w-5 h-5 text-rose-400" />}
              </div>
            </button>
          );
        })}
      </div>

      {/* Active Row Clue & Input */}
      {activeQ && (
        <div className="p-5 rounded-xl bg-[#051022] border border-cyan-500/20">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
            <div className="text-xs font-bold text-teal-400">
              Hàng ngang số {activeIdx + 1} · {getWordLength(activeIdx)} chữ cái ·{' '}
              {activeQ.subject_name || 'Lớp 7'}
            </div>
            {!results[activeQ.question_id] && (
              <button
                type="button"
                onClick={() => {
                  sound.playClick();
                  setShowTip((v) => !v);
                }}
                className="inline-flex items-center gap-1 text-xs font-semibold text-amber-300 hover:text-amber-200"
              >
                <Lightbulb className="w-3.5 h-3.5" />
                <span>{showTip ? 'Ẩn mẹo giải' : 'Xem mẹo giải'}</span>
              </button>
            )}
          </div>

          <p className="text-base font-semibold text-white leading-relaxed mb-3">
            {activeQ.content}
          </p>

          {showTip && !results[activeQ.question_id] && (
            <p className="mb-3 text-xs text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-lg px-3 py-2">
              Mẹo: Đáp án gồm đúng <strong>{getWordLength(activeIdx)} chữ cái</strong> thuộc bài{' '}
              <strong>{activeQ.lesson_title || activeQ.subject_name || 'Lớp 7'}</strong>, viết liền không dấu cách (ví dụ: QUANGHOP).
            </p>
          )}

          {!results[activeQ.question_id] ? (
            <form onSubmit={handleSubmitRow} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={inputs[activeQ.question_id] || ''}
                onChange={(e) =>
                  setInputs((prev) => ({
                    ...prev,
                    [activeQ.question_id]: e.target.value.toUpperCase(),
                  }))
                }
                placeholder={`Nhập đáp án (${getWordLength(activeIdx)} chữ cái, viết liền không dấu)...`}
                className="flex-1 px-4 py-2.5 bg-[#08172E] border border-cyan-500/30 rounded-xl font-mono text-sm uppercase tracking-wider text-white placeholder:text-slate-500 focus:outline-none focus:border-teal-400"
              />
              <button
                type="submit"
                disabled={submitting || !(inputs[activeQ.question_id] || '').trim()}
                className="flex items-center justify-center gap-2 px-5 py-2.5 bg-gradient-to-r from-teal-500 to-emerald-500 hover:from-teal-400 hover:to-emerald-400 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-50 whitespace-nowrap"
              >
                <Send className="w-4 h-4" />
                <span>{submitting ? 'Đang kiểm tra...' : 'Giải ô chữ'}</span>
              </button>
            </form>
          ) : (
            <div
              className={`p-3.5 rounded-xl border text-sm ${
                results[activeQ.question_id].is_correct
                  ? 'bg-emerald-950/60 border-emerald-400/45 text-emerald-100'
                  : 'bg-rose-950/60 border-rose-500/45 text-rose-100'
              }`}
            >
              <p className="font-bold">
                {results[activeQ.question_id].is_correct
                  ? `Chính xác! +${results[activeQ.question_id].earned_points} XP`
                  : `Đáp án đúng: ${results[activeQ.question_id].correct_keys[0]}`}
              </p>
              <p className="text-slate-200 mt-1">{results[activeQ.question_id].explanation}</p>
            </div>
          )}
        </div>
      )}

      {allAnswered && (
        <div className="mt-5 flex justify-end">
          <button
            type="button"
            onClick={handleComplete}
            className="px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-sm rounded-xl transition-all"
          >
            Hoàn thành bảng ô chữ & nhận tổng điểm
          </button>
        </div>
      )}
    </div>
  );
};
