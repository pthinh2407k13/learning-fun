import React, { useEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import {
  ArrowRight,
  Award,
  CheckCircle2,
  Clock,
  Flame,
  Heart,
  Shield,
  Snowflake,
  XCircle,
} from 'lucide-react';
import type { SubmitAnswerResponse } from '../../../types/models';
import { DIFFICULTY_LABELS } from '../../../types/models';
import type { GameEngineProps } from '../types';
import {
  ConfettiBurst,
  FloatingXpPopup,
  GameMascotBanner,
  pickCheerMessage,
  type FloatingPopState,
  type MascotMood,
} from '../GameFeedbackFX';

export const ArenaGameEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [timeLeft, setTimeLeft] = useState(20);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [isEvaluating, setIsEvaluating] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<SubmitAnswerResponse | null>(null);
  const [timedOut, setTimedOut] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);
  const [hearts, setHearts] = useState(3);

  // Interactive fun power-ups (anti-cheat safe)
  const [freezeCharges, setFreezeCharges] = useState(1);
  const [shieldCharges, setShieldCharges] = useState(1);
  const [shieldActive, setShieldActive] = useState(false);
  const [isFrozen, setIsFrozen] = useState(false);

  // Visual juice states
  const [burstKey, setBurstKey] = useState(0);
  const [floatingPop, setFloatingPop] = useState<FloatingPopState | null>(null);
  const [shakeKey, setShakeKey] = useState(0);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState(
    'Sẵn sàng bứt phá Đấu trường! Bạn có 2 trợ giúp vui bên trên nhé.'
  );

  const startedAtRef = useRef(Date.now());
  const currentQ = questions[currentIndex];

  useEffect(() => {
    if (isEvaluating || submitting) return;
    if (timeLeft <= 0) {
      setIsEvaluating(true);
      setTimedOut(true);
      if (shieldActive) {
        setShieldActive(false);
        setMascotMood('encourage');
        setMascotMsg('Lá chắn đã bảo vệ chuỗi của bạn khỏi hết giờ!');
      } else {
        setStreak(0);
        setHearts((h) => Math.max(0, h - 1));
        setMascotMood('encourage');
        setMascotMsg('Hết giờ mất rồi! Câu sau phản xạ nhanh hơn nhé.');
      }
      setShakeKey((k) => k + 1);
      sound.playWrong();
      return;
    }
    const timer = setInterval(() => setTimeLeft((prev) => prev - 1), 1000);
    return () => clearInterval(timer);
  }, [timeLeft, isEvaluating, submitting, sound, shieldActive]);

  const handleUseFreeze = () => {
    if (freezeCharges <= 0 || isEvaluating || submitting) return;
    setFreezeCharges((c) => c - 1);
    setTimeLeft((t) => t + 10);
    setIsFrozen(true);
    sound.playBoost();
    setFloatingPop({ id: Date.now(), text: '+10s', subtext: 'Đóng băng thời gian', tone: 'cyan' });
    setMascotMood('happy');
    setMascotMsg('Đã kích hoạt +10 giây suy nghĩ! Bình tĩnh chọn đáp án chuẩn nhé.');
  };

  const handleUseShield = () => {
    if (shieldCharges <= 0 || shieldActive || isEvaluating || submitting) return;
    setShieldCharges((c) => c - 1);
    setShieldActive(true);
    sound.playBoost();
    setFloatingPop({ id: Date.now(), text: 'Lá chắn BẬT', subtext: 'Bảo vệ chuỗi', tone: 'amber' });
    setMascotMood('happy');
    setMascotMsg('Lá chắn bảo vệ đã bật! Chuỗi điểm của bạn an toàn ở câu này.');
  };

  const handleSelectOption = async (optionId: string) => {
    if (isEvaluating || submitting) return;
    sound.playClick();
    setSelectedOption(optionId);
    setSubmitting(true);

    try {
      const result = await onSubmitAnswer(currentQ.question_id, {
        selected_option_id: optionId,
      });
      setFeedback(result);
      setIsEvaluating(true);
      setTotalScore(result.total_score);

      if (result.is_correct) {
        const nextStreak = streak + 1;
        setCorrectCount((c) => c + 1);
        setStreak(nextStreak);
        setShieldActive(false);
        setBurstKey((k) => k + 1);

        if (nextStreak >= 2) {
          sound.playCombo();
          setMascotMood('combo');
          setMascotMsg(pickCheerMessage('combo', currentIndex, nextStreak));
          setFloatingPop({
            id: Date.now(),
            text: `+${result.earned_points} XP`,
            subtext: `Combo x${nextStreak}`,
            tone: 'amber',
          });
        } else {
          sound.playCorrect();
          setMascotMood('happy');
          setMascotMsg(pickCheerMessage('happy', currentIndex));
          setFloatingPop({
            id: Date.now(),
            text: `+${result.earned_points} XP`,
            tone: 'emerald',
          });
        }
      } else {
        setShakeKey((k) => k + 1);
        sound.playWrong();
        if (shieldActive) {
          setShieldActive(false);
          setMascotMood('encourage');
          setMascotMsg('Lá chắn vừa đỡ đòn giúp bạn giữ nguyên tim và chuỗi!');
        } else {
          setStreak(0);
          setHearts((h) => Math.max(0, h - 1));
          setMascotMood('encourage');
          setMascotMsg(pickCheerMessage('encourage', currentIndex));
        }
      }
    } catch (err) {
      console.error('Lỗi chấm điểm Đấu trường:', err);
      setIsEvaluating(true);
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    sound.playClick();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((prev) => prev + 1);
      setSelectedOption(null);
      setIsEvaluating(false);
      setFeedback(null);
      setTimedOut(false);
      setIsFrozen(false);
      setTimeLeft(20);
      setMascotMood('idle');
      setMascotMsg(`Câu ${currentIndex + 2}/${questions.length} lên sóng! Tự tin chọn đáp án nhé!`);
    } else {
      sound.playComplete();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onFinish(totalScore, correctCount, elapsed);
    }
  };

  // Keyboard shortcuts: 1-4 / A-D to answer, Enter to advance
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Enter' && isEvaluating) {
        e.preventDefault();
        handleNext();
        return;
      }
      if (isEvaluating || submitting || !currentQ) return;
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
        handleSelectOption(currentQ.options[idx].option_id);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  });

  const progressPct = ((currentIndex + (isEvaluating ? 1 : 0)) / questions.length) * 100;

  return (
    <motion.div
      key={shakeKey > 0 ? `shake-${shakeKey}` : 'steady'}
      animate={shakeKey > 0 ? { x: [0, -6, 6, -4, 4, 0] } : { x: 0 }}
      transition={{ duration: 0.3 }}
      className="relative bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl p-5 sm:p-7 text-slate-100 overflow-hidden"
    >
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      {/* Top Arcade HUD */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-cyan-500/15">
        <div className="flex items-center gap-4">
          <div className="flex items-center gap-1.5">
            <Award className="w-5 h-5 text-amber-400" />
            <span className="font-mono tabular-nums text-lg font-extrabold text-white">
              {totalScore} XP
            </span>
          </div>

          {/* 3 Arena Hearts */}
          <div className="flex items-center gap-1" aria-label={`Còn ${hearts} trên 3 tim`}>
            {[1, 2, 3].map((i) => (
              <Heart
                key={i}
                className={`w-4 h-4 transition-transform ${
                  i <= hearts ? 'text-rose-400 fill-rose-400 scale-100' : 'text-slate-600 scale-90'
                }`}
              />
            ))}
          </div>

          {streak >= 2 && (
            <div className="hidden sm:flex items-center gap-1 text-xs font-extrabold text-amber-300 tabular-nums">
              <Flame className="w-4 h-4 text-amber-400" />
              <span>Chuỗi x{streak}</span>
            </div>
          )}
        </div>

        <div className="text-xs sm:text-sm font-medium text-slate-300 tabular-nums">
          Câu {currentIndex + 1} / {questions.length}
          {currentQ.subject_name ? ` · ${currentQ.subject_name}` : ''} ·{' '}
          {DIFFICULTY_LABELS[currentQ.difficulty]}
        </div>

        <div className="flex items-center gap-2">
          {/* Fun Power-Up Buttons */}
          <button
            type="button"
            disabled={freezeCharges <= 0 || isEvaluating || submitting}
            onClick={handleUseFreeze}
            title="Thêm 10 giây cho câu hỏi hiện tại"
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#051022] border border-cyan-500/30 hover:border-cyan-400 text-cyan-300 text-xs font-bold transition-colors disabled:opacity-35"
          >
            <Snowflake className="w-3.5 h-3.5" />
            <span>+10s ({freezeCharges})</span>
          </button>

          <button
            type="button"
            disabled={shieldCharges <= 0 || shieldActive || isEvaluating || submitting}
            onClick={handleUseShield}
            title="Bảo vệ tim và chuỗi combo nếu trả lời nhầm"
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-xs font-bold transition-colors disabled:opacity-35 ${
              shieldActive
                ? 'bg-amber-500/20 border-amber-400 text-amber-200'
                : 'bg-[#051022] border-amber-500/30 hover:border-amber-400 text-amber-300'
            }`}
          >
            <Shield className="w-3.5 h-3.5" />
            <span>{shieldActive ? 'Đang bật' : `Lá chắn (${shieldCharges})`}</span>
          </button>

          <div
            className={`flex items-center gap-1.5 font-mono tabular-nums text-sm font-extrabold px-3 py-1.5 rounded-lg border ${
              timeLeft <= 5
                ? 'bg-rose-950/70 border-rose-500/70 text-rose-300 animate-pulse'
                : isFrozen
                  ? 'bg-cyan-950/70 border-cyan-400/70 text-cyan-200'
                  : 'bg-[#051022] border-cyan-500/30 text-sky-300'
            }`}
          >
            <Clock className="w-4 h-4" />
            <span>{timeLeft}s</span>
          </div>
        </div>
      </div>

      {/* Progress Bar */}
      <div className="h-2 bg-[#040D1C] rounded-full overflow-hidden my-4 border border-cyan-500/15">
        <div
          className="h-full bg-gradient-to-r from-sky-500 to-cyan-400 transition-all duration-300"
          style={{ width: `${progressPct}%` }}
        />
      </div>

      {/* Live Study Buddy Cheer Bar */}
      <div className="mb-5">
        <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />
      </div>

      {/* Question Content */}
      <motion.div
        key={currentQ.question_id}
        initial={{ opacity: 0, y: 10 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.18 }}
        className="mb-6"
      >
        <h2 className="text-lg sm:text-2xl font-bold leading-relaxed text-white">
          {currentQ.content}
        </h2>
      </motion.div>

      {/* Tactile Answer Options */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5 mb-6">
        {currentQ.options.map((opt) => {
          const isSelected = selectedOption === opt.option_id;
          let optionClass =
            'bg-[#051022] border-cyan-500/20 text-slate-100 hover:border-cyan-400 hover:bg-[#0B203F]';
          if (isSelected && feedback) {
            optionClass = feedback.is_correct
              ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100 shadow-[0_0_24px_-8px_rgba(16,185,129,0.6)]'
              : 'bg-rose-950/70 border-rose-500 text-rose-100';
          } else if (isSelected && submitting) {
            optionClass = 'bg-cyan-950/60 border-cyan-400 text-cyan-200';
          }

          return (
            <motion.button
              key={opt.option_id}
              type="button"
              whileHover={isEvaluating || submitting ? undefined : { scale: 1.01 }}
              whileTap={isEvaluating || submitting ? undefined : { scale: 0.985 }}
              disabled={isEvaluating || submitting}
              onClick={() => handleSelectOption(opt.option_id)}
              className={`p-4 rounded-xl border text-left font-medium transition-colors duration-150 flex items-center gap-3.5 min-h-[60px] disabled:cursor-default ${optionClass}`}
            >
              <span className="w-8 h-8 rounded-lg bg-[#08172E] border border-cyan-500/30 flex items-center justify-center font-mono font-bold text-sm text-cyan-300 shrink-0">
                {opt.option_key === 'TRUE' ? 'Đ' : opt.option_key === 'FALSE' ? 'S' : opt.option_key}
              </span>
              <span className="flex-1 leading-snug">{opt.option_content}</span>
            </motion.button>
          );
        })}
      </div>

      {/* Feedback Panel */}
      <AnimatePresence>
        {isEvaluating && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className={`p-5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
              feedback?.is_correct
                ? 'bg-emerald-950/60 border-emerald-400/45 text-emerald-100'
                : 'bg-rose-950/60 border-rose-500/45 text-rose-100'
            }`}
          >
            <div className="flex items-start gap-3">
              {feedback?.is_correct ? (
                <CheckCircle2 className="w-6 h-6 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-6 h-6 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="font-bold text-base">
                  {timedOut
                    ? 'Hết giờ cho câu hỏi này!'
                    : feedback?.is_correct
                      ? `Chính xác! +${feedback.earned_points} XP`
                      : 'Chưa chính xác!'}
                </p>
                {feedback?.explanation && (
                  <p className="text-sm text-slate-200 mt-1 leading-relaxed">
                    {feedback.explanation}
                  </p>
                )}
                {feedback && !feedback.is_correct && feedback.correct_keys.length > 0 && (
                  <p className="text-xs text-slate-300 mt-1.5 font-semibold">
                    Đáp án đúng: {feedback.correct_keys.join(', ')}
                  </p>
                )}
              </div>
            </div>

            <button
              type="button"
              onClick={handleNext}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white px-5 py-2.5 rounded-xl font-bold text-sm transition-all whitespace-nowrap shrink-0"
            >
              <span>{currentIndex + 1 < questions.length ? 'Câu tiếp theo' : 'Xem kết quả'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
};
