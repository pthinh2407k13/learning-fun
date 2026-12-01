import React, { useRef, useState } from 'react';
import { motion } from 'motion/react';
import { ArrowRight, CheckCircle2, Compass, Lock, MapPin, Star, XCircle } from 'lucide-react';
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

const MAP_IMAGE_URL = '/src/assets/images/game_discovery_map_1795998913330.jpg';

const STATION_COORDS = [
  { label: 'Trạm 1: Đảo Toán Học', left: 21, top: 28 },
  { label: 'Trạm 2: Vườn Sinh Học', left: 50, top: 44 },
  { label: 'Trạm 3: Thư Viện Văn Chương', left: 33, top: 72 },
  { label: 'Trạm 4: Hải Đăng Ngoại Ngữ', left: 77, top: 72 },
  { label: 'Trạm 5: Đỉnh Sử Địa', left: 78, top: 26 },
];

export const DiscoveryMapEngine: React.FC<GameEngineProps> = ({
  questions,
  onSubmitAnswer,
  onFinish,
  sound,
}) => {
  const [unlockedStep, setUnlockedStep] = useState(0);
  const [activeStation, setActiveStation] = useState<number>(0);
  const [stationResults, setStationResults] = useState<Record<number, SubmitAnswerResponse>>({});
  const [selectedOpt, setSelectedOpt] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [totalScore, setTotalScore] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [streak, setStreak] = useState(0);

  const [burstKey, setBurstKey] = useState(0);
  const [floatingPop, setFloatingPop] = useState<FloatingPopState | null>(null);
  const [mascotMood, setMascotMood] = useState<MascotMood>('idle');
  const [mascotMsg, setMascotMsg] = useState(
    'Thuyền khám phá đã nhổ neo! Chinh phục từng hòn đảo để gom đủ Sao Kho Báu nhé!'
  );

  const startedAtRef = useRef(Date.now());
  const currentQ = questions[activeStation];
  const currentResult = stationResults[activeStation];
  const allCompleted = Object.keys(stationResults).length === questions.length;
  const activeCoord = STATION_COORDS[activeStation % STATION_COORDS.length];

  const handleSelectOption = async (optionId: string) => {
    if (!currentQ || currentResult || submitting) return;
    sound.playClick();
    setSelectedOpt(optionId);
    setSubmitting(true);
    try {
      const res = await onSubmitAnswer(currentQ.question_id, { selected_option_id: optionId });
      setStationResults((prev) => ({ ...prev, [activeStation]: res }));
      setTotalScore(res.total_score);
      if (res.is_correct) {
        const nextStreak = streak + 1;
        setCorrectCount((c) => c + 1);
        setStreak(nextStreak);
        setBurstKey((k) => k + 1);
        if (nextStreak >= 2) sound.playCombo();
        else sound.playCorrect();
        setMascotMood(nextStreak >= 2 ? 'combo' : 'happy');
        setMascotMsg(`Đã thu thập Sao Kho Báu tại ${activeCoord.label}!`);
        setFloatingPop({
          id: Date.now(),
          text: `+${res.earned_points} XP`,
          subtext: '+1 Sao Kho Báu',
          tone: 'amber',
        });
      } else {
        setStreak(0);
        sound.playWrong();
        setMascotMood('encourage');
        setMascotMsg(pickCheerMessage('encourage', activeStation));
      }
      setUnlockedStep((prev) => Math.max(prev, Math.min(questions.length - 1, activeStation + 1)));
    } finally {
      setSubmitting(false);
    }
  };

  const handleAdvance = () => {
    sound.playBoost();
    if (activeStation + 1 < questions.length) {
      const nextStation = activeStation + 1;
      setActiveStation(nextStation);
      setSelectedOpt(null);
      setMascotMood('idle');
      setMascotMsg(
        `Thuyền đang cập bến ${STATION_COORDS[nextStation % STATION_COORDS.length].label}!`
      );
    } else {
      sound.playComplete();
      const elapsed = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));
      onFinish(totalScore, correctCount, elapsed);
    }
  };

  return (
    <div className="relative space-y-5">
      <ConfettiBurst burstKey={burstKey} />
      <FloatingXpPopup pop={floatingPop} />

      {/* Interactive Visual Island Map */}
      <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl overflow-hidden">
        <div className="px-5 py-3.5 border-b border-cyan-500/15 flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <Compass className="w-5 h-5 text-sky-400" />
            <div>
              <h2 className="text-base font-extrabold text-white">Bản đồ khám phá 5 Đảo Tri Thức</h2>
              <p className="text-xs text-slate-400">
                Đã qua {Object.keys(stationResults).length}/{questions.length} trạm đảo
              </p>
            </div>
          </div>
          <div className="flex items-center gap-4 font-mono tabular-nums">
            <span className="inline-flex items-center gap-1 text-sm font-bold text-amber-400">
              <Star className="w-4 h-4 fill-amber-400" />
              {correctCount}/{questions.length} Sao
            </span>
            <span className="font-extrabold text-cyan-400 text-base">{totalScore} XP</span>
          </div>
        </div>

        <div className="relative aspect-[16/9] max-h-[340px] w-full bg-[#051022] overflow-hidden">
          <img
            src={MAP_IMAGE_URL}
            alt="Bản đồ khám phá 5 hòn đảo kiến thức Lớp 7"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
          <div className="absolute inset-0 bg-[#040B17]/30" />

          {/* Dashed Treasure Trail SVG */}
          <svg
            viewBox="0 0 100 100"
            preserveAspectRatio="none"
            className="absolute inset-0 w-full h-full pointer-events-none"
            aria-hidden="true"
          >
            <polyline
              points={questions
                .map((_, i) => {
                  const c = STATION_COORDS[i % STATION_COORDS.length];
                  return `${c.left},${c.top}`;
                })
                .join(' ')}
              fill="none"
              stroke="rgba(56, 189, 248, 0.7)"
              strokeWidth="0.7"
              strokeDasharray="2 1.8"
            />
          </svg>

          {/* Animated Sailing Explorer Ship */}
          <motion.div
            animate={{
              left: `${activeCoord.left}%`,
              top: `${Math.max(10, activeCoord.top - 11)}%`,
            }}
            transition={{ type: 'spring', stiffness: 90, damping: 16 }}
            className="absolute -translate-x-1/2 -translate-y-1/2 z-30 pointer-events-none"
          >
            <motion.div
              animate={{ y: [0, -3, 0] }}
              transition={{ repeat: Infinity, duration: 2, ease: 'easeInOut' }}
              className="w-9 h-9 rounded-full bg-amber-400/20 border border-amber-300/80 backdrop-blur-xs flex items-center justify-center shadow-lg"
            >
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
                <path d="M12 3V15M12 3L19 11H12" stroke="#FDE047" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
                <path d="M4 16H20L17.5 20H6.5L4 16Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.5" />
              </svg>
            </motion.div>
          </motion.div>

          {questions.map((q, idx) => {
            const coord = STATION_COORDS[idx % STATION_COORDS.length];
            const isUnlocked = idx <= unlockedStep;
            const res = stationResults[idx];
            const isActive = idx === activeStation;

            return (
              <button
                key={q.question_id}
                type="button"
                disabled={!isUnlocked}
                onClick={() => {
                  sound.playClick();
                  setActiveStation(idx);
                  setSelectedOpt(null);
                }}
                style={{ left: `${coord.left}%`, top: `${coord.top}%` }}
                className={`absolute -translate-x-1/2 -translate-y-1/2 flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-bold shadow-md transition-transform ${
                  isActive
                    ? 'scale-110 bg-sky-500 border-white text-white z-20'
                    : res?.is_correct
                      ? 'bg-emerald-600 border-white text-white z-10'
                      : res && !res.is_correct
                        ? 'bg-amber-600 border-white text-white z-10'
                        : isUnlocked
                          ? 'bg-[#08172E]/95 border-cyan-400/70 text-white hover:scale-105 z-10'
                          : 'bg-[#051022]/90 border-cyan-500/20 text-slate-400 cursor-not-allowed'
                }`}
              >
                {res?.is_correct ? (
                  <CheckCircle2 className="w-3.5 h-3.5" />
                ) : isUnlocked ? (
                  <MapPin className="w-3.5 h-3.5" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span className="whitespace-nowrap">Trạm {idx + 1}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Active Station Challenge Card */}
      {currentQ && (
        <div className="bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/25 rounded-2xl p-5 sm:p-7 space-y-5">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span className="font-bold text-cyan-400">{activeCoord.label}</span>
            <span>{currentQ.subject_name || 'Chương trình Lớp 7'}</span>
          </div>

          <GameMascotBanner mood={mascotMood} message={mascotMsg} streak={streak} />

          <h3 className="text-lg sm:text-xl font-bold text-white leading-relaxed">
            {currentQ.content}
          </h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            {currentQ.options.map((opt) => {
              const isSelected = selectedOpt === opt.option_id;
              let cls =
                'bg-[#051022] border-cyan-500/20 text-slate-100 hover:border-sky-400 hover:bg-[#0B203F]';
              if (isSelected && currentResult) {
                cls = currentResult.is_correct
                  ? 'bg-emerald-950/70 border-emerald-400 text-emerald-100'
                  : 'bg-rose-950/70 border-rose-500 text-rose-100';
              }
              return (
                <motion.button
                  key={opt.option_id}
                  type="button"
                  whileHover={currentResult || submitting ? undefined : { scale: 1.01 }}
                  whileTap={currentResult || submitting ? undefined : { scale: 0.985 }}
                  disabled={Boolean(currentResult) || submitting}
                  onClick={() => handleSelectOption(opt.option_id)}
                  className={`p-4 rounded-xl border text-left font-medium transition-colors flex items-center gap-3 ${cls}`}
                >
                  <span className="w-8 h-8 rounded-lg bg-[#08172E] border border-cyan-500/25 flex items-center justify-center font-mono font-bold text-sm text-sky-400 shrink-0">
                    {opt.option_key === 'TRUE' ? 'Đ' : opt.option_key === 'FALSE' ? 'S' : opt.option_key}
                  </span>
                  <span className="flex-1">{opt.option_content}</span>
                </motion.button>
              );
            })}
          </div>

          {currentResult && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              className={`p-4 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-4 ${
                currentResult.is_correct
                  ? 'bg-emerald-950/60 border-emerald-400/45 text-emerald-100'
                  : 'bg-rose-950/60 border-rose-500/45 text-rose-100'
              }`}
            >
              <div className="flex items-start gap-2.5">
                {currentResult.is_correct ? (
                  <CheckCircle2 className="w-5 h-5 text-emerald-400 shrink-0 mt-0.5" />
                ) : (
                  <XCircle className="w-5 h-5 text-rose-400 shrink-0 mt-0.5" />
                )}
                <div>
                  <p className="font-bold text-sm">
                    {currentResult.is_correct
                      ? `Chinh phục thành công Trạm ${activeStation + 1}! +${currentResult.earned_points} XP`
                      : `Đã hoàn tất Trạm ${activeStation + 1} · Đáp án đúng: ${currentResult.correct_keys.join(', ')}`}
                  </p>
                  <p className="text-sm text-slate-200 mt-1">{currentResult.explanation}</p>
                </div>
              </div>

              <button
                type="button"
                onClick={handleAdvance}
                className="flex items-center justify-center gap-2 bg-gradient-to-r from-emerald-500 to-teal-500 hover:from-emerald-400 hover:to-teal-400 text-white px-5 py-2.5 rounded-xl font-bold text-sm whitespace-nowrap shrink-0 transition-all"
              >
                <span>
                  {!allCompleted && activeStation + 1 < questions.length
                    ? `Giong buồm sang Trạm ${activeStation + 2}`
                    : 'Kết thúc hành trình'}
                </span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </motion.div>
          )}
        </div>
      )}
    </div>
  );
};
