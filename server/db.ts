import fs from 'node:fs';
import path from 'node:path';
import {
  createAdvancedDifficultySeedQuestions,
  createMultiSubjectSeedAnswers,
  createMultiSubjectSeedSessions,
  createSeedDatabase,
  type DatabaseSchema,
  type StoredUser,
} from './seed.ts';
import type { Profile, Question, StudentQuestion } from '../src/types/models.ts';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'smart_learning_db.json');

let memoryDb: DatabaseSchema | null = null;

function ensureLoaded(): DatabaseSchema {
  if (memoryDb) return memoryDb;
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      memoryDb = JSON.parse(raw) as DatabaseSchema;
      // Backfill rich multi-subject answers once for existing local DBs so subject leaderboards are populated
      let mutated = false;
      if (!memoryDb.game_answers.some((ga) => ga.id === 'ga-seed-sub-1')) {
        const extraSessions = createMultiSubjectSeedSessions().filter(
          (s) => !memoryDb!.game_sessions.some((existing) => existing.id === s.id)
        );
        const extraAnswers = createMultiSubjectSeedAnswers().filter(
          (a) => !memoryDb!.game_answers.some((existing) => existing.id === a.id)
        );
        memoryDb.game_sessions.push(...extraSessions);
        memoryDb.game_answers.push(...extraAnswers);
        mutated = true;
      }
      // Ensure deprecated seed answers for student-1 (ENG & HIST_GEO) are removed so unpracticed subject state works out of the box
      const deprecatedSeedAnswerIds = new Set([
        'ga-seed-6',
        'ga-seed-sub-6',
        'ga-seed-sub-7',
        'ga-seed-sub-12',
      ]);
      const beforeCount = memoryDb.game_answers.length;
      memoryDb.game_answers = memoryDb.game_answers.filter(
        (ga) => !deprecatedSeedAnswerIds.has(ga.id)
      );
      if (memoryDb.game_answers.length !== beforeCount) {
        mutated = true;
      }
      // Backfill Vận dụng (HARD) and Nâng cao (GENIUS) questions once
      if (!memoryDb.questions.some((q) => q.id === 'q-adv-math-hard-1')) {
        const adv = createAdvancedDifficultySeedQuestions();
        const newQs = adv.questions.filter(
          (q) => !memoryDb!.questions.some((existing) => existing.id === q.id)
        );
        const newOpts = adv.options.filter(
          (o) => !memoryDb!.question_options.some((existing) => existing.id === o.id)
        );
        memoryDb.questions.push(...newQs);
        memoryDb.question_options.push(...newOpts);
        mutated = true;
      }
      if (mutated) {
        saveDb();
      }
      return memoryDb;
    } catch (err) {
      console.error('Failed to read local DB file, re-initializing seed data:', err);
    }
  }
  memoryDb = createSeedDatabase();
  saveDb();
  return memoryDb;
}

export function getDb(): DatabaseSchema {
  return ensureLoaded();
}

export function saveDb(): void {
  if (!memoryDb) return;
  fs.mkdirSync(DATA_DIR, { recursive: true });
  const tmpPath = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpPath, JSON.stringify(memoryDb, null, 2), 'utf8');
  fs.renameSync(tmpPath, DB_FILE);
}

export function toPublicProfile(user: StoredUser): Profile {
  const { password_hash: _ignored, ...profile } = user;
  return profile;
}

export function computeLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(xp / 180) + 1);
}

export function hydrateQuestionForTeacher(db: DatabaseSchema, questionId: string): Question | null {
  const q = db.questions.find((item) => item.id === questionId);
  if (!q) return null;
  const lesson = db.lessons.find((l) => l.id === q.lesson_id);
  const topic = lesson ? db.topics.find((t) => t.id === lesson.topic_id) : undefined;
  const subject = topic ? db.subjects.find((s) => s.id === topic.subject_id) : undefined;
  const options = db.question_options.filter((o) => o.question_id === q.id);

  return {
    ...q,
    options,
    lesson_title: lesson?.title,
    topic_title: topic?.title,
    subject_id: subject?.id,
    subject_name: subject?.name,
    subject_code: subject?.code,
  };
}

/**
 * Mirrors SQL view `public.student_question_view`:
 * NEVER exposes `is_correct` or `explanation` to student clients prior to grading.
 */
export function toStudentQuestionView(db: DatabaseSchema, questionId: string): StudentQuestion | null {
  const q = db.questions.find((item) => item.id === questionId);
  if (!q) return null;
  const lesson = db.lessons.find((l) => l.id === q.lesson_id);
  const topic = lesson ? db.topics.find((t) => t.id === lesson.topic_id) : undefined;
  const subject = topic ? db.subjects.find((s) => s.id === topic.subject_id) : undefined;
  const rawOptions = db.question_options.filter((o) => o.question_id === q.id);

  // For FILL_BLANK (Crossword / fill-in), never send the answer string to the client; only send length metadata.
  if (q.type === 'FILL_BLANK') {
    const answerOpt = rawOptions[0];
    const len = answerOpt ? answerOpt.content.trim().length : 0;
    return {
      question_id: q.id,
      lesson_id: q.lesson_id,
      type: q.type,
      difficulty: q.difficulty,
      content: q.content,
      media_url: q.media_url ?? null,
      media_type: q.media_type ?? 'NONE',
      subject_name: subject?.name,
      subject_code: subject?.code,
      lesson_title: lesson?.title,
      options: [
        {
          option_id: answerOpt?.id ?? `${q.id}-hint`,
          option_key: 'LENGTH',
          option_content: String(len),
        },
      ],
    };
  }

  // For ORDERING, shuffle the options deterministically-randomly so client cannot read option_key "1,2,3,4"
  if (q.type === 'ORDERING') {
    const shuffled = [...rawOptions]
      .map((o) => ({
        option_id: o.id,
        option_key: 'STEP',
        option_content: o.content,
        sort: Math.random(),
      }))
      .sort((a, b) => a.sort - b.sort)
      .map(({ option_id, option_key, option_content }) => ({
        option_id,
        option_key,
        option_content,
      }));
    return {
      question_id: q.id,
      lesson_id: q.lesson_id,
      type: q.type,
      difficulty: q.difficulty,
      content: q.content,
      media_url: q.media_url ?? null,
      media_type: q.media_type ?? 'NONE',
      subject_name: subject?.name,
      subject_code: subject?.code,
      lesson_title: lesson?.title,
      options: shuffled,
    };
  }

  // For MATCHING, split Left and Right columns and shuffle Right side so keys cannot be inferred
  if (q.type === 'MATCHING') {
    const leftItems = rawOptions.map((o, i) => {
      const [leftText] = o.content.split('::');
      return {
        option_id: `${o.id}::L`,
        option_key: `L${i + 1}`,
        option_content: leftText?.trim() ?? o.content,
      };
    });
    const rightItems = rawOptions
      .map((o, i) => {
        const parts = o.content.split('::');
        return {
          option_id: `${o.id}::R`,
          option_key: `R${i + 1}`,
          option_content: (parts[1] ?? o.content).trim(),
          sort: Math.random(),
        };
      })
      .sort((a, b) => a.sort - b.sort)
      .map(({ option_id, option_key, option_content }) => ({
        option_id,
        option_key,
        option_content,
      }));

    return {
      question_id: q.id,
      lesson_id: q.lesson_id,
      type: q.type,
      difficulty: q.difficulty,
      content: q.content,
      media_url: q.media_url ?? null,
      media_type: q.media_type ?? 'NONE',
      subject_name: subject?.name,
      subject_code: subject?.code,
      lesson_title: lesson?.title,
      options: [...leftItems, ...rightItems],
    };
  }

  return {
    question_id: q.id,
    lesson_id: q.lesson_id,
    type: q.type,
    difficulty: q.difficulty,
    content: q.content,
    media_url: q.media_url ?? null,
    media_type: q.media_type ?? 'NONE',
    subject_name: subject?.name,
    subject_code: subject?.code,
    lesson_title: lesson?.title,
    options: rawOptions.map((o) => ({
      option_id: o.id,
      option_key: o.option_key,
      option_content: o.content,
    })),
  };
}
