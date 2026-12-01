import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { Flame, Sparkles, Star } from 'lucide-react';

const CONFETTI_COLORS = ['#38BDF8', '#10B981', '#FBBF24', '#A78BFA', '#FB7185', '#2DD4BF'];

const CONFETTI_PIECES = Array.from({ length: 18 }, (_, i) => {
  const angle = (i / 18) * Math.PI * 2;
  const dist = 58 + (i % 3) * 28;
  return {
    id: i,
    x: Math.round(Math.cos(angle) * dist),
    y: Math.round(Math.sin(angle) * dist) - 24,
    rotate: (i % 2 === 0 ? 1 : -1) * (120 + (i % 4) * 55),
    color: CONFETTI_COLORS[i % CONFETTI_COLORS.length],
    size: i % 3 === 0 ? 9 : 7,
  };
});

export const ConfettiBurst: React.FC<{ burstKey: number }> = ({ burstKey }) => {
  if (burstKey <= 0) return null;
  return (
    <div
      key={burstKey}
      aria-hidden="true"
      className="pointer-events-none absolute inset-x-0 top-14 flex justify-center overflow-visible z-30"
    >
      {CONFETTI_PIECES.map((p) => (
        <motion.span
          key={p.id}
          initial={{ opacity: 1, x: 0, y: 0, scale: 0.5, rotate: 0 }}
          animate={{ opacity: 0, x: p.x, y: p.y, scale: 1.1, rotate: p.rotate }}
          transition={{ duration: 0.72, ease: [0.16, 1, 0.3, 1] }}
          style={{
            position: 'absolute',
            width: p.size,
            height: p.size,
            borderRadius: p.id % 2 === 0 ? '9999px' : '2px',
            backgroundColor: p.color,
          }}
        />
      ))}
    </div>
  );
};

export interface FloatingPopState {
  id: number;
  text: string;
  subtext?: string;
  tone: 'emerald' | 'amber' | 'cyan';
}

export const FloatingXpPopup: React.FC<{ pop: FloatingPopState | null }> = ({ pop }) => {
  const toneClass =
    pop?.tone === 'amber'
      ? 'bg-amber-500/20 border-amber-400/70 text-amber-200'
      : pop?.tone === 'cyan'
        ? 'bg-cyan-500/20 border-cyan-400/70 text-cyan-200'
        : 'bg-emerald-500/20 border-emerald-400/70 text-emerald-200';

  return (
    <AnimatePresence>
      {pop && (
        <motion.div
          key={pop.id}
          initial={{ opacity: 0, y: 12, scale: 0.8 }}
          animate={{ opacity: 1, y: -22, scale: 1 }}
          exit={{ opacity: 0, y: -48, scale: 0.92 }}
          transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
          className={`pointer-events-none absolute right-6 top-12 z-30 px-3.5 py-1.5 rounded-xl border backdrop-blur-sm shadow-lg flex items-center gap-1.5 font-mono font-extrabold text-sm ${toneClass}`}
        >
          {pop.tone === 'amber' ? (
            <Flame className="w-4 h-4 text-amber-400" />
          ) : (
            <Sparkles className="w-4 h-4 text-emerald-400" />
          )}
          <span>{pop.text}</span>
          {pop.subtext && <span className="text-xs font-sans font-bold opacity-90">· {pop.subtext}</span>}
        </motion.div>
      )}
    </AnimatePresence>
  );
};

export type MascotMood = 'idle' | 'happy' | 'combo' | 'encourage';

const CORRECT_QUIPS = [
  'Chuẩn xác! Đầu óc nhạy bén quá!',
  'Tuyệt vời! Bạn vừa ghi điểm cực gọn!',
  'Đỉnh thật sự! Giữ vững phong độ nhé!',
  'Quá nhanh, quá chuẩn — tiếp đà chiến thắng!',
];

const COMBO_QUIPS = [
  'Chuỗi siêu đỉnh! Không gì cản được bạn!',
  'Cháy máy rồi! Phong độ quán quân Lớp 7!',
  'Liên hoàn chuẩn xác! Điểm XP đang bay cao!',
];

const ENCOURAGE_QUIPS = [
  'Suýt trúng rồi! Đọc mẹo giải thích để nhớ chắc hơn nhé.',
  'Không sao cả, câu sau mình gỡ lại ngay thôi!',
  'Mỗi lần thử là thêm một lần nhớ bài thật sâu!',
];

export function pickCheerMessage(mood: MascotMood, seedIndex: number, streak = 0): string {
  if (mood === 'combo') {
    const base = COMBO_QUIPS[seedIndex % COMBO_QUIPS.length];
    return streak >= 2 ? `Combo x${streak}! ${base}` : base;
  }
  if (mood === 'happy') {
    return CORRECT_QUIPS[seedIndex % CORRECT_QUIPS.length];
  }
  if (mood === 'encourage') {
    return ENCOURAGE_QUIPS[seedIndex % ENCOURAGE_QUIPS.length];
  }
  return 'Sẵn sàng chinh phục câu hỏi tiếp theo chưa nào?';
}

export const GameMascotBanner: React.FC<{
  mood: MascotMood;
  message: string;
  streak?: number;
}> = ({ mood, message, streak = 0 }) => {
  const containerClass =
    mood === 'combo'
      ? 'bg-amber-500/12 border-amber-400/40 text-amber-100'
      : mood === 'happy'
        ? 'bg-emerald-500/12 border-emerald-400/35 text-emerald-100'
        : mood === 'encourage'
          ? 'bg-sky-500/10 border-sky-400/30 text-sky-100'
          : 'bg-[#071529] border-cyan-500/20 text-slate-200';

  const faceStroke =
    mood === 'combo'
      ? '#FBBF24'
      : mood === 'happy'
        ? '#34D399'
        : mood === 'encourage'
          ? '#38BDF8'
          : '#22D3EE';

  return (
    <motion.div
      key={`${mood}-${message}`}
      initial={{ opacity: 0.75, y: 4 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18 }}
      className={`rounded-xl border px-3.5 py-2.5 flex items-center justify-between gap-3 ${containerClass}`}
    >
      <div className="flex items-center gap-3 min-w-0">
        {/* Playful Mini Robot/Owl Study Buddy SVG */}
        <motion.div
          animate={
            mood === 'combo' || mood === 'happy'
              ? { y: [0, -3, 0], rotate: [0, -4, 4, 0] }
              : { y: 0, rotate: 0 }
          }
          transition={{ duration: 0.4 }}
          className="w-9 h-9 rounded-lg bg-[#051022] border border-cyan-500/30 flex items-center justify-center shrink-0"
        >
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" aria-hidden="true">
            <rect x="4" y="6" width="16" height="13" rx="5" stroke={faceStroke} strokeWidth="1.8" />
            <path d="M12 3V6" stroke={faceStroke} strokeWidth="1.8" strokeLinecap="round" />
            <circle cx="12" cy="2.5" r="1.4" fill={faceStroke} />
            {mood === 'happy' || mood === 'combo' ? (
              <>
                <path d="M8.5 11.5C9 10.5 10 10.5 10.5 11.5" stroke={faceStroke} strokeWidth="1.8" strokeLinecap="round" />
                <path d="M13.5 11.5C14 10.5 15 10.5 15.5 11.5" stroke={faceStroke} strokeWidth="1.8" strokeLinecap="round" />
                <path d="M9 14.8C10 16.2 14 16.2 15 14.8" stroke={faceStroke} strokeWidth="1.8" strokeLinecap="round" />
              </>
            ) : mood === 'encourage' ? (
              <>
                <circle cx="9.5" cy="11.5" r="1.2" fill={faceStroke} />
                <circle cx="14.5" cy="11.5" r="1.2" fill={faceStroke} />
                <path d="M9.5 15.2H14.5" stroke={faceStroke} strokeWidth="1.8" strokeLinecap="round" />
              </>
            ) : (
              <>
                <circle cx="9.5" cy="11.5" r="1.2" fill={faceStroke} />
                <circle cx="14.5" cy="11.5" r="1.2" fill={faceStroke} />
                <path d="M10 15C11 15.8 13 15.8 14 15" stroke={faceStroke} strokeWidth="1.8" strokeLinecap="round" />
              </>
            )}
          </svg>
        </motion.div>

        <p className="text-xs sm:text-sm font-semibold truncate">{message}</p>
      </div>

      {streak >= 2 && (
        <div className="inline-flex items-center gap-1 text-xs font-mono font-extrabold text-amber-300 shrink-0 tabular-nums">
          <Flame className="w-3.5 h-3.5 text-amber-400" />
          <span>x{streak}</span>
        </div>
      )}
    </motion.div>
  );
};

export const VictoryStars: React.FC<{ accuracyPct: number }> = ({ accuracyPct }) => {
  const starCount = accuracyPct >= 80 ? 3 : accuracyPct >= 50 ? 2 : 1;
  return (
    <div className="flex items-center justify-center gap-2 mb-3">
      {[1, 2, 3].map((idx) => {
        const lit = idx <= starCount;
        return (
          <motion.div
            key={idx}
            initial={{ opacity: 0, scale: 0.4, y: 12 }}
            animate={{ opacity: 1, scale: lit ? 1.08 : 0.9, y: 0 }}
            transition={{ delay: idx * 0.12, type: 'spring', stiffness: 260, damping: 16 }}
            className={`w-11 h-11 rounded-xl border flex items-center justify-center ${
              lit
                ? 'bg-amber-500/15 border-amber-400/50 text-amber-400 shadow-[0_0_20px_-4px_rgba(251,191,36,0.5)]'
                : 'bg-[#071529] border-cyan-500/15 text-slate-600'
            }`}
          >
            <Star className={`w-6 h-6 ${lit ? 'fill-amber-400' : ''}`} />
          </motion.div>
        );
      })}
    </div>
  );
};
