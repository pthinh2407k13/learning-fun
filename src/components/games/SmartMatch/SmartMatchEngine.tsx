import React, { useMemo, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Link2, RotateCcw, Sparkles, XCircle } from 'lucide-react';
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

const PAIR_PALETTE = [
  { card: 'bg-cyan-500/15 border-cyan-400/70 text-cyan-100', badge: 'bg-cyan-500 text-slate-950' },
  { card: 'bg-emerald-500/15 border-emerald-400/70 text-emerald-100', badge: 'bg-emerald-500 text-slate-950' },
  { card: 'bg-amber-500/15 border-amber-400/70 text-amber-100', badge: 'bg-amber-400 text-slate-950' },
  { card: 'bg-purple-500/15 border-purple-400/70 text-purple-100', badge: 'bg-purple-400 text-slate-950' },
];

export const SmartMatchEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [selectedLeft, setSelectedLeft] = useState<string | null>(null);
  const [pairs, setPairs] = useState<Record<string, string>>({});
  const [feedback, setFeedback] = useState<SubmitAnswerResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);

  const [burstKey, setBurstKey] = useState(0);
  const [floatingPop, setFloatingPop] = useState<FloatingPopState | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState(
    'Chạm một thẻ ở Cột A rồi nối sang thẻ tương ứng ở Cột B để thắp sáng mạch tri thức!'
  );

  const startedAtRef = useRef(Date.now());
  const currentQ = questions[currentIndex];

  const { leftItems, rightItems } = useMemo(() => {
    const left = currentQ.options.filter((o) => o.option_key.startsWith('L'));
    const right = currentQ.options.filter((o) => o.option_key.startsWith('R'));
    return { leftItems: left, rightItems: right };
  }, [currentQ]);

  const handleSelectLeft = (leftId: string) => {
    if (feedback) return;
    sound.playClick();
    setSelectedLeft((prev) => (prev === leftId ? null : leftId));
  };

  const handleSelectRight = (rightId: string) => {
    if (feedback || !selectedLeft) return;
    sound.playClick();
    setPairs((prev) => {
      const next = { ...prev };
      Object.keys(next).forEach((k) => {
        if (next[k] === rightId) delete next[k];
      });
      next[selectedLeft] = rightId;
      return next;
    });
    setSelectedLeft(null);
  };

  const handleResetPairs = () => {
    if (feedback) return;
    sound.playClick();
    setPairs({});
    setSelectedLeft(null);
  };

  const handleVerify = async () => {
    if (submitting || feedback) return;
    setSubmitting(true);
    try {
      const pairList = Object.entries(pairs).map(([left_id, right_id]) => ({
        left_id,
        right_id,
      }));
      const res = await onSubmitAnswer(currentQ.question_id, { pairs: pairList });
      setFeedback(res);
      setTotalScore(res.total_score);
      if (res.is_correct) {
        const nextStreak = streak + 1;
        setCorrectCount((c) => c + 1);
        setStreak(nextStreak);
        setBurstKey((k) => k + 1);
        sound.playCombo();
        setMascotMood(nextStreak >= 2 ? 'combo' : 'happy');
        setMascotMsg('Mạch tri thức khớp 100%! Trí nhớ của bạn đỉnh thật sự!');
        setFloatingPop({
          id: Date.now(),
          text: `+${res.earned_points} XP`,
          subtext: 'Khớp hoàn hảo!',
          tone: 'emerald',
        });
      } else {
        setStreak(0);
        sound.playWrong();
        setMascotMood('encourage');
        setMascotMsg(pickCheerMessage('encourage', currentIndex));
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    sound.playClick();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setPairs({});
      setSelectedLeft(null);
      setFeedback(null);
      setMascotMood('idle');
      setMascotMsg(`Vòng ghép đôi ${currentIndex + 2}/${questions.length} bắt đầu!`);
    } else {
      sound.playComplete();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onFinish(totalScore, correctCount, elapsed);
    }
  };

  const pairCount = Object.keys(pairs).length;
  const allPaired = pairCount === leftItems.length && leftItems.length > 0;

  return (
    <div className="relative bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl p-5 sm:p-7 overflow-hidden">
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-cyan-500/15">
        <div>
          <p className="text-xs text-slate-400">
            Vòng nối cặp {currentIndex + 1} / {questions.length} · {currentQ.subject_name || 'Lớp 7'} ·{' '}
            <span className="text-cyan-300 font-semibold">
              Đã nối {pairCount}/{leftItems.length} cặp
            </span>
          </p>
          <h2 className="text-lg sm:text-xl font-extrabold text-white mt-1">{currentQ.content}</h2>
        </div>
        <div className="flex items-center gap-3">
          <span className="font-mono tabular-nums font-extrabold text-cyan-400 text-lg">
            {totalScore} XP
          </span>
          {!feedback && pairCount > 0 && (
            <button
              type="button"
              onClick={handleResetPairs}
              className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-slate-300 bg-[#051022] border border-cyan-500/25 hover:border-cyan-400 hover:text-white rounded-lg transition-colors"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Nối lại</span>
            </button>
          )}
        </div>
      </div>

      <div className="my-4">
        <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Column A */}
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Cột A — Khái niệm / Sự kiện
          </div>
          {leftItems.map((item, idx) => {
            const pairedRightId = pairs[item.option_id];
            const isSelected = selectedLeft === item.option_id;
            const pairNumber = idx + 1;
            const palette = PAIR_PALETTE[idx % PAIR_PALETTE.length];

            return (
              <motion.button
                key={item.option_id}
                type="button"
                whileHover={feedback ? undefined : { scale: 1.01 }}
                whileTap={feedback ? undefined : { scale: 0.985 }}
                disabled={Boolean(feedback)}
                onClick={() => handleSelectLeft(item.option_id)}
                className={`w-full p-4 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${
                  isSelected
                    ? 'bg-indigo-500/20 border-indigo-400 text-white ring-2 ring-indigo-400/35'
                    : pairedRightId
                      ? palette.card
                      : 'bg-[#051022] border-cyan-500/20 text-slate-100 hover:border-cyan-400 hover:bg-[#0B203F]'
                }`}
              >
                <div className="flex items-center gap-3">
                  <span
                    className={`w-7 h-7 rounded-md flex items-center justify-center font-mono text-xs font-extrabold shrink-0 ${
                      pairedRightId
                        ? palette.badge
                        : 'bg-[#08172E] border border-cyan-500/30 text-cyan-300'
                    }`}
                  >
                    #{pairNumber}
                  </span>
                  <span className="font-medium text-sm">{item.option_content}</span>
                </div>
                {pairedRightId && <Link2 className="w-4 h-4 shrink-0" />}
              </motion.button>
            );
          })}
        </div>

        {/* Column B */}
        <div className="space-y-3">
          <div className="text-xs font-bold uppercase tracking-wider text-cyan-400">
            Cột B — Định nghĩa / Ứng dụng
          </div>
          {rightItems.map((item) => {
            const linkedLeftEntry = Object.entries(pairs).find(([, rId]) => rId === item.option_id);
            const linkedIdxZero = linkedLeftEntry
              ? leftItems.findIndex((l) => l.option_id === linkedLeftEntry[0])
              : -1;
            const linkedLeftIdx = linkedIdxZero >= 0 ? linkedIdxZero + 1 : null;
            const palette = linkedIdxZero >= 0 ? PAIR_PALETTE[linkedIdxZero % PAIR_PALETTE.length] : null;

            return (
              <motion.button
                key={item.option_id}
                type="button"
                whileHover={feedback || !selectedLeft ? undefined : { scale: 1.01 }}
                whileTap={feedback || !selectedLeft ? undefined : { scale: 0.985 }}
                disabled={Boolean(feedback) || !selectedLeft}
                onClick={() => handleSelectRight(item.option_id)}
                className={`w-full p-4 rounded-xl border text-left transition-colors flex items-center justify-between gap-3 ${
                  palette
                    ? palette.card
                    : selectedLeft
                      ? 'bg-[#091C38] border-indigo-400/65 hover:border-cyan-300 text-slate-100'
                      : 'bg-[#051022] border-cyan-500/20 text-slate-300'
                }`}
              >
                <span className="font-medium text-sm leading-snug">{item.option_content}</span>
                {linkedLeftIdx && palette && (
                  <span
                    className={`px-2 py-0.5 rounded font-mono text-xs font-extrabold shrink-0 ${palette.badge}`}
                  >
                    #{linkedLeftIdx}
                  </span>
                )}
              </motion.button>
            );
          })}
        </div>
      </div>

      {/* Action / Feedback Footer */}
      {!feedback ? (
        <div className="mt-6 flex justify-end">
          <button
            type="button"
            disabled={!allPaired || submitting}
            onClick={handleVerify}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-40"
          >
            <Sparkles className="w-4 h-4" />
            <span>{submitting ? 'Đang chấm điểm...' : 'Kiểm tra kết quả nối cặp'}</span>
          </button>
        </div>
      ) : (
        <motion.div
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          className={`mt-6 p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
            feedback.is_correct
              ? 'bg-emerald-950/60 border-emerald-400/45 text-emerald-100'
              : 'bg-rose-950/60 border-rose-500/45 text-rose-100'
          }`}
        >
          <div className="flex items-start gap-3">
            {feedback.is_correct ? (
              <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
            ) : (
              <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
            )}
            <div>
              <p className="font-bold text-sm">
                {feedback.is_correct
                  ? `Ghép chính xác toàn bộ các cặp! +${feedback.earned_points} XP`
                  : 'Có cặp nối chưa chính xác!'}
              </p>
              <p className="text-sm text-slate-200 mt-1">{feedback.explanation}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={handleNext}
            className="flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white px-5 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap shrink-0 transition-all"
          >
            <span>{currentIndex + 1 < questions.length ? 'Vòng tiếp theo' : 'Hoàn thành'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      )}
    </div>
  );
};
