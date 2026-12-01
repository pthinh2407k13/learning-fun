import React, { useEffect, useRef, useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowDown,
  ArrowRight,
  ArrowUp,
  Beaker,
  CheckCircle2,
  FlaskConical,
  Sparkles,
  XCircle,
} from 'lucide-react';
import type { StudentQuestionOption, SubmitAnswerResponse } from '../../../types/models';
import type { GameEngineProps } from '../types';
import {
  ConfettiBurst,
  FloatingXpPopup,
  GameMascotBanner,
  pickCheerMessage,
  type FloatingPopState,
  type MascotMood,
} from '../GameFeedbackFX';

const LAB_IMAGE_URL = '/src/assets/images/game_science_lab_1795998915442.jpg';

export const KnowledgeLabEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [orderedSteps, setOrderedSteps] = useState<StudentQuestionOption[]>([]);
  const [selectedLabItems, setSelectedLabItems] = useState<string[]>([]);
  const [feedback, setFeedback] = useState<SubmitAnswerResponse | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);

  const [burstKey, setBurstKey] = useState(0);
  const [floatingPop, setFloatingPop] = useState<FloatingPopState | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState(
    'Nhà khoa học nhí sẵn sàng chưa? Chuẩn bị dụng cụ rồi bấm Chạy thí nghiệm nhé!'
  );

  const startedAtRef = useRef(Date.now());
  const currentQ = questions[currentIndex];

  useEffect(() => {
    if (!currentQ) return;
    setOrderedSteps([...currentQ.options]);
    setSelectedLabItems([]);
    setFeedback(null);
  }, [currentQ]);

  const moveStep = (index: number, delta: -1 | 1) => {
    if (feedback) return;
    const target = index + delta;
    if (target < 0 || target >= orderedSteps.length) return;
    sound.playClick();
    setOrderedSteps((prev) => {
      const copy = [...prev];
      const temp = copy[index];
      copy[index] = copy[target];
      copy[target] = temp;
      return copy;
    });
  };

  const toggleLabItem = (optionId: string) => {
    if (feedback) return;
    sound.playClick();
    setSelectedLabItems((prev) =>
      prev.includes(optionId) ? prev.filter((id) => id !== optionId) : [...prev, optionId]
    );
  };

  const handleRunExperiment = async () => {
    if (!currentQ || feedback || submitting) return;
    setSubmitting(true);
    try {
      const payload =
        currentQ.type === 'ORDERING'
          ? { ordered_option_ids: orderedSteps.map((s) => s.option_id) }
          : { selected_option_ids: selectedLabItems };

      const res = await onSubmitAnswer(currentQ.question_id, payload);
      setFeedback(res);
      setTotalScore(res.total_score);
      if (res.is_correct) {
        const nextStreak = streak + 1;
        setCorrectCount((c) => c + 1);
        setStreak(nextStreak);
        setBurstKey((k) => k + 1);
        sound.playBoost();
        setMascotMood(nextStreak >= 2 ? 'combo' : 'happy');
        setMascotMsg('Phản ứng thành công rực rỡ! Bạn thao tác chuẩn như phòng lab thật!');
        setFloatingPop({
          id: Date.now(),
          text: `+${res.earned_points} XP`,
          subtext: 'Thí nghiệm thành công!',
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
      setMascotMood('idle');
      setMascotMsg(`Chuẩn bị bài thực hành số ${currentIndex + 2}/${questions.length} nhé!`);
    } else {
      sound.playComplete();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onFinish(totalScore, correctCount, elapsed);
    }
  };

  if (!currentQ) return null;

  const liquidColor = feedback
    ? feedback.is_correct
      ? '#10B981'
      : '#F59E0B'
    : '#A855F7';

  return (
    <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 items-stretch">
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      {/* Left: Virtual KHTN 7 Lab Bench + Animated Bubbling Flask */}
      <div className="lg:col-span-5 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl overflow-hidden flex flex-col">
        <div className="aspect-[16/10] w-full bg-[#051022] relative overflow-hidden">
          <img
            src={LAB_IMAGE_URL}
            alt="Bàn thí nghiệm Khoa học tự nhiên Lớp 7"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#061224] via-transparent to-transparent" />

          {/* Animated Bubbling Reaction Flask Badge */}
          <div className="absolute bottom-3 right-3 px-3 py-2 rounded-xl bg-[#051022]/90 border border-cyan-500/35 backdrop-blur-sm flex items-center gap-2.5">
            <svg width="28" height="32" viewBox="0 0 28 32" fill="none" aria-hidden="true">
              <path d="M10 3H18M11 3V11L4 24C3.3 25.3 4.2 27 5.7 27H22.3C23.8 27 24.7 25.3 24 24L17 11V3" stroke="#E2E8F0" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" />
              <path d="M6.8 20H21.2L23.2 24C23.6 24.8 23 25.8 22.1 25.8H5.9C5 25.8 4.4 24.8 4.8 24L6.8 20Z" fill={liquidColor} fillOpacity="0.85" />
              <motion.circle
                cx="12"
                cy="21"
                r="1.4"
                fill="#FFFFFF"
                animate={{ cy: [23, 14, 23], opacity: [0.2, 1, 0.2] }}
                transition={{ repeat: Infinity, duration: 1.6 }}
              />
              <motion.circle
                cx="16.5"
                cy="22"
                r="1.2"
                fill="#FFFFFF"
                animate={{ cy: [24, 15, 24], opacity: [0.2, 0.9, 0.2] }}
                transition={{ repeat: Infinity, duration: 1.9, delay: 0.4 }}
              />
            </svg>
            <div className="text-left leading-tight">
              <p className="text-[10px] font-bold uppercase tracking-wider text-cyan-400">
                Phản ứng ảo
              </p>
              <p className="text-xs font-bold text-white">
                {feedback
                  ? feedback.is_correct
                    ? 'Đạt chuẩn!'
                    : 'Cần chỉnh lại'
                  : 'Đang chuẩn bị'}
              </p>
            </div>
          </div>
        </div>

        <div className="p-5 flex-1 flex flex-col justify-between">
          <div>
            <div className="flex items-center gap-2 text-fuchsia-400 text-xs font-bold mb-1">
              <FlaskConical className="w-4 h-4" />
              <span>Phòng thí nghiệm ảo KHTN 7</span>
            </div>
            <h2 className="text-base font-extrabold text-white">
              Bài thực hành {currentIndex + 1} / {questions.length}
            </h2>
            <p className="text-sm text-slate-300 mt-2 leading-relaxed">
              {currentQ.type === 'ORDERING'
                ? 'Sắp xếp trình tự các bước thí nghiệm đúng chuẩn an toàn khoa học từ Bước 1 đến cuối cùng rồi bấm Chạy thí nghiệm.'
                : 'Chọn đúng các dụng cụ và hóa chất cần dùng trên bàn thực hành rồi bấm Chạy thí nghiệm.'}
            </p>
          </div>

          <div className="mt-5 pt-4 border-t border-cyan-500/15 flex items-center justify-between text-sm">
            <span className="text-slate-400">Điểm phòng lab</span>
            <span className="font-mono font-extrabold text-fuchsia-400 tabular-nums text-base">
              {totalScore} XP
            </span>
          </div>
        </div>
      </div>

      {/* Right: Interactive Experiment Workspace */}
      <div className="lg:col-span-7 bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl p-5 sm:p-7 flex flex-col justify-between gap-5">
        <div className="space-y-4">
          <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />

          <h3 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
            {currentQ.content}
          </h3>

          {currentQ.type === 'ORDERING' ? (
            <div className="space-y-2.5">
              {orderedSteps.map((step, idx) => (
                <motion.div
                  key={step.option_id}
                  layout
                  transition={{ duration: 0.18 }}
                  className="p-3.5 rounded-xl border border-cyan-500/20 bg-[#051022] flex items-center gap-3"
                >
                  <span className="w-8 h-8 rounded-lg bg-fuchsia-600 text-white font-mono text-xs font-extrabold flex items-center justify-center shrink-0">
                    B{idx + 1}
                  </span>
                  <p className="text-sm font-medium text-slate-100 flex-1 leading-snug">
                    {step.option_content}
                  </p>
                  {!feedback && (
                    <div className="flex flex-col gap-1 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => moveStep(idx, -1)}
                        className="p-1.5 rounded bg-[#08172E] border border-cyan-500/25 text-slate-300 hover:text-fuchsia-300 hover:border-fuchsia-400 disabled:opacity-30 transition-colors"
                        aria-label="Đưa bước này lên trên"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === orderedSteps.length - 1}
                        onClick={() => moveStep(idx, 1)}
                        className="p-1.5 rounded bg-[#08172E] border border-cyan-500/25 text-slate-300 hover:text-fuchsia-300 hover:border-fuchsia-400 disabled:opacity-30 transition-colors"
                        aria-label="Đưa bước này xuống dưới"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  )}
                </motion.div>
              ))}
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {currentQ.options.map((opt) => {
                const chosen = selectedLabItems.includes(opt.option_id);
                return (
                  <motion.button
                    key={opt.option_id}
                    type="button"
                    whileHover={feedback ? undefined : { scale: 1.01 }}
                    whileTap={feedback ? undefined : { scale: 0.985 }}
                    disabled={Boolean(feedback)}
                    onClick={() => toggleLabItem(opt.option_id)}
                    className={`p-4 rounded-xl border text-left transition-colors flex items-center gap-3 ${
                      chosen
                        ? 'bg-fuchsia-500/20 border-fuchsia-400 text-fuchsia-100'
                        : 'bg-[#051022] border-cyan-500/20 text-slate-100 hover:border-fuchsia-400 hover:bg-[#0B203F]'
                    }`}
                  >
                    <Beaker
                      className={`w-5 h-5 shrink-0 ${chosen ? 'text-fuchsia-300' : 'text-slate-400'}`}
                    />
                    <span className="text-sm font-medium leading-snug">{opt.option_content}</span>
                  </motion.button>
                );
              })}
            </div>
          )}
        </div>

        {/* Action / Result */}
        {!feedback ? (
          <div className="flex justify-end">
            <button
              type="button"
              disabled={
                submitting || (currentQ.type !== 'ORDERING' && selectedLabItems.length === 0)
              }
              onClick={handleRunExperiment}
              className="flex items-center gap-2 px-6 py-2.5 bg-gradient-to-r from-fuchsia-600 to-purple-600 hover:from-fuchsia-500 hover:to-purple-500 text-white font-bold text-sm rounded-xl transition-all disabled:opacity-40"
            >
              <Sparkles className="w-4 h-4" />
              <span>{submitting ? 'Đang chạy phản ứng...' : 'Chạy thí nghiệm'}</span>
            </button>
          </div>
        ) : (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className={`p-4 rounded-xl border flex flex-col gap-3 ${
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
              <div className="flex-1">
                <p className="font-bold text-sm">
                  {feedback.is_correct
                    ? `Thí nghiệm thành công chuẩn xác! +${feedback.earned_points} XP`
                    : 'Quy trình hoặc dụng cụ thí nghiệm chưa chính xác!'}
                </p>
                <p className="text-sm text-slate-200 mt-1">{feedback.explanation}</p>
                {!feedback.is_correct && feedback.correct_keys.length > 0 && (
                  <ul className="mt-2 space-y-1 text-xs text-slate-300 list-disc pl-4">
                    {feedback.correct_keys.map((item, i) => (
                      <li key={i}>{item}</li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={handleNext}
                className="flex items-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white px-5 py-2 rounded-xl font-bold text-sm transition-all"
              >
                <span>
                  {currentIndex + 1 < questions.length ? 'Thí nghiệm tiếp theo' : 'Hoàn thành'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </motion.div>
        )}
      </div>
    </div>
  );
};
