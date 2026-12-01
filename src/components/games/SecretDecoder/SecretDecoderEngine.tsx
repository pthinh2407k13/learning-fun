import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, KeyRound, Lock, Sparkles, Unlock, XCircle } from 'lucide-react';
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

const HERITAGE_IMAGE_URL = '/src/assets/images/game_secret_decoder_art_1795998915271.jpg';
const SECRET_CODE_LETTERS = ['H', 'Ạ', 'L', 'O', 'N', 'G'];

export const SecretDecoderEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [unlockedTiles, setUnlockedTiles] = useState<number[]>([]);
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
    'Thám tử Lớp 7 ơi! Giải đúng từng mảnh ghép để lật mở bức tranh bí mật nhé!'
  );

  const startedAtRef = useRef(Date.now());
  const currentQ = questions[currentIndex];
  const tileCount = Math.min(6, Math.max(questions.length, 6));

  const handleSelect = async (optionId: string) => {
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
        setUnlockedTiles((prev) => [...prev, currentIndex]);
        setBurstKey((k) => k + 1);
        if (nextStreak >= 2) sound.playCombo();
        else sound.playCorrect();
        setMascotMood(nextStreak >= 2 ? 'combo' : 'happy');
        setMascotMsg(
          `Mảnh ghép #${currentIndex + 1} đã mở khóa! Chữ cái bí mật "${SECRET_CODE_LETTERS[currentIndex % SECRET_CODE_LETTERS.length]}" vừa lộ diện!`
        );
        setFloatingPop({
          id: Date.now(),
          text: `+${res.earned_points} XP`,
          subtext: `Mở mảnh #${currentIndex + 1}`,
          tone: 'amber',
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
      setSelectedOption(null);
      setFeedback(null);
      setMascotMood('idle');
      setMascotMsg(`Đang giải mã mảnh ghép #${currentIndex + 2}... tập trung tìm manh mối nhé!`);
    } else {
      sound.playComplete();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onFinish(totalScore, correctCount, elapsed);
    }
  };

  return (
    <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      {/* Left: Shrouded Heritage Artwork Puzzle */}
      <div className="lg:col-span-5 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl p-5 flex flex-col justify-between">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="text-base font-extrabold text-white">Bức tranh bí mật</h2>
            <span className="text-xs font-mono tabular-nums text-amber-400 font-bold">
              Đã mở {unlockedTiles.length}/{questions.length} mảnh
            </span>
          </div>

          <div className="relative aspect-[4/3] rounded-xl overflow-hidden bg-[#051022] border border-cyan-500/25">
            <img
              src={HERITAGE_IMAGE_URL}
              alt="Bức tranh Di sản Thiên nhiên Vịnh Hạ Long"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 grid grid-cols-3 grid-rows-2">
              {Array.from({ length: tileCount }).map((_, idx) => {
                const isOpen = unlockedTiles.includes(idx);
                const isTarget = idx === currentIndex && !isOpen;
                return (
                  <motion.div
                    key={idx}
                    initial={false}
                    animate={{
                      opacity: isOpen ? 0 : 0.94,
                      scale: isOpen ? 0.7 : 1,
                    }}
                    transition={{ duration: 0.42, ease: [0.16, 1, 0.3, 1] }}
                    className={`border flex flex-col items-center justify-center pointer-events-none ${
                      isTarget
                        ? 'border-amber-400/80 bg-[#081933] text-amber-300'
                        : 'border-cyan-500/25 bg-[#051022] text-slate-400'
                    }`}
                  >
                    {isOpen ? (
                      <Unlock className="w-5 h-5 text-emerald-400" />
                    ) : (
                      <>
                        <Lock
                          className={`w-5 h-5 mb-1 ${isTarget ? 'text-amber-400' : 'text-slate-500'}`}
                        />
                        <span className="text-xs font-mono font-bold">Mảnh #{idx + 1}</span>
                      </>
                    )}
                  </motion.div>
                );
              })}
            </div>
          </div>
        </div>

        {/* Decoded Keyword Tiles */}
        <div className="mt-5 pt-4 border-t border-cyan-500/15">
          <div className="flex items-center justify-between text-xs font-semibold text-slate-300 mb-2.5">
            <span className="inline-flex items-center gap-1.5">
              <KeyRound className="w-4 h-4 text-amber-400" />
              Từ khóa di sản đang giải mã
            </span>
            {unlockedTiles.length >= questions.length && (
              <span className="inline-flex items-center gap-1 text-emerald-400 font-bold">
                <Sparkles className="w-3.5 h-3.5" /> Hoàn tất!
              </span>
            )}
          </div>
          <div className="grid grid-cols-6 gap-2">
            {SECRET_CODE_LETTERS.map((letter, idx) => {
              const revealed = unlockedTiles.includes(idx);
              return (
                <motion.div
                  key={idx}
                  animate={revealed ? { scale: [1, 1.18, 1] } : { scale: 1 }}
                  transition={{ duration: 0.35 }}
                  className={`h-10 rounded-lg border flex items-center justify-center font-mono font-extrabold text-base ${
                    revealed
                      ? 'bg-amber-500/20 border-amber-400/70 text-amber-300 shadow-[0_0_14px_-4px_rgba(251,191,36,0.55)]'
                      : 'bg-[#051022] border-cyan-500/20 text-slate-500'
                  }`}
                >
                  {revealed ? letter : '?'}
                </motion.div>
              );
            })}
          </div>
        </div>
      </div>

      {/* Right: Question Workspace */}
      <div className="lg:col-span-7 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl p-5 sm:p-7 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <div className="flex items-center justify-between text-xs text-slate-400 pb-3 border-b border-cyan-500/15">
            <span>
              Mảnh ghép {currentIndex + 1} / {questions.length} · {currentQ.subject_name || 'Liên môn'}
            </span>
            <span className="font-mono tabular-nums font-extrabold text-amber-400 text-sm">
              {totalScore} XP
            </span>
          </div>

          <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />

          <h3 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
            {currentQ.content}
          </h3>

          <div className="space-y-3">
            {currentQ.options.map((opt) => {
              const isSelected = selectedOption === opt.option_id;
              let cls =
                'bg-[#051022] border-cyan-500/20 text-slate-100 hover:border-amber-400 hover:bg-[#0B203F]';
              if (isSelected && feedback) {
                cls = feedback.is_correct
                  ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                  : 'bg-rose-950/70 border-rose-500 text-rose-100';
              }
              return (
                <motion.button
                  key={opt.option_id}
                  type="button"
                  whileHover={feedback || submitting ? undefined : { scale: 1.008 }}
                  whileTap={feedback || submitting ? undefined : { scale: 0.985 }}
                  disabled={Boolean(feedback) || submitting}
                  onClick={() => handleSelect(opt.option_id)}
                  className={`w-full p-4 rounded-xl border text-left font-medium transition-colors flex items-center gap-3.5 ${cls}`}
                >
                  <span className="w-8 h-8 rounded-lg bg-[#08172E] border border-cyan-500/25 flex items-center justify-center font-mono font-bold text-sm text-amber-400 shrink-0">
                    {opt.option_key}
                  </span>
                  <span className="flex-1 leading-snug">{opt.option_content}</span>
                </motion.button>
              );
            })}
          </div>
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
            <div className="flex items-start gap-2.5">
              {feedback.is_correct ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
              )}
              <div>
                <p className="text-sm font-bold">
                  {feedback.is_correct
                    ? `Đã mở khóa mảnh ghép #${currentIndex + 1}! (+${feedback.earned_points} XP)`
                    : 'Mảnh ghép chưa mở được!'}
                </p>
                <p className="text-sm text-slate-200 mt-1">{feedback.explanation}</p>
              </div>
            </div>
            <button
              type="button"
              onClick={handleNext}
              className="flex items-center justify-center gap-2 bg-gradient-to-r from-amber-500 to-orange-500 hover:from-amber-400 hover:to-orange-400 text-white px-5 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap shrink-0 transition-all"
            >
              <span>{currentIndex + 1 < questions.length ? 'Mảnh tiếp theo' : 'Hoàn thành'}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </motion.div>
        )}
      </div>
    </div>
  );
};
