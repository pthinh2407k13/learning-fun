import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Flag, Flame, Gauge, Trophy, XCircle } from 'lucide-react';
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

export const SpeedRaceGameEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [speedKmh, setSpeedKmh] = useState(70);
  const [distancePct, setDistancePct] = useState(0);
  const [rivalPct, setRivalPct] = useState(6);
  const [nitroActive, setNitroActive] = useState(false);
  const [selectedOption, setSelectedOption] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<SubmitAnswerResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);

  const [burstKey, setBurstKey] = useState(0);
  const [floatingPop, setFloatingPop] = useState<FloatingPopState | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState(
    'Động cơ đã nổ máy! Trả lời đúng để bật Nitro vượt mặt Bot Lớp 7 nhé!'
  );

  const startedAtRef = useRef(Date.now());
  const currentQ = questions[currentIndex];
  const stepPct = 100 / Math.max(1, questions.length);

  const handleChoose = async (optionId: string) => {
    if (feedback || submitting) return;
    sound.playClick();
    setSelectedOption(optionId);
    setSubmitting(true);
    try {
      const res = await onSubmitAnswer(currentQ.question_id, { selected_option_id: optionId });
      setFeedback(res);
      setTotalScore(res.total_score);

      if (res.is_correct) {
        const nextStreak = streak + 1;
        setCorrectCount((c) => c + 1);
        setStreak(nextStreak);
        setNitroActive(true);
        setSpeedKmh((s) => Math.min(240, s + 35));
        setDistancePct((d) => Math.min(100, d + stepPct));
        setRivalPct((r) => Math.min(92, r + stepPct * 0.65));
        setBurstKey((k) => k + 1);
        sound.playBoost();
        setMascotMood(nextStreak >= 2 ? 'combo' : 'happy');
        setMascotMsg(
          nextStreak >= 2
            ? `NITRO x${nextStreak}! Xe bạn đang bỏ xa đối thủ trên đường đua!`
            : pickCheerMessage('happy', currentIndex)
        );
        setFloatingPop({
          id: Date.now(),
          text: `+${res.earned_points} XP`,
          subtext: '+35 km/h NITRO',
          tone: 'emerald',
        });
      } else {
        setStreak(0);
        setNitroActive(false);
        setSpeedKmh((s) => Math.max(45, s - 15));
        setDistancePct((d) => Math.min(100, d + stepPct * 0.35));
        setRivalPct((r) => Math.min(96, r + stepPct * 0.9));
        sound.playWrong();
        setMascotMood('encourage');
        setMascotMsg('Xe chạm vạch giảm tốc nhẹ! Chặng sau tăng ga vượt lại ngay nhé.');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const handleNext = () => {
    sound.playClick();
    if (currentIndex + 1 < questions.length) {
      setCurrentIndex((i) => i + 1);
      setSelectedOption(null);
      setFeedback(null);
      setNitroActive(false);
      setMascotMood('idle');
      setMascotMsg(`Chặng ${currentIndex + 2}/${questions.length}! Bấm chọn đáp án để bứt tốc!`);
    } else {
      sound.playComplete();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onFinish(totalScore, correctCount, elapsed);
    }
  };

  const isLeading = distancePct >= rivalPct;

  return (
    <div className="relative bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl overflow-hidden">
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      {/* Animated Dual-Lane Nitro Race Track */}
      <div className="bg-[#051022] border-b border-cyan-500/20 p-5 sm:p-6 text-white">
        <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
          <div>
            <p className="text-xs font-medium text-slate-400">
              Chặng {currentIndex + 1} / {questions.length} · {currentQ.subject_name || 'Liên môn 7'}
            </p>
            <div className="flex items-center gap-2.5 mt-0.5">
              <h2 className="text-lg font-extrabold text-white">Đường đua kiến thức</h2>
              <span
                className={`text-xs font-bold ${isLeading ? 'text-emerald-400' : 'text-amber-400'}`}
              >
                · {isLeading ? 'Đang dẫn đầu #1' : 'Đang bám đuổi #2'}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-5 font-mono tabular-nums">
            <div className="flex items-center gap-1.5 text-emerald-400">
              <Gauge className="w-5 h-5" />
              <span className="text-lg font-extrabold">{speedKmh} km/h</span>
            </div>
            <div className="flex items-center gap-1.5 text-amber-400 font-extrabold text-lg">
              <Trophy className="w-4 h-4" />
              <span>{totalScore} XP</span>
            </div>
          </div>
        </div>

        {/* 2-Lane Track */}
        <div className="relative h-28 bg-[#08172E] rounded-xl border border-cyan-500/25 px-5 py-3 flex flex-col justify-between overflow-hidden">
          {/* Lane divider */}
          <div className="absolute inset-x-5 top-1/2 border-t-2 border-dashed border-cyan-500/25" />

          {/* Finish Line */}
          <div className="absolute right-6 inset-y-2 w-2.5 bg-gradient-to-b from-white via-slate-900 to-white opacity-40 rounded-xs" />
          <Flag className="w-4 h-4 text-emerald-400 absolute right-3 top-2" />

          {/* Lane 1: Student Nitro Car */}
          <div className="relative h-10 flex items-center">
            <span className="text-[10px] font-bold text-emerald-400 uppercase tracking-wider z-0">
              Bạn
            </span>
            <motion.div
              animate={{ left: `${Math.min(84, distancePct * 0.84)}%` }}
              transition={{ type: 'spring', stiffness: 120, damping: 16 }}
              className="absolute z-10 flex items-center"
            >
              {nitroActive && (
                <motion.div
                  initial={{ opacity: 0.4, scaleX: 0.7 }}
                  animate={{ opacity: [0.6, 1, 0.7], scaleX: [0.9, 1.35, 1] }}
                  transition={{ repeat: Infinity, duration: 0.25 }}
                  className="mr-[-6px] flex items-center"
                >
                  <Flame className="w-5 h-5 text-amber-400 -rotate-90 fill-amber-400" />
                </motion.div>
              )}
              <svg width="62" height="30" viewBox="0 0 64 32" fill="none" aria-label="Xe đua của bạn">
                <rect x="6" y="10" width="46" height="14" rx="5" fill="#10B981" />
                <path d="M18 10L25 3H40L47 10H18Z" fill="#38BDF8" />
                <circle cx="18" cy="25" r="5" fill="#060E1F" stroke="#E2E8F0" strokeWidth="2" />
                <circle cx="44" cy="25" r="5" fill="#060E1F" stroke="#E2E8F0" strokeWidth="2" />
                <rect x="52" y="14" width="6" height="4" rx="2" fill="#FBBF24" />
              </svg>
            </motion.div>
          </div>

          {/* Lane 2: Rival Bot Car */}
          <div className="relative h-10 flex items-center">
            <span className="text-[10px] font-bold text-rose-400/90 uppercase tracking-wider z-0">
              Bot 7A
            </span>
            <motion.div
              animate={{ left: `${Math.min(84, rivalPct * 0.84)}%` }}
              transition={{ type: 'spring', stiffness: 90, damping: 18 }}
              className="absolute z-10 flex items-center opacity-90"
            >
              <svg width="58" height="28" viewBox="0 0 64 32" fill="none" aria-label="Xe đua Bot 7A">
                <rect x="6" y="10" width="46" height="14" rx="5" fill="#F43F5E" />
                <path d="M18 10L25 3H40L47 10H18Z" fill="#FDA4AF" />
                <circle cx="18" cy="25" r="5" fill="#060E1F" stroke="#CBD5E1" strokeWidth="2" />
                <circle cx="44" cy="25" r="5" fill="#060E1F" stroke="#CBD5E1" strokeWidth="2" />
                <rect x="52" y="14" width="6" height="4" rx="2" fill="#FDE047" />
              </svg>
            </motion.div>
          </div>
        </div>
      </div>

      {/* Question Workspace */}
      <div className="p-5 sm:p-7 space-y-5">
        <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />

        <h3 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
          {currentQ.content}
        </h3>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {currentQ.options.map((opt) => {
            const isSelected = selectedOption === opt.option_id;
            let cls =
              'bg-[#051022] border-cyan-500/20 text-slate-100 hover:border-emerald-400 hover:bg-[#0B203F]';
            if (isSelected && feedback) {
              cls = feedback.is_correct
                ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                : 'bg-rose-950/70 border-rose-500 text-rose-100';
            }

            return (
              <motion.button
                key={opt.option_id}
                type="button"
                whileHover={feedback || submitting ? undefined : { scale: 1.01 }}
                whileTap={feedback || submitting ? undefined : { scale: 0.985 }}
                disabled={Boolean(feedback) || submitting}
                onClick={() => handleChoose(opt.option_id)}
                className={`p-4 rounded-xl border text-left font-medium transition-colors flex items-center gap-3 min-h-[56px] ${cls}`}
              >
                <span className="w-8 h-8 rounded-lg bg-[#08172E] border border-cyan-500/25 flex items-center justify-center font-mono font-bold text-sm text-emerald-400 shrink-0">
                  {opt.option_key === 'TRUE' ? 'Đ' : opt.option_key === 'FALSE' ? 'S' : opt.option_key}
                </span>
                <span className="flex-1">{opt.option_content}</span>
              </motion.button>
            );
          })}
        </div>

        {feedback && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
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
                    ? `Bật NITRO +35 km/h! Nhận +${feedback.earned_points} XP`
                    : 'Chạm chướng ngại vật! Giảm tốc nhẹ'}
                </p>
                <p className="text-sm mt-1 text-slate-200">{feedback.explanation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white px-5 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap shrink-0 transition-all"
            >
              <span>{currentIndex + 1 < questions.length ? 'Tăng tốc tiếp' : 'Về đích'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};
