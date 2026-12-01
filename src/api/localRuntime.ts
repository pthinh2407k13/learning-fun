import {
  createSeedDatabase,
  type DatabaseSchema,
  type StoredUser,
} from '../data/grade7SeedData';
import type {
  DifficultyLevel,
  GameType,
  Profile,
  Question,
  QuestionType,
  StudentQuestion,
  UserRole,
} from '../types/models';

const STORAGE_KEY = 'hocvui_lop7_static_db_v1';

interface LocalTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
  exp: number;
}

class LocalApiHttpError extends Error {
  status: number;
  constructor(message: string, status: number) {
    super(message);
    this.status = status;
  }
}

function makeId(prefix: string): string {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}`;
}

// Deterministic salted hash for static-host fallback (never stores plaintext passwords)
function hashLocalPassword(plain: string, salt = 'hv7static2026'): string {
  const input = `${salt}::${plain}::hocvui`;
  let h1 = 0xdeadbeef ^ input.length;
  let h2 = 0x41c6ce57 ^ input.length;
  for (let i = 0; i < input.length; i++) {
    const ch = input.charCodeAt(i);
    h1 = Math.imul(h1 ^ ch, 2654435761);
    h2 = Math.imul(h2 ^ ch, 1597334677);
  }
  h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
  h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
  const digest = (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(16).padStart(14, '0');
  return `lh1:${salt}:${digest}`;
}

function verifyLocalPassword(plain: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 3 || parts[0] !== 'lh1') return false;
  return hashLocalPassword(plain, parts[1]) === stored;
}

function signLocalToken(user: { id: string; email: string; role: UserRole }): string {
  const payload: LocalTokenPayload = {
    sub: user.id,
    email: user.email,
    role: user.role,
    exp: Date.now() + 7 * 24 * 60 * 60 * 1000,
  };
  const encoded = btoa(unescape(encodeURIComponent(JSON.stringify(payload))));
  return `local.${encoded}`;
}

function verifyLocalToken(token: string | null): LocalTokenPayload | null {
  if (!token || !token.startsWith('local.')) return null;
  try {
    const raw = decodeURIComponent(escape(atob(token.slice(6))));
    const parsed = JSON.parse(raw) as LocalTokenPayload;
    if (!parsed.sub || !parsed.role || parsed.exp < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

let cachedDb: DatabaseSchema | null = null;

function getLocalDb(): DatabaseSchema {
  if (cachedDb) return cachedDb;
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as DatabaseSchema;
      if (Array.isArray(parsed.profiles) && Array.isArray(parsed.questions)) {
        cachedDb = parsed;
        return cachedDb;
      }
    }
  } catch {
    // ignore corrupted localStorage and re-seed
  }
  cachedDb = createSeedDatabase((plain) => hashLocalPassword(plain));
  saveLocalDb();
  return cachedDb;
}

function saveLocalDb(): void {
  if (!cachedDb) return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cachedDb));
  } catch {
    // ignore quota errors
  }
}

function toPublicProfile(user: StoredUser): Profile {
  const { password_hash: _ignored, ...profile } = user;
  return profile;
}

function computeLevelFromXp(xp: number): number {
  return Math.max(1, Math.floor(xp / 180) + 1);
}

function normalizeVietnameseAnswer(val: string): string {
  return val
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/\s+/g, '')
    .toUpperCase()
    .trim();
}

function hydrateQuestionForTeacher(db: DatabaseSchema, questionId: string): Question | null {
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

function toStudentQuestionView(db: DatabaseSchema, questionId: string): StudentQuestion | null {
  const q = db.questions.find((item) => item.id === questionId);
  if (!q) return null;
  const lesson = db.lessons.find((l) => l.id === q.lesson_id);
  const topic = lesson ? db.topics.find((t) => t.id === lesson.topic_id) : undefined;
  const subject = topic ? db.subjects.find((s) => s.id === topic.subject_id) : undefined;
  const rawOptions = db.question_options.filter((o) => o.question_id === q.id);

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

function selectQuestionsForGame(
  db: DatabaseSchema,
  gameType: GameType,
  subjectId?: string,
  difficulty?: DifficultyLevel | 'ALL'
): string[] {
  const matchesSubject = (lessonId: string) => {
    if (!subjectId || subjectId === 'ALL') return true;
    const lesson = db.lessons.find((l) => l.id === lessonId);
    const topic = lesson ? db.topics.find((t) => t.id === lesson.topic_id) : undefined;
    return topic?.subject_id === subjectId;
  };
  const matchesDifficulty = (qDiff: DifficultyLevel) => {
    if (!difficulty || difficulty === 'ALL') return true;
    return qDiff === difficulty;
  };

  const compatibleTypes: Record<GameType, QuestionType[]> = {
    ARENA: ['SINGLE_CHOICE', 'TRUE_FALSE'],
    RACE: ['SINGLE_CHOICE', 'TRUE_FALSE'],
    DECODE: ['READING', 'SITUATION', 'SINGLE_CHOICE'],
    MATCH: ['MATCHING'],
    CHALLENGE_60S: ['TRUE_FALSE', 'SINGLE_CHOICE'],
    CROSSWORD: ['FILL_BLANK'],
    MAP_EXP: ['SINGLE_CHOICE', 'READING', 'SITUATION', 'TRUE_FALSE'],
    LAB: ['ORDERING', 'DRAG_DROP'],
  };

  const preferred = compatibleTypes[gameType] || ['SINGLE_CHOICE'];

  let pool = db.questions.filter(
    (q) =>
      preferred.includes(q.type) &&
      matchesSubject(q.lesson_id) &&
      matchesDifficulty(q.difficulty)
  );

  if (pool.length === 0 && difficulty && difficulty !== 'ALL') {
    pool = db.questions.filter(
      (q) => preferred.includes(q.type) && matchesDifficulty(q.difficulty)
    );
  }
  if (pool.length === 0) {
    pool = db.questions.filter(
      (q) => preferred.includes(q.type) && matchesSubject(q.lesson_id)
    );
  }
  if (pool.length === 0) {
    pool = db.questions.filter((q) => preferred.includes(q.type));
  }

  const limitByGame: Record<GameType, number> = {
    ARENA: 6,
    RACE: 5,
    DECODE: 6,
    MATCH: 3,
    CHALLENGE_60S: 10,
    CROSSWORD: 5,
    MAP_EXP: 5,
    LAB: 3,
  };

  return pool.slice(0, limitByGame[gameType] || 6).map((q) => q.id);
}

function requireLocalAuth(token: string | null): LocalTokenPayload {
  const payload = verifyLocalToken(token);
  if (!payload) {
    throw new LocalApiHttpError('Phiên đăng nhập không hợp lệ hoặc đã hết hạn.', 401);
  }
  return payload;
}

function requireLocalRole(auth: LocalTokenPayload, ...roles: UserRole[]): void {
  if (!roles.includes(auth.role)) {
    throw new LocalApiHttpError('Bạn không có quyền thực hiện thao tác này.', 403);
  }
}

function parseJsonBody(body?: BodyInit | null): Record<string, unknown> {
  if (!body || typeof body !== 'string') return {};
  try {
    return JSON.parse(body) as Record<string, unknown>;
  } catch {
    return {};
  }
}

export async function handleLocalApiRequest<T>(
  rawUrl: string,
  options: RequestInit = {},
  accessToken: string | null = null
): Promise<T> {
  const method = (options.method || 'GET').toUpperCase();
  const parsedUrl = new URL(rawUrl, window.location.origin);
  const pathname = parsedUrl.pathname;
  const query = parsedUrl.searchParams;
  const body = parseJsonBody(options.body);
  const db = getLocalDb();

  // ================== AUTH ==================
  if (method === 'POST' && pathname === '/api/auth/login') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    if (!email || !password) {
      throw new LocalApiHttpError('Vui lòng nhập đầy đủ email và mật khẩu.', 400);
    }
    const user = db.profiles.find((p) => p.email.toLowerCase() === email);
    if (!user || !verifyLocalPassword(password, user.password_hash)) {
      throw new LocalApiHttpError('Email hoặc mật khẩu không chính xác.', 401);
    }
    const token = signLocalToken({ id: user.id, email: user.email, role: user.role });
    return { token, profile: toPublicProfile(user) } as T;
  }

  if (method === 'POST' && pathname === '/api/auth/register') {
    const email = String(body.email || '').trim().toLowerCase();
    const password = String(body.password || '');
    const fullName = String(body.full_name || '').trim();
    const requestedRole = String(body.role || 'STUDENT').toUpperCase();

    if (!email || !email.includes('@') || password.length < 6 || fullName.length < 2) {
      throw new LocalApiHttpError(
        'Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự.',
        400
      );
    }
    const safeRole: UserRole = requestedRole === 'PARENT' ? 'PARENT' : 'STUDENT';
    if (db.profiles.some((p) => p.email.toLowerCase() === email)) {
      throw new LocalApiHttpError('Email này đã được đăng ký trong hệ thống.', 409);
    }

    const now = new Date().toISOString();
    const newId = makeId('usr');
    const newUser: StoredUser = {
      id: newId,
      email,
      full_name: fullName,
      role: safeRole,
      phone: body.phone ? String(body.phone).trim() : null,
      xp_points: 0,
      level: 1,
      created_at: now,
      updated_at: now,
      password_hash: hashLocalPassword(password),
    };
    db.profiles.push(newUser);
    if (safeRole === 'STUDENT' && db.classes[0]) {
      db.class_members.push({
        id: makeId('cm'),
        class_id: db.classes[0].id,
        student_id: newId,
      });
    }
    saveLocalDb();

    const token = signLocalToken({ id: newUser.id, email: newUser.email, role: newUser.role });
    return { token, profile: toPublicProfile(newUser) } as T;
  }

  // All routes below require authentication
  const auth = requireLocalAuth(accessToken);

  if (method === 'GET' && pathname === '/api/auth/me') {
    const user = db.profiles.find((p) => p.id === auth.sub);
    if (!user) throw new LocalApiHttpError('Không tìm thấy hồ sơ người dùng.', 404);
    return { profile: toPublicProfile(user) } as T;
  }

  if (method === 'PATCH' && pathname === '/api/auth/profile') {
    const user = db.profiles.find((p) => p.id === auth.sub);
    if (!user) throw new LocalApiHttpError('Không tìm thấy tài khoản.', 404);
    if (typeof body.full_name === 'string' && body.full_name.trim().length >= 2) {
      user.full_name = body.full_name.trim();
    }
    if (typeof body.phone === 'string') {
      user.phone = body.phone.trim();
    }
    user.updated_at = new Date().toISOString();
    saveLocalDb();
    return { profile: toPublicProfile(user) } as T;
  }

  // ================== CURRICULUM & LEADERBOARD ==================
  if (method === 'GET' && pathname === '/api/curriculum') {
    return {
      textbook_series: db.textbook_series,
      subjects: db.subjects,
      topics: db.topics,
      lessons: db.lessons,
    } as T;
  }

  if (method === 'GET' && pathname === '/api/leaderboard') {
    const currentUserId = auth.sub;
    const currentUserRole = auth.role;

    const lessonToSubject = new Map<string, string>();
    db.lessons.forEach((lesson) => {
      const topic = db.topics.find((t) => t.id === lesson.topic_id);
      if (topic) lessonToSubject.set(lesson.id, topic.subject_id);
    });
    const questionToSubject = new Map<string, string>();
    db.questions.forEach((q) => {
      const subId = lessonToSubject.get(q.lesson_id);
      if (subId) questionToSubject.set(q.id, subId);
    });
    const sessionToStudent = new Map<string, string>();
    db.game_sessions.forEach((gs) => {
      sessionToStudent.set(gs.id, gs.student_id);
    });

    const studentProfiles = db.profiles.filter((p) => p.role === 'STUDENT');
    const studentMeta = new Map<
      string,
      {
        full_name: string;
        class_name: string;
        xp_points: number;
        level: number;
        completed_sessions: number;
      }
    >();

    studentProfiles.forEach((s) => {
      const membership = db.class_members.find((cm) => cm.student_id === s.id);
      const cls = membership ? db.classes.find((c) => c.id === membership.class_id) : undefined;
      const sessions = db.game_sessions.filter((gs) => gs.student_id === s.id && gs.completed);
      studentMeta.set(s.id, {
        full_name: s.full_name,
        class_name: cls?.name || 'Lớp 7',
        xp_points: s.xp_points,
        level: s.level,
        completed_sessions: sessions.length,
      });
    });

    type SubStat = { xp: number; answered: number; correct: number; sessionIds: Set<string> };
    const statsMap = new Map<string, Map<string, SubStat>>();
    studentProfiles.forEach((s) => {
      const subMap = new Map<string, SubStat>();
      db.subjects.forEach((sub) => {
        subMap.set(sub.id, { xp: 0, answered: 0, correct: 0, sessionIds: new Set() });
      });
      statsMap.set(s.id, subMap);
    });

    db.game_answers.forEach((ga) => {
      const studentId = sessionToStudent.get(ga.session_id);
      const subjectId = questionToSubject.get(ga.question_id);
      if (!studentId || !subjectId) return;
      const subStat = statsMap.get(studentId)?.get(subjectId);
      if (!subStat) return;
      subStat.xp += ga.earned_points;
      subStat.answered += 1;
      if (ga.is_correct) subStat.correct += 1;
      subStat.sessionIds.add(ga.session_id);
    });

    const by_subject: Record<string, unknown[]> = {};
    const currentUserBySubject: Record<string, unknown> = {};

    const subject_leaders = db.subjects.map((sub) => {
      const rows = studentProfiles
        .map((s) => {
          const meta = studentMeta.get(s.id)!;
          const st = statsMap.get(s.id)!.get(sub.id)!;
          const accuracy = st.answered > 0 ? Math.round((st.correct / st.answered) * 100) : 0;
          return {
            id: s.id,
            full_name: meta.full_name,
            class_name: meta.class_name,
            level: meta.level,
            subject_xp: st.xp,
            answered_count: st.answered,
            correct_count: st.correct,
            accuracy,
            sessions_count: st.sessionIds.size,
          };
        })
        .filter((row) => row.answered_count > 0)
        .sort((a, b) => {
          if (b.subject_xp !== a.subject_xp) return b.subject_xp - a.subject_xp;
          if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
          return b.answered_count - a.answered_count;
        })
        .map((row, idx) => ({ rank: idx + 1, ...row }));

      by_subject[sub.id] = rows;

      const myRow = rows.find((r) => r.id === currentUserId);
      currentUserBySubject[sub.id] = myRow
        ? {
            has_practiced: true,
            rank: myRow.rank,
            subject_xp: myRow.subject_xp,
            answered_count: myRow.answered_count,
            correct_count: myRow.correct_count,
            accuracy: myRow.accuracy,
          }
        : {
            has_practiced: false,
            rank: null,
            subject_xp: 0,
            answered_count: 0,
            correct_count: 0,
            accuracy: 0,
          };

      const top = rows[0];
      return {
        subject_id: sub.id,
        subject_name: sub.name,
        code: sub.code,
        color_code: sub.color_code,
        leader_id: top ? top.id : null,
        leader_name: top ? top.full_name : null,
        leader_class: top ? top.class_name : null,
        leader_xp: top ? top.subject_xp : 0,
        leader_accuracy: top ? top.accuracy : 0,
        participant_count: rows.length,
      };
    });

    const overall = studentProfiles
      .map((s) => {
        const meta = studentMeta.get(s.id)!;
        const subMap = statsMap.get(s.id)!;
        let totalAns = 0;
        let totalCorrect = 0;
        let bestSubjectName = 'Chưa có';
        let bestSubjectXp = -1;

        db.subjects.forEach((sub) => {
          const st = subMap.get(sub.id)!;
          totalAns += st.answered;
          totalCorrect += st.correct;
          if (st.answered > 0 && st.xp > bestSubjectXp) {
            bestSubjectXp = st.xp;
            bestSubjectName = sub.name.replace(' 7', '');
          }
        });

        return {
          id: s.id,
          full_name: meta.full_name,
          class_name: meta.class_name,
          xp_points: meta.xp_points,
          level: meta.level,
          completed_sessions: meta.completed_sessions,
          answered_count: totalAns,
          accuracy: totalAns > 0 ? Math.round((totalCorrect / totalAns) * 100) : 0,
          top_subject_name: bestSubjectName,
        };
      })
      .filter((row) => row.answered_count > 0)
      .sort((a, b) => {
        if (b.xp_points !== a.xp_points) return b.xp_points - a.xp_points;
        if (b.accuracy !== a.accuracy) return b.accuracy - a.accuracy;
        return b.answered_count - a.answered_count;
      })
      .map((row, idx) => ({ rank: idx + 1, ...row }));

    const myOverall = overall.find((r) => r.id === currentUserId);
    const class_options = Array.from(
      new Set(studentProfiles.map((s) => studentMeta.get(s.id)!.class_name))
    ).sort();

    return {
      leaderboard: overall,
      subjects: db.subjects,
      subject_leaders,
      by_subject,
      class_options,
      current_user_status: {
        role: currentUserRole,
        has_any_practice: Boolean(myOverall),
        overall_rank: myOverall ? myOverall.rank : null,
        by_subject: currentUserBySubject,
      },
    } as T;
  }

  // ================== DASHBOARDS ==================
  if (method === 'GET' && pathname === '/api/dashboard/student') {
    requireLocalRole(auth, 'STUDENT', 'ADMIN');
    const userId = auth.sub;
    const student = db.profiles.find((p) => p.id === userId);
    const classIds = db.class_members
      .filter((cm) => cm.student_id === userId)
      .map((cm) => cm.class_id);

    const assignments = db.assignments
      .filter((a) => classIds.length === 0 || classIds.includes(a.class_id))
      .map((a) => {
        const cls = db.classes.find((c) => c.id === a.class_id);
        const sessions = db.game_sessions.filter(
          (gs) => gs.assignment_id === a.id && gs.student_id === userId
        );
        const bestScore =
          sessions.length > 0 ? Math.max(...sessions.map((s) => s.total_score)) : null;
        return {
          ...a,
          class_name: cls?.name || 'Lớp 7A1',
          question_count: a.question_ids.length,
          attempts_used: sessions.length,
          best_score: bestScore,
          completed: sessions.some((s) => s.completed),
        };
      });

    const recentSessions = db.game_sessions
      .filter((gs) => gs.student_id === userId)
      .sort((a, b) => b.created_at.localeCompare(a.created_at))
      .slice(0, 10)
      .map((gs) => {
        const asg = gs.assignment_id
          ? db.assignments.find((a) => a.id === gs.assignment_id)
          : undefined;
        const answers = db.game_answers.filter((ga) => ga.session_id === gs.id);
        return {
          ...gs,
          assignment_title: asg?.title || 'Luyện tập tự do',
          correct_count: answers.filter((a) => a.is_correct).length,
          total_answered: answers.length,
        };
      });

    const subjectStats = db.subjects.map((sub) => {
      const subTopicIds = db.topics.filter((t) => t.subject_id === sub.id).map((t) => t.id);
      const subLessonIds = db.lessons.filter((l) => subTopicIds.includes(l.topic_id)).map((l) => l.id);
      const subQuestionIds = db.questions
        .filter((q) => subLessonIds.includes(q.lesson_id))
        .map((q) => q.id);

      const userSessionIds = db.game_sessions
        .filter((gs) => gs.student_id === userId)
        .map((gs) => gs.id);
      const subAnswers = db.game_answers.filter(
        (ga) => userSessionIds.includes(ga.session_id) && subQuestionIds.includes(ga.question_id)
      );
      const correct = subAnswers.filter((a) => a.is_correct).length;
      const accuracy = subAnswers.length > 0 ? Math.round((correct / subAnswers.length) * 100) : 0;

      return {
        subject_id: sub.id,
        subject_name: sub.name,
        code: sub.code,
        color_code: sub.color_code,
        answered: subAnswers.length,
        accuracy,
      };
    });

    return {
      profile: student ? toPublicProfile(student) : null,
      assignments,
      recent_sessions: recentSessions,
      subject_stats: subjectStats,
    } as T;
  }

  if (method === 'GET' && pathname === '/api/dashboard/teacher') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const teacherId = auth.sub;
    const teacherClasses =
      auth.role === 'ADMIN'
        ? db.classes
        : db.classes.filter((c) => c.teacher_id === teacherId);

    const classesEnriched = teacherClasses.map((cls) => {
      const members = db.class_members.filter((cm) => cm.class_id === cls.id);
      const school = db.schools.find((s) => s.id === cls.school_id);
      return {
        ...cls,
        school_name: school?.name || 'Trường THCS',
        student_count: members.length,
      };
    });

    const classIds = teacherClasses.map((c) => c.id);
    const assignments = db.assignments
      .filter((a) => auth.role === 'ADMIN' || classIds.includes(a.class_id))
      .map((a) => {
        const cls = db.classes.find((c) => c.id === a.class_id);
        const submissions = db.game_sessions.filter(
          (gs) => gs.assignment_id === a.id && gs.completed
        );
        const avgScore =
          submissions.length > 0
            ? Math.round(submissions.reduce((sum, s) => sum + s.total_score, 0) / submissions.length)
            : 0;
        return {
          ...a,
          class_name: cls?.name || '',
          question_count: a.question_ids.length,
          submission_count: submissions.length,
          avg_score: avgScore,
        };
      });

    const studentIds = Array.from(
      new Set(
        db.class_members
          .filter((cm) => classIds.includes(cm.class_id))
          .map((cm) => cm.student_id)
      )
    );

    const studentProgress = studentIds
      .map((sid) => {
        const st = db.profiles.find((p) => p.id === sid);
        if (!st) return null;
        const sessions = db.game_sessions.filter((gs) => gs.student_id === sid && gs.completed);
        const avgScore =
          sessions.length > 0
            ? Math.round(sessions.reduce((acc, s) => acc + s.total_score, 0) / sessions.length)
            : 0;
        return {
          id: st.id,
          full_name: st.full_name,
          email: st.email,
          xp_points: st.xp_points,
          level: st.level,
          sessions_completed: sessions.length,
          avg_score: avgScore,
        };
      })
      .filter(Boolean);

    return {
      stats: {
        total_classes: teacherClasses.length,
        total_students: studentIds.length,
        total_questions: db.questions.length,
        total_assignments: assignments.length,
      },
      classes: classesEnriched,
      assignments,
      student_progress: studentProgress,
    } as T;
  }

  if (method === 'GET' && pathname === '/api/dashboard/parent') {
    requireLocalRole(auth, 'PARENT', 'ADMIN');
    const parentId = auth.sub;
    const links =
      auth.role === 'ADMIN'
        ? db.parent_student_links
        : db.parent_student_links.filter((l) => l.parent_id === parentId);

    const children = links
      .map((link) => {
        const student = db.profiles.find((p) => p.id === link.student_id);
        if (!student) return null;
        const membership = db.class_members.find((cm) => cm.student_id === student.id);
        const cls = membership ? db.classes.find((c) => c.id === membership.class_id) : undefined;
        const sessions = db.game_sessions
          .filter((gs) => gs.student_id === student.id)
          .sort((a, b) => b.created_at.localeCompare(a.created_at))
          .map((gs) => {
            const asg = gs.assignment_id
              ? db.assignments.find((a) => a.id === gs.assignment_id)
              : undefined;
            const answers = db.game_answers.filter((ga) => ga.session_id === gs.id);
            return {
              ...gs,
              assignment_title: asg?.title || 'Luyện tập tự do',
              correct_count: answers.filter((a) => a.is_correct).length,
              total_answered: answers.length,
            };
          });

        const pendingAssignments = db.assignments
          .filter((a) => !cls || a.class_id === cls.id)
          .filter(
            (a) =>
              !db.game_sessions.some(
                (gs) => gs.assignment_id === a.id && gs.student_id === student.id && gs.completed
              )
          )
          .map((a) => ({
            id: a.id,
            title: a.title,
            game_type: a.game_type,
            deadline: a.deadline,
          }));

        const totalTimeMinutes = Math.round(
          sessions.reduce((sum, s) => sum + s.time_spent_seconds, 0) / 60
        );
        const avgScore =
          sessions.length > 0
            ? Math.round(sessions.reduce((sum, s) => sum + s.total_score, 0) / sessions.length)
            : 0;

        return {
          relationship: link.relationship,
          profile: toPublicProfile(student),
          class_name: cls?.name || 'Lớp 7',
          total_sessions: sessions.length,
          total_time_minutes: totalTimeMinutes,
          avg_score: avgScore,
          recent_sessions: sessions.slice(0, 8),
          pending_assignments: pendingAssignments,
        };
      })
      .filter(Boolean);

    return { children } as T;
  }

  if (method === 'GET' && pathname === '/api/dashboard/admin') {
    requireLocalRole(auth, 'ADMIN');
    const roleCounts: Record<UserRole, number> = {
      STUDENT: 0,
      TEACHER: 0,
      PARENT: 0,
      ADMIN: 0,
    };
    db.profiles.forEach((p) => {
      roleCounts[p.role] = (roleCounts[p.role] || 0) + 1;
    });

    return {
      stats: {
        total_users: db.profiles.length,
        role_counts: roleCounts,
        total_schools: db.schools.length,
        total_classes: db.classes.length,
        total_questions: db.questions.length,
        total_assignments: db.assignments.length,
        total_sessions: db.game_sessions.length,
      },
      schools: db.schools,
      classes: db.classes.map((c) => ({
        ...c,
        school_name: db.schools.find((s) => s.id === c.school_id)?.name || '',
        teacher_name: db.profiles.find((p) => p.id === c.teacher_id)?.full_name || '',
        student_count: db.class_members.filter((cm) => cm.class_id === c.id).length,
      })),
      users: db.profiles.map(toPublicProfile),
      parent_links: db.parent_student_links.map((l) => ({
        ...l,
        parent_name: db.profiles.find((p) => p.id === l.parent_id)?.full_name || '',
        student_name: db.profiles.find((p) => p.id === l.student_id)?.full_name || '',
      })),
    } as T;
  }

  // ================== QUESTIONS CRUD ==================
  if (method === 'GET' && pathname === '/api/questions') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const subjectId = query.get('subject_id') || '';
    const type = query.get('type') || '';
    const difficulty = query.get('difficulty') || '';
    const search = (query.get('search') || '').toLowerCase().trim();

    let hydrated = db.questions
      .map((q) => hydrateQuestionForTeacher(db, q.id))
      .filter((q): q is NonNullable<typeof q> => q !== null);

    if (subjectId && subjectId !== 'ALL') hydrated = hydrated.filter((q) => q.subject_id === subjectId);
    if (type && type !== 'ALL') hydrated = hydrated.filter((q) => q.type === type);
    if (difficulty && difficulty !== 'ALL') hydrated = hydrated.filter((q) => q.difficulty === difficulty);
    if (search) {
      hydrated = hydrated.filter(
        (q) =>
          q.content.toLowerCase().includes(search) ||
          (q.lesson_title || '').toLowerCase().includes(search) ||
          (q.subject_name || '').toLowerCase().includes(search)
      );
    }
    return { questions: hydrated } as T;
  }

  if (method === 'POST' && pathname === '/api/questions') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const { lesson_id, type, difficulty, content, explanation, options } = body;
    if (!lesson_id || !content || !explanation || !Array.isArray(options) || options.length === 0) {
      throw new LocalApiHttpError('Thiếu nội dung câu hỏi, giải thích hoặc phương án trả lời.', 400);
    }
    const qId = makeId('q');
    db.questions.unshift({
      id: qId,
      lesson_id: String(lesson_id),
      created_by: auth.sub,
      type: (type || 'SINGLE_CHOICE') as QuestionType,
      difficulty: (difficulty || 'MEDIUM') as DifficultyLevel,
      content: String(content).trim(),
      media_url: null,
      media_type: 'NONE',
      explanation: String(explanation).trim(),
      created_at: new Date().toISOString(),
    });
    (options as Array<{ option_key?: string; content?: string; is_correct?: boolean }>).forEach(
      (opt, idx) => {
        db.question_options.push({
          id: `${qId}-opt-${idx + 1}`,
          question_id: qId,
          option_key: String(opt.option_key || ['A', 'B', 'C', 'D'][idx] || `O${idx + 1}`),
          content: String(opt.content || '').trim(),
          is_correct: Boolean(opt.is_correct),
        });
      }
    );
    saveLocalDb();
    return { question: hydrateQuestionForTeacher(db, qId) } as T;
  }

  if (method === 'POST' && pathname === '/api/questions/import') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const items = Array.isArray(body.questions) ? body.questions : [];
    if (items.length === 0) {
      throw new LocalApiHttpError('Danh sách câu hỏi nhập vào đang trống.', 400);
    }
    const defaultLessonId = db.lessons[0]?.id || 'les-math-1';
    let importedCount = 0;

    items.forEach(
      (item: {
        lesson_id?: string;
        type?: QuestionType;
        difficulty?: DifficultyLevel;
        content?: string;
        explanation?: string;
        options?: Array<{ option_key: string; content: string; is_correct: boolean }>;
      }) => {
        if (!item.content || !Array.isArray(item.options) || item.options.length === 0) return;
        const qId = makeId('q-imp');
        db.questions.unshift({
          id: qId,
          lesson_id: item.lesson_id || defaultLessonId,
          created_by: auth.sub,
          type: item.type || 'SINGLE_CHOICE',
          difficulty: item.difficulty || 'MEDIUM',
          content: String(item.content).trim(),
          media_url: null,
          media_type: 'NONE',
          explanation: String(item.explanation || 'Đáp án chuẩn theo chương trình GDPT 2018 lớp 7.').trim(),
          created_at: new Date().toISOString(),
        });
        item.options.forEach((opt, idx) => {
          db.question_options.push({
            id: `${qId}-opt-${idx + 1}`,
            question_id: qId,
            option_key: String(opt.option_key || ['A', 'B', 'C', 'D'][idx] || `O${idx + 1}`),
            content: String(opt.content || '').trim(),
            is_correct: Boolean(opt.is_correct),
          });
        });
        importedCount += 1;
      }
    );
    saveLocalDb();
    return { imported: importedCount } as T;
  }

  const questionIdMatch = pathname.match(/^\/api\/questions\/([^/]+)$/);
  if (questionIdMatch && method === 'PUT') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const qId = decodeURIComponent(questionIdMatch[1]);
    const existing = db.questions.find((q) => q.id === qId);
    if (!existing) throw new LocalApiHttpError('Không tìm thấy câu hỏi.', 404);
    const { lesson_id, type, difficulty, content, explanation, options } = body;
    if (lesson_id) existing.lesson_id = String(lesson_id);
    if (type) existing.type = type as QuestionType;
    if (difficulty) existing.difficulty = difficulty as DifficultyLevel;
    if (typeof content === 'string' && content.trim()) existing.content = content.trim();
    if (typeof explanation === 'string' && explanation.trim()) existing.explanation = explanation.trim();
    if (Array.isArray(options) && options.length > 0) {
      db.question_options = db.question_options.filter((o) => o.question_id !== existing.id);
      (options as Array<{ option_key?: string; content?: string; is_correct?: boolean }>).forEach(
        (opt, idx) => {
          db.question_options.push({
            id: `${existing.id}-opt-${idx + 1}`,
            question_id: existing.id,
            option_key: String(opt.option_key || ['A', 'B', 'C', 'D'][idx] || `O${idx + 1}`),
            content: String(opt.content || '').trim(),
            is_correct: Boolean(opt.is_correct),
          });
        }
      );
    }
    saveLocalDb();
    return { question: hydrateQuestionForTeacher(db, existing.id) } as T;
  }

  if (questionIdMatch && method === 'DELETE') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const qId = decodeURIComponent(questionIdMatch[1]);
    const idx = db.questions.findIndex((q) => q.id === qId);
    if (idx === -1) throw new LocalApiHttpError('Không tìm thấy câu hỏi cần xóa.', 404);
    const [removed] = db.questions.splice(idx, 1);
    db.question_options = db.question_options.filter((o) => o.question_id !== removed.id);
    db.assignments.forEach((a) => {
      a.question_ids = a.question_ids.filter((id) => id !== removed.id);
    });
    saveLocalDb();
    return { deleted: true, id: removed.id } as T;
  }

  // ================== ASSIGNMENTS ==================
  if (method === 'GET' && pathname === '/api/assignments') {
    let list = db.assignments;
    if (auth.role === 'STUDENT') {
      const classIds = db.class_members
        .filter((cm) => cm.student_id === auth.sub)
        .map((cm) => cm.class_id);
      list = list.filter((a) => classIds.length === 0 || classIds.includes(a.class_id));
    }
    const enriched = list.map((a) => {
      const cls = db.classes.find((c) => c.id === a.class_id);
      const teacher = db.profiles.find((p) => p.id === a.teacher_id);
      const userSessions = db.game_sessions.filter(
        (gs) => gs.assignment_id === a.id && gs.student_id === auth.sub
      );
      return {
        ...a,
        class_name: cls?.name || 'Lớp 7A1',
        teacher_name: teacher?.full_name || 'Giáo viên',
        question_count: a.question_ids.length,
        attempts_used: userSessions.length,
        best_score:
          userSessions.length > 0 ? Math.max(...userSessions.map((s) => s.total_score)) : null,
        completed: userSessions.some((s) => s.completed),
      };
    });
    return { assignments: enriched } as T;
  }

  if (method === 'POST' && pathname === '/api/assignments') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const { class_id, title, game_type, deadline, max_attempts, question_ids } = body;
    if (!class_id || !title || !game_type || !deadline) {
      throw new LocalApiHttpError('Vui lòng điền đầy đủ thông tin bài tập.', 400);
    }
    const selectedIds: string[] =
      Array.isArray(question_ids) && question_ids.length > 0
        ? question_ids.map(String)
        : selectQuestionsForGame(db, game_type as GameType);

    const newAsg = {
      id: makeId('asg'),
      class_id: String(class_id),
      teacher_id: auth.sub,
      title: String(title).trim(),
      game_type: game_type as GameType,
      deadline: new Date(String(deadline)).toISOString(),
      max_attempts: Math.max(1, Number(max_attempts) || 3),
      created_at: new Date().toISOString(),
      question_ids: selectedIds,
    };
    db.assignments.unshift(newAsg);
    saveLocalDb();
    return { assignment: newAsg } as T;
  }

  const assignmentIdMatch = pathname.match(/^\/api\/assignments\/([^/]+)$/);
  if (assignmentIdMatch && method === 'DELETE') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    const asgId = decodeURIComponent(assignmentIdMatch[1]);
    const idx = db.assignments.findIndex((a) => a.id === asgId);
    if (idx === -1) throw new LocalApiHttpError('Không tìm thấy bài tập.', 404);
    db.assignments.splice(idx, 1);
    saveLocalDb();
    return { deleted: true } as T;
  }

  // ================== GAME SESSIONS ==================
  if (method === 'POST' && pathname === '/api/game-sessions/start') {
    const assignmentId = body.assignment_id ? String(body.assignment_id) : null;
    const subjectId = body.subject_id ? String(body.subject_id) : undefined;
    const rawDifficulty = body.difficulty ? String(body.difficulty).toUpperCase() : 'ALL';
    const validDifficulties: Array<DifficultyLevel | 'ALL'> = [
      'ALL',
      'EASY',
      'MEDIUM',
      'HARD',
      'GENIUS',
    ];
    const difficulty: DifficultyLevel | 'ALL' = validDifficulties.includes(
      rawDifficulty as DifficultyLevel | 'ALL'
    )
      ? (rawDifficulty as DifficultyLevel | 'ALL')
      : 'ALL';
    let gameType = (body.game_type || 'ARENA') as GameType;
    let questionIds: string[] = [];
    let assignmentTitle: string | null = null;

    if (assignmentId) {
      const assignment = db.assignments.find((a) => a.id === assignmentId);
      if (!assignment) throw new LocalApiHttpError('Không tìm thấy bài tập được giao.', 404);
      const attempts = db.game_sessions.filter(
        (gs) => gs.assignment_id === assignment.id && gs.student_id === auth.sub && gs.completed
      ).length;
      if (auth.role === 'STUDENT' && attempts >= assignment.max_attempts) {
        throw new LocalApiHttpError(
          `Bạn đã dùng hết ${assignment.max_attempts} lượt làm bài tập này.`,
          400
        );
      }
      gameType = assignment.game_type;
      questionIds = assignment.question_ids;
      assignmentTitle = assignment.title;
    } else {
      questionIds = selectQuestionsForGame(db, gameType, subjectId, difficulty);
    }

    const studentQuestions: StudentQuestion[] = questionIds
      .map((qid) => toStudentQuestionView(db, qid))
      .filter((q): q is StudentQuestion => q !== null);

    if (studentQuestions.length === 0) {
      throw new LocalApiHttpError('Chưa có câu hỏi phù hợp cho trò chơi này.', 400);
    }

    const session = {
      id: makeId('sess'),
      assignment_id: assignmentId,
      student_id: auth.sub,
      game_type: gameType,
      total_score: 0,
      time_spent_seconds: 0,
      completed: false,
      created_at: new Date().toISOString(),
    };
    db.game_sessions.unshift(session);
    saveLocalDb();

    return {
      session: { ...session, assignment_title: assignmentTitle },
      questions: studentQuestions,
    } as T;
  }

  const submitAnswerMatch = pathname.match(/^\/api\/game-sessions\/([^/]+)\/submit-answer$/);
  if (submitAnswerMatch && method === 'POST') {
    const sessId = decodeURIComponent(submitAnswerMatch[1]);
    const session = db.game_sessions.find((s) => s.id === sessId);
    if (!session) throw new LocalApiHttpError('Không tìm thấy phiên trò chơi.', 404);
    if (session.student_id !== auth.sub) {
      throw new LocalApiHttpError('Phiên trò chơi không thuộc tài khoản của bạn.', 403);
    }
    if (session.completed) throw new LocalApiHttpError('Phiên trò chơi đã kết thúc.', 400);

    const questionId = String(body.question_id || '');
    const question = db.questions.find((q) => q.id === questionId);
    if (!question) throw new LocalApiHttpError('Câu hỏi không tồn tại.', 404);

    const alreadySubmitted = db.game_answers.some(
      (ga) => ga.session_id === session.id && ga.question_id === questionId
    );
    if (alreadySubmitted) {
      throw new LocalApiHttpError('Câu hỏi này đã được chấm điểm trong phiên hiện tại.', 409);
    }

    const options = db.question_options.filter((o) => o.question_id === question.id);
    let isCorrect = false;
    let correctKeys: string[] = [];
    const submittedPayload: Record<string, unknown> = {};

    if (question.type === 'FILL_BLANK') {
      const textAnswer = String(body.text_answer || '');
      submittedPayload.text_answer = textAnswer;
      const expected = options[0]?.content || '';
      isCorrect =
        normalizeVietnameseAnswer(textAnswer).length > 0 &&
        normalizeVietnameseAnswer(textAnswer) === normalizeVietnameseAnswer(expected);
      correctKeys = [expected];
    } else if (question.type === 'MATCHING') {
      const pairs = Array.isArray(body.pairs) ? body.pairs : [];
      submittedPayload.pairs = pairs;
      const expectedIds = new Set(options.map((o) => o.id));
      let matchedCorrectly = 0;
      pairs.forEach((p: { left_id?: string; right_id?: string }) => {
        const lBase = String(p.left_id || '').replace(/::L$/, '');
        const rBase = String(p.right_id || '').replace(/::R$/, '');
        if (lBase && lBase === rBase && expectedIds.has(lBase)) {
          matchedCorrectly += 1;
        }
      });
      isCorrect = matchedCorrectly === options.length && options.length > 0;
      correctKeys = options.map((o) => o.content.replace('::', ' → '));
    } else if (question.type === 'ORDERING') {
      const orderedIds: string[] = Array.isArray(body.ordered_option_ids)
        ? body.ordered_option_ids.map(String)
        : [];
      submittedPayload.ordered_option_ids = orderedIds;
      const expectedOrder = [...options]
        .sort((a, b) => Number(a.option_key) - Number(b.option_key))
        .map((o) => o.id);
      isCorrect =
        orderedIds.length === expectedOrder.length &&
        orderedIds.every((id, idx) => id === expectedOrder[idx]);
      correctKeys = expectedOrder.map((id, idx) => {
        const found = options.find((o) => o.id === id);
        return `Bước ${idx + 1}: ${found?.content || ''}`;
      });
    } else if (question.type === 'DRAG_DROP' || question.type === 'MULTI_CHOICE') {
      const selectedIds: string[] = Array.isArray(body.selected_option_ids)
        ? body.selected_option_ids.map(String)
        : [];
      submittedPayload.selected_option_ids = selectedIds;
      const expectedCorrectIds = options.filter((o) => o.is_correct).map((o) => o.id).sort();
      const sortedSelected = [...new Set(selectedIds)].sort();
      isCorrect =
        sortedSelected.length === expectedCorrectIds.length &&
        sortedSelected.every((id, idx) => id === expectedCorrectIds[idx]);
      correctKeys = options.filter((o) => o.is_correct).map((o) => o.content);
    } else {
      const selectedOptionId = String(body.selected_option_id || '');
      submittedPayload.selected_option_id = selectedOptionId;
      const chosen = options.find((o) => o.id === selectedOptionId);
      isCorrect = Boolean(chosen?.is_correct);
      correctKeys = options
        .filter((o) => o.is_correct)
        .map((o) => `${o.option_key}. ${o.content}`);
    }

    const basePoints: Record<DifficultyLevel, number> = {
      EASY: 10,
      MEDIUM: 15,
      HARD: 20,
      GENIUS: 25,
    };
    const earnedPoints = isCorrect ? basePoints[question.difficulty] || 10 : 0;

    db.game_answers.push({
      id: makeId('ga'),
      session_id: session.id,
      question_id: question.id,
      submitted_answer: submittedPayload,
      is_correct: isCorrect,
      earned_points: earnedPoints,
      created_at: new Date().toISOString(),
    });

    session.total_score += earnedPoints;
    const student = db.profiles.find((p) => p.id === session.student_id);
    if (student && earnedPoints > 0) {
      student.xp_points += earnedPoints;
      student.level = computeLevelFromXp(student.xp_points);
      student.updated_at = new Date().toISOString();
    }
    saveLocalDb();

    return {
      is_correct: isCorrect,
      earned_points: earnedPoints,
      explanation: question.explanation,
      correct_keys: correctKeys,
      total_score: session.total_score,
      new_xp: student?.xp_points ?? 0,
      new_level: student?.level ?? 1,
    } as T;
  }

  const completeMatch = pathname.match(/^\/api\/game-sessions\/([^/]+)\/complete$/);
  if (completeMatch && method === 'POST') {
    const sessId = decodeURIComponent(completeMatch[1]);
    const session = db.game_sessions.find((s) => s.id === sessId);
    if (!session) throw new LocalApiHttpError('Không tìm thấy phiên trò chơi.', 404);
    if (session.student_id !== auth.sub) {
      throw new LocalApiHttpError('Không có quyền cập nhật phiên này.', 403);
    }
    session.completed = true;
    session.time_spent_seconds = Math.max(1, Math.round(Number(body.time_spent_seconds) || 1));
    saveLocalDb();

    const answers = db.game_answers.filter((ga) => ga.session_id === session.id);
    return {
      session: {
        ...session,
        correct_count: answers.filter((a) => a.is_correct).length,
        total_answered: answers.length,
      },
    } as T;
  }

  // ================== AI QUIZ GENERATOR (STATIC MODE) ==================
  if (method === 'POST' && pathname === '/api/ai/generate-quiz') {
    requireLocalRole(auth, 'TEACHER', 'ADMIN');
    throw new LocalApiHttpError(
      'Tính năng AI tạo câu hỏi bằng Gemini cần kết nối máy chủ backend Node.js (server.ts) có cấu hình GEMINI_API_KEY.',
      503
    );
  }

  // ================== ADMIN MANAGEMENT ==================
  const rolePatchMatch = pathname.match(/^\/api\/admin\/users\/([^/]+)\/role$/);
  if (rolePatchMatch && method === 'PATCH') {
    requireLocalRole(auth, 'ADMIN');
    const targetId = decodeURIComponent(rolePatchMatch[1]);
    const target = db.profiles.find((p) => p.id === targetId);
    if (!target) throw new LocalApiHttpError('Không tìm thấy tài khoản.', 404);
    const nextRole = String(body.role || '').toUpperCase() as UserRole;
    if (!['STUDENT', 'TEACHER', 'PARENT', 'ADMIN'].includes(nextRole)) {
      throw new LocalApiHttpError('Vai trò không hợp lệ.', 400);
    }
    target.role = nextRole;
    target.updated_at = new Date().toISOString();
    saveLocalDb();
    return { profile: toPublicProfile(target) } as T;
  }

  if (method === 'POST' && pathname === '/api/admin/classes') {
    requireLocalRole(auth, 'ADMIN');
    const name = String(body.name || '').trim();
    const schoolId = String(body.school_id || db.schools[0]?.id || 'sch-1');
    const teacherId = String(
      body.teacher_id || db.profiles.find((p) => p.role === 'TEACHER')?.id || ''
    );
    const academicYear = String(body.academic_year || '2026-2027').trim();
    if (!name) throw new LocalApiHttpError('Vui lòng nhập tên lớp học.', 400);

    const newClass = {
      id: makeId('cls'),
      school_id: schoolId,
      teacher_id: teacherId,
      name,
      grade: 7,
      academic_year: academicYear,
      created_at: new Date().toISOString(),
    };
    db.classes.push(newClass);
    saveLocalDb();
    return { classroom: newClass } as T;
  }

  const classDelMatch = pathname.match(/^\/api\/admin\/classes\/([^/]+)$/);
  if (classDelMatch && method === 'DELETE') {
    requireLocalRole(auth, 'ADMIN');
    const clsId = decodeURIComponent(classDelMatch[1]);
    const idx = db.classes.findIndex((c) => c.id === clsId);
    if (idx === -1) throw new LocalApiHttpError('Không tìm thấy lớp học.', 404);
    db.classes.splice(idx, 1);
    db.class_members = db.class_members.filter((cm) => cm.class_id !== clsId);
    saveLocalDb();
    return { deleted: true } as T;
  }

  if (method === 'POST' && pathname === '/api/admin/parent-links') {
    requireLocalRole(auth, 'ADMIN');
    const parentId = String(body.parent_id || '');
    const studentId = String(body.student_id || '');
    const relationship = String(body.relationship || 'Phụ huynh').trim();
    if (!parentId || !studentId) {
      throw new LocalApiHttpError('Vui lòng chọn phụ huynh và học sinh.', 400);
    }
    if (
      db.parent_student_links.some((l) => l.parent_id === parentId && l.student_id === studentId)
    ) {
      throw new LocalApiHttpError('Liên kết phụ huynh - học sinh này đã tồn tại.', 409);
    }
    const link = {
      id: makeId('psl'),
      parent_id: parentId,
      student_id: studentId,
      relationship,
    };
    db.parent_student_links.push(link);
    saveLocalDb();
    return { link } as T;
  }

  throw new LocalApiHttpError(`Không tìm thấy endpoint (${pathname})`, 404);
}
