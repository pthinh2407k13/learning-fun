import React, { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  ArrowRight,
  Compass,
  FlaskConical,
  Gauge,
  GitCompare,
  Grid3X3,
  KeyRound,
  Layers,
  Swords,
  Zap,
} from 'lucide-react';
import { apiRequest } from '../api/client';
import type { DifficultyLevel, GameType, Subject } from '../types/models';

interface CompactGameItem {
  type: GameType;
  title: string;
  mechanic: string;
  icon: React.ElementType;
  accent: {
    hoverBorder: string;
    iconBox: string;
    titleHover: string;
  };
}

type DifficultyFilter = 'ALL' | DifficultyLevel;

const DIFFICULTY_OPTIONS: Array<{
  value: DifficultyFilter;
  label: string;
  activeClass: string;
  cardLabelClass: string;
}> = [
  {
    value: 'ALL',
    label: 'Tổng hợp',
    activeClass: 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200',
    cardLabelClass: 'bg-cyan-500/10 border-cyan-400/30 text-cyan-300',
  },
  {
    value: 'EASY',
    label: 'Nhận biết',
    activeClass: 'bg-emerald-500/15 border-emerald-400/60 text-emerald-300',
    cardLabelClass: 'bg-emerald-500/10 border-emerald-400/30 text-emerald-300',
  },
  {
    value: 'MEDIUM',
    label: 'Thông hiểu',
    activeClass: 'bg-sky-500/15 border-sky-400/60 text-sky-300',
    cardLabelClass: 'bg-sky-500/10 border-sky-400/30 text-sky-300',
  },
  {
    value: 'HARD',
    label: 'Vận dụng',
    activeClass: 'bg-amber-500/15 border-amber-400/60 text-amber-300',
    cardLabelClass: 'bg-amber-500/10 border-amber-400/30 text-amber-300',
  },
  {
    value: 'GENIUS',
    label: 'Nâng cao',
    activeClass: 'bg-purple-500/15 border-purple-400/60 text-purple-300',
    cardLabelClass: 'bg-purple-500/10 border-purple-400/30 text-purple-300',
  },
];

const GAMES_LIST: CompactGameItem[] = [
  {
    type: 'ARENA',
    title: 'Đấu trường tri thức',
    mechanic: 'Trắc nghiệm 20s · Combo điểm',
    icon: Swords,
    accent: {
      hoverBorder: 'hover:border-indigo-400/55',
      iconBox: 'bg-indigo-500/15 border-indigo-400/35 text-indigo-400',
      titleHover: 'group-hover:text-indigo-300',
    },
  },
  {
    type: 'RACE',
    title: 'Đường đua kiến thức',
    mechanic: 'Tăng tốc vượt chướng ngại',
    icon: Gauge,
    accent: {
      hoverBorder: 'hover:border-emerald-400/55',
      iconBox: 'bg-emerald-500/15 border-emerald-400/35 text-emerald-400',
      titleHover: 'group-hover:text-emerald-300',
    },
  },
  {
    type: 'DECODE',
    title: 'Giải mã bí mật',
    mechanic: 'Lật mảnh ghép · Đọc hiểu',
    icon: KeyRound,
    accent: {
      hoverBorder: 'hover:border-amber-400/55',
      iconBox: 'bg-amber-500/15 border-amber-400/35 text-amber-400',
      titleHover: 'group-hover:text-amber-300',
    },
  },
  {
    type: 'MATCH',
    title: 'Ghép đôi thông minh',
    mechanic: 'Nối cặp thuật ngữ & công thức',
    icon: GitCompare,
    accent: {
      hoverBorder: 'hover:border-violet-400/55',
      iconBox: 'bg-violet-500/15 border-violet-400/35 text-violet-400',
      titleHover: 'group-hover:text-violet-300',
    },
  },
  {
    type: 'CHALLENGE_60S',
    title: 'Thử thách 60 giây',
    mechanic: 'Phản xạ tốc độ trong 1 phút',
    icon: Zap,
    accent: {
      hoverBorder: 'hover:border-rose-400/55',
      iconBox: 'bg-rose-500/15 border-rose-400/35 text-rose-400',
      titleHover: 'group-hover:text-rose-300',
    },
  },
  {
    type: 'CROSSWORD',
    title: 'Ô chữ kiến thức',
    mechanic: 'Giải hàng ngang mở từ khóa',
    icon: Grid3X3,
    accent: {
      hoverBorder: 'hover:border-teal-400/55',
      iconBox: 'bg-teal-500/15 border-teal-400/35 text-teal-400',
      titleHover: 'group-hover:text-teal-300',
    },
  },
  {
    type: 'MAP_EXP',
    title: 'Bản đồ khám phá',
    mechanic: 'Chinh phục 5 đảo liên môn',
    icon: Compass,
    accent: {
      hoverBorder: 'hover:border-sky-400/55',
      iconBox: 'bg-sky-500/15 border-sky-400/35 text-sky-400',
      titleHover: 'group-hover:text-sky-300',
    },
  },
  {
    type: 'LAB',
    title: 'Phòng thí nghiệm',
    mechanic: 'Sắp xếp quy trình KHTN 7',
    icon: FlaskConical,
    accent: {
      hoverBorder: 'hover:border-fuchsia-400/55',
      iconBox: 'bg-fuchsia-500/15 border-fuchsia-400/35 text-fuchsia-400',
      titleHover: 'group-hover:text-fuchsia-300',
    },
  },
];

export const GamesHubPage: React.FC = () => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<string>(
    searchParams.get('subjectId') || 'ALL'
  );
  const [selectedDifficulty, setSelectedDifficulty] = useState<DifficultyFilter>('ALL');

  useEffect(() => {
    const paramSubject = searchParams.get('subjectId');
    if (paramSubject) {
      setSelectedSubject(paramSubject);
    }
  }, [searchParams]);

  useEffect(() => {
    apiRequest<{ subjects: Subject[] }>('/api/curriculum')
      .then((res) => setSubjects(res.subjects))
      .catch(() => {});
  }, []);

  const currentDifficulty =
    DIFFICULTY_OPTIONS.find((opt) => opt.value === selectedDifficulty) || DIFFICULTY_OPTIONS[0];

  const handleLaunchGame = (gameType: GameType) => {
    const params = new URLSearchParams();
    if (selectedSubject !== 'ALL') params.set('subjectId', selectedSubject);
    if (selectedDifficulty !== 'ALL') params.set('difficulty', selectedDifficulty);
    const qs = params.toString();
    navigate(`/play/${gameType}${qs ? `?${qs}` : ''}`);
  };

  return (
    <div className="space-y-4">
      {/* Compact Subject & Difficulty Filter Strip */}
      <section className="space-y-2.5">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedSubject('ALL')}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
              selectedSubject === 'ALL'
                ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 shadow-[0_0_16px_-4px_rgba(34,211,238,0.4)]'
                : 'bg-[#071529] border-cyan-500/20 text-slate-300 hover:border-cyan-400/40 hover:text-white'
            }`}
          >
            Tất cả môn
          </button>
          {subjects.map((sub) => {
            const isActive = selectedSubject === sub.id;
            return (
              <button
                key={sub.id}
                type="button"
                onClick={() => setSelectedSubject(sub.id)}
                className={`px-3.5 py-1.5 rounded-xl text-xs font-bold border transition-all ${
                  isActive
                    ? 'bg-cyan-500/15 border-cyan-400/60 text-cyan-200 shadow-[0_0_16px_-4px_rgba(34,211,238,0.4)]'
                    : 'bg-[#071529] border-cyan-500/20 text-slate-300 hover:border-cyan-400/40 hover:text-white'
                }`}
              >
                {sub.name.replace(' 7', '')}
              </button>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
            <Layers className="w-3.5 h-3.5 text-cyan-400" />
            Mức độ:
          </span>
          {DIFFICULTY_OPTIONS.map((opt) => {
            const isActive = selectedDifficulty === opt.value;
            return (
              <button
                key={opt.value}
                type="button"
                onClick={() => setSelectedDifficulty(opt.value)}
                className={`px-3 py-1 rounded-lg text-xs font-semibold border transition-all ${
                  isActive
                    ? opt.activeClass
                    : 'bg-[#061122] border-cyan-500/15 text-slate-400 hover:border-cyan-400/35 hover:text-slate-200'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </section>

      {/* Compact 4-Column Grid for All 8 Games */}
      <section className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
        {GAMES_LIST.map((game) => {
          const Icon = game.icon;
          return (
            <button
              key={game.type}
              type="button"
              onClick={() => handleLaunchGame(game.type)}
              className={`group text-left bg-gradient-to-b from-[#08172E] to-[#061224] border border-cyan-500/20 rounded-xl p-4 transition-all duration-150 hover:-translate-y-0.5 flex flex-col justify-between gap-3.5 ${game.accent.hoverBorder}`}
            >
              <div className="flex items-center justify-between gap-2">
                <div
                  className={`w-9 h-9 rounded-lg border flex items-center justify-center shrink-0 ${game.accent.iconBox}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <span
                  className={`px-2.5 py-1 rounded-lg border text-[11px] font-bold tracking-wide truncate transition-colors ${currentDifficulty.cardLabelClass}`}
                >
                  {currentDifficulty.label}
                </span>
                <ArrowRight className="w-4 h-4 text-slate-500 group-hover:text-cyan-300 group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>

              <div className="min-w-0">
                <h3
                  className={`text-sm font-bold text-white truncate transition-colors ${game.accent.titleHover}`}
                >
                  {game.title}
                </h3>
                <p className="text-xs text-slate-400 mt-1 truncate">{game.mechanic}</p>
              </div>
            </button>
          );
        })}
      </section>
    </div>
  );
};
