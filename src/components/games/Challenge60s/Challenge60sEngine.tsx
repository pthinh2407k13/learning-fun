import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import { CheckCircle2, Flame, Timer, XCircle, Zap } from 'lucide-react';
import type { GameEngineProps } from '../types';
import {
  ConfettiBurst,
  FloatingXpPopup,
  GameMascotBanner,
  type FloatingPopState,
  type MascotMood,
} from '../GameFeedbackFX';

export const Challenge60sEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(60);
  const [currentIndex, setCurrentIndex] = useState(0);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [lastFlash, setLastFlash] = useState<{ correct: boolean; note: string } | null>(null);

  const [burstKey, setBurstKey] = useState(0);
  const [floatingPop, setFloatingPop] = useState<FloatingPopState | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState(
    'Tốc độ là chìa khóa! Bấm nhanh bằng chuột hoặc phím 1-4 để lập chuỗi Siêu Tốc!'
  );

  const finishedRef = useRef(false);
  const startedAtRef = useRef(Date.now());
  const scoreRef = useRef(0);
  const correctRef = useRef(0);

  const currentQ = questions[currentIndex];

  const triggerFinish = () => {
    if (finishedRef.current) return;
    finishedRef.current = true;
    sound.playComplete();
    const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
    onFinish(scoreRef.current, correctRef.current, elapsed);
  };

  useEffect(() => {
    if (secondsLeft <= 0) {
      triggerFinish();
      return;
    }
    const id = setInterval(() => {
      setSecondsLeft((prev) => prev - 1);
    }, 1000);
    return () => clearInterval(id);
  }, [secondsLeft]);

  const handleQuickAnswer = async (optionId: string) => {
    if (submitting || finishedRef.current || !currentQ) return;
    sound.playClick();
    setSubmitting(true);
    try {
      const res = await onSubmitAnswer(currentQ.question_id, { selected_option_id: optionId });
      scoreRef.current = res.total_score;
      setTotalScore(res.total_score);

      if (res.is_correct) {
        const nextStreak = streak + 1;
        correctRef.current += 1;
        setCorrectCount(correctRef.current);
        setStreak(nextStreak);
        setLastFlash({ correct: true, note: `Chính xác! +${res.earned_points} XP` });
        setBurstKey((k) => k + 1);
        if (nextStreak >= 3) {
          sound.playCombo();
          setMascotMood('combo');
          setMascotMsg(`CHẾ ĐỘ SIÊU TỐC x${nextStreak}! Phản xạ chớp nhoáng!`);
          setFloatingPop({
            id: Date.now(),
            text: `+${res.earned_points} XP`,
            subtext: `SIÊU TỐC x${nextStreak}`,
            tone: 'amber',
          });
        } else {
          sound.playCorrect();
          setMascotMood('happy');
          setMascotMsg('Nhanh và chuẩn! Giữ nhịp để kích hoạt Siêu Tốc nhé!');
          setFloatingPop({
            id: Date.now(),
            text: `+${res.earned_points} XP`,
            tone: 'emerald',
          });
        }
      } else {
        setStreak(0);
        setLastFlash({ correct: false, note: `Chưa đúng · Đáp án: ${res.correct_keys[0] || ''}` });
        sound.playWrong();
        setMascotMood('encourage');
        setMascotMsg('Lỡ nhịp một chút thôi! Tăng tốc câu kế tiếp ngay!');
      }

      setTimeout(() => {
        if (finishedRef.current) return;
        if (currentIndex + 1 < questions.length) {
          setCurrentIndex((i) => i + 1);
          setSubmitting(false);
        } else {
          triggerFinish();
        }
      }, 420);
    } catch {
      setSubmitting(false);
    }
  };

  // Keyboard shortcuts 1-4 / A-D
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (submitting || finishedRef.current || !currentQ) return;
      const keyMap: Record<string, number> = {
        '1': 0,
        a: 0,
        A: 0,
        '2': 1,
        b: 1,
        B: 1,
        '3': 2,
        c: 2,
        C: 2,
        '4': 3,
        d: 3,
        D: 3,
      };
      const idx = keyMap[e.key];
      if (idx !== undefined && currentQ.options[idx]) {
        handleQuickAnswer(currentQ.options[idx].option_id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  if (!currentQ) return null;

  const timerPct = (secondsLeft / 60) * 100;
  const feverPct = Math.min(100, streak * 34);

  return (
    <div className="relative bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl overflow-hidden">
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      {/* 60-Second Arcade Header */}
      <div className="bg-[#051022] border-b border-cyan-500/20 px-5 sm:px-6 py-4 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-rose-500/15 border border-rose-400/35 flex items-center justify-center shrink-0">
              <Zap className="w-5 h-5 text-amber-400" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-extrabold">Thử thách 60 giây</h2>
                {streak >= 3 && (
                  <span className="inline-flex items-center gap-1 text-xs font-extrabold text-amber-300">
                    <Flame className="w-3.5 h-3.5 text-amber-400" /> SIÊU TỐC x{streak}
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-400 tabular-nums">
                Câu {currentIndex + 1} / {questions.length} · Đúng {correctCount} câu
              </p>
            </div>
          </div>

          <div className="flex items-center gap-4 font-mono tabular-nums">
            <span className="text-lg font-extrabold text-amber-400">{totalScore} XP</span>
            <div
              className={`flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl border text-lg font-extrabold ${
                secondsLeft <= 12
                  ? 'bg-rose-950/70 border-rose-500/70 text-rose-300 animate-pulse'
                  : 'bg-[#08172E] border-cyan-500/30 text-cyan-200'
              }`}
            >
              <Timer className="w-4 h-4" />
              <span>{secondsLeft}s</span>
            </div>
          </div>
        </div>

        {/* Countdown Bar + Fever Bar */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-3 mt-4 items-center">
          <div className="sm:col-span-9 h-2 bg-[#08172E] rounded-full overflow-hidden border border-cyan-500/15">
            <div
              className={`h-full transition-all duration-1000 linear ${
                secondsLeft <= 12
                  ? 'bg-gradient-to-r from-rose-500 to-orange-500'
                  : 'bg-gradient-to-r from-sky-500 to-cyan-400'
              }`}
              style={{ width: `${timerPct}%` }}
            />
          </div>
          <div className="sm:col-span-3 flex items-center gap-2">
            <span className="text-[10px] font-bold uppercase tracking-wider text-amber-400 whitespace-nowrap">
              Năng lượng
            </span>
            <div className="flex-1 h-2 bg-[#08172E] rounded-full overflow-hidden border border-amber-500/20">
              <div
                className="h-full bg-gradient-to-r from-amber-400 to-rose-500 transition-all duration-300"
                style={{ width: `${feverPct}%` }}
              />
            </div>
          </div>
        </div>
      </div>

      {/* Rapid Question Surface */}
      <div className="p-5 sm:p-7 space-y-5">
        <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />

        {lastFlash && (
          <motion.div
            key={`${currentIndex}-${lastFlash.note}`}
            initial={{ opacity: 0, y: -4 }}
            animate={{ opacity: 1, y: 0 }}
            className={`px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold flex items-center gap-2 ${
              lastFlash.correct
                ? 'bg-emerald-950/60 border-emerald-400/45 text-emerald-200'
                : 'bg-rose-950/60 border-rose-500/45 text-rose-200'
            }`}
          >
            {lastFlash.correct ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
            ) : (
              <XCircle className="w-4 h-4 text-rose-400 shrink-0" />
            )}
            <span>{lastFlash.note}</span>
          </motion.div>
        )}

        <motion.div
          key={currentQ.question_id}
          initial={{ opacity: 0, x: 14 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ duration: 0.14 }}
        >
          <p className="text-xs font-semibold text-cyan-400 mb-2">
            {currentQ.subject_name || 'Tổng hợp Lớp 7'}
          </p>
          <h3 className="text-xl sm:text-2xl font-bold text-white leading-relaxed mb-6">
            {currentQ.content}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQ.options.map((opt) => (
              <motion.button
                key={opt.option_id}
                type="button"
                whileHover={submitting ? undefined : { scale: 1.012 }}
                whileTap={submitting ? undefined : { scale: 0.98 }}
                disabled={submitting}
                onClick={() => handleQuickAnswer(opt.option_id)}
                className="p-5 rounded-xl border border-cyan-500/20 bg-[#051022] hover:bg-[#0B203F] hover:border-cyan-400 text-left font-semibold text-slate-100 transition-colors flex items-center gap-3.5 disabled:opacity-60"
              >
                <span className="w-9 h-9 rounded-lg bg-[#08172E] border border-cyan-500/30 flex items-center justify-center font-mono text-sm font-bold text-cyan-300 shrink-0">
                  {opt.option_key === 'TRUE'
                    ? 'Đ'
                    : opt.option_key === 'FALSE'
                      ? 'S'
                      : opt.option_key}
                </span>
                <span className="flex-1">{opt.option_content}</span>
              </motion.button>
            ))}
          </div>
        </motion.div>
      </div>
    </div>
  );
};
