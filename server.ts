import 'dotenv/config';
import crypto from 'node:crypto';
import path from 'node:path';
import express from 'express';
import { createServer as createViteServer } from 'vite';
import {
  hashPassword,
  requireAuth,
  requireRole,
  signAuthToken,
  verifyPassword,
  type AuthenticatedRequest,
} from './server/auth.ts';
import {
  computeLevelFromXp,
  getDb,
  hydrateQuestionForTeacher,
  saveDb,
  toPublicProfile,
  toStudentQuestionView,
} from './server/db.ts';
import { generateGrade7QuizWithGemini } from './server/ai.ts';
import type {
  DifficultyLevel,
  GameType,
  QuestionType,
  StudentQuestion,
  UserRole,
} from './src/types/models.ts';

const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';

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

function selectQuestionsForGame(
  gameType: GameType,
  subjectId?: string,
  difficulty?: DifficultyLevel | 'ALL'
): string[] {
  const db = getDb();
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

  // 1. Exact match: compatible game type + subject + difficulty
  let pool = db.questions.filter(
    (q) =>
      preferred.includes(q.type) &&
      matchesSubject(q.lesson_id) &&
      matchesDifficulty(q.difficulty)
  );

  // 2. Fallback: compatible game type + difficulty across all subjects
  if (pool.length === 0 && difficulty && difficulty !== 'ALL') {
    pool = db.questions.filter(
      (q) => preferred.includes(q.type) && matchesDifficulty(q.difficulty)
    );
  }

  // 3. Fallback: compatible game type + subject across all difficulties
  if (pool.length === 0) {
    pool = db.questions.filter(
      (q) => preferred.includes(q.type) && matchesSubject(q.lesson_id)
    );
  }

  // 4. Final fallback: compatible game type across all subjects & difficulties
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

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '2mb' }));

  // ================== AUTH ROUTES ==================
  app.post('/api/auth/login', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');

    if (!email || !password) {
      res.status(400).json({ error: 'Vui lòng nhập đầy đủ email và mật khẩu.' });
      return;
    }

    const db = getDb();
    const user = db.profiles.find((p) => p.email.toLowerCase() === email);
    if (!user || !verifyPassword(password, user.password_hash)) {
      res.status(401).json({ error: 'Email hoặc mật khẩu không chính xác.' });
      return;
    }

    const token = signAuthToken({ id: user.id, email: user.email, role: user.role });
    res.json({ token, profile: toPublicProfile(user) });
  });

  app.post('/api/auth/register', (req, res) => {
    const email = String(req.body?.email || '').trim().toLowerCase();
    const password = String(req.body?.password || '');
    const fullName = String(req.body?.full_name || '').trim();
    const requestedRole = String(req.body?.role || 'STUDENT').toUpperCase();

    if (!email || !email.includes('@') || password.length < 6 || fullName.length < 2) {
      res.status(400).json({
        error: 'Vui lòng nhập họ tên, email hợp lệ và mật khẩu tối thiểu 6 ký tự.',
      });
      return;
    }

    // Security policy: prevent self-escalation to ADMIN or TEACHER during public registration
    const safeRole: UserRole = requestedRole === 'PARENT' ? 'PARENT' : 'STUDENT';

    const db = getDb();
    if (db.profiles.some((p) => p.email.toLowerCase() === email)) {
      res.status(409).json({ error: 'Email này đã được đăng ký trong hệ thống.' });
      return;
    }

    const now = new Date().toISOString();
    const newId = `usr-${crypto.randomUUID().slice(0, 8)}`;
    const newUser = {
      id: newId,
      email,
      full_name: fullName,
      role: safeRole,
      phone: req.body?.phone ? String(req.body.phone).trim() : null,
      xp_points: 0,
      level: 1,
      created_at: now,
      updated_at: now,
      password_hash: hashPassword(password),
    };

    db.profiles.push(newUser);
    if (safeRole === 'STUDENT' && db.classes[0]) {
      db.class_members.push({
        id: `cm-${crypto.randomUUID().slice(0, 8)}`,
        class_id: db.classes[0].id,
        student_id: newId,
      });
    }
    saveDb();

    const token = signAuthToken({ id: newUser.id, email: newUser.email, role: newUser.role });
    res.status(201).json({ token, profile: toPublicProfile(newUser) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.profiles.find((p) => p.id === req.authUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'Không tìm thấy hồ sơ người dùng.' });
      return;
    }
    res.json({ profile: toPublicProfile(user) });
  });

  app.patch('/api/auth/profile', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const user = db.profiles.find((p) => p.id === req.authUser?.sub);
    if (!user) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }
    // Enforce RLS rule: users can update their own full_name / phone, NEVER their role or xp_points
    if (typeof req.body?.full_name === 'string' && req.body.full_name.trim().length >= 2) {
      user.full_name = req.body.full_name.trim();
    }
    if (typeof req.body?.phone === 'string') {
      user.phone = req.body.phone.trim();
    }
    user.updated_at = new Date().toISOString();
    saveDb();
    res.json({ profile: toPublicProfile(user) });
  });

  // ================== CURRICULUM & LEADERBOARD ==================
  app.get('/api/curriculum', requireAuth, (_req, res) => {
    const db = getDb();
    res.json({
      textbook_series: db.textbook_series,
      subjects: db.subjects,
      topics: db.topics,
      lessons: db.lessons,
    });
  });

  app.get('/api/leaderboard', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const currentUserId = req.authUser!.sub;
    const currentUserRole = req.authUser!.role;

    // Map question_id -> subject_id for fast aggregation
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

    // Aggregate per-student, per-subject stats from game_answers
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

    // Build per-subject leaderboards (ONLY include students who have practiced that subject)
    const by_subject: Record<
      string,
      Array<{
        rank: number;
        id: string;
        full_name: string;
        class_name: string;
        level: number;
        subject_xp: number;
        answered_count: number;
        correct_count: number;
        accuracy: number;
        sessions_count: number;
      }>
    > = {};

    const currentUserBySubject: Record<
      string,
      {
        has_practiced: boolean;
        rank: number | null;
        subject_xp: number;
        answered_count: number;
        correct_count: number;
        accuracy: number;
      }
    > = {};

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
        // Only students who have completed at least 1 exercise in this subject qualify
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

    // Build overall leaderboard (ONLY include students who have completed at least 1 exercise)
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

    res.json({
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
    });
  });

  // ================== ROLE DASHBOARDS ==================
  app.get('/api/dashboard/student', requireAuth, requireRole('STUDENT', 'ADMIN'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.sub;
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

    // Subject accuracy breakdown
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

    res.json({
      profile: student ? toPublicProfile(student) : null,
      assignments,
      recent_sessions: recentSessions,
      subject_stats: subjectStats,
    });
  });

  app.get('/api/dashboard/teacher', requireAuth, requireRole('TEACHER', 'ADMIN'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const teacherId = req.authUser!.sub;
    const teacherClasses =
      req.authUser!.role === 'ADMIN'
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
      .filter((a) => req.authUser!.role === 'ADMIN' || classIds.includes(a.class_id))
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

    res.json({
      stats: {
        total_classes: teacherClasses.length,
        total_students: studentIds.length,
        total_questions: db.questions.length,
        total_assignments: assignments.length,
      },
      classes: classesEnriched,
      assignments,
      student_progress: studentProgress,
    });
  });

  app.get('/api/dashboard/parent', requireAuth, requireRole('PARENT', 'ADMIN'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const parentId = req.authUser!.sub;
    const links =
      req.authUser!.role === 'ADMIN'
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

    res.json({ children });
  });

  app.get('/api/dashboard/admin', requireAuth, requireRole('ADMIN'), (_req, res) => {
    const db = getDb();
    const roleCounts: Record<UserRole, number> = {
      STUDENT: 0,
      TEACHER: 0,
      PARENT: 0,
      ADMIN: 0,
    };
    db.profiles.forEach((p) => {
      roleCounts[p.role] = (roleCounts[p.role] || 0) + 1;
    });

    res.json({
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
    });
  });

  // ================== QUESTION BANK CRUD (TEACHER & ADMIN ONLY) ==================
  app.get('/api/questions', requireAuth, requireRole('TEACHER', 'ADMIN'), (req, res) => {
    const db = getDb();
    const subjectId = typeof req.query.subject_id === 'string' ? req.query.subject_id : '';
    const type = typeof req.query.type === 'string' ? req.query.type : '';
    const difficulty = typeof req.query.difficulty === 'string' ? req.query.difficulty : '';
    const search = typeof req.query.search === 'string' ? req.query.search.toLowerCase().trim() : '';

    let hydrated = db.questions
      .map((q) => hydrateQuestionForTeacher(db, q.id))
      .filter((q): q is NonNullable<typeof q> => q !== null);

    if (subjectId && subjectId !== 'ALL') {
      hydrated = hydrated.filter((q) => q.subject_id === subjectId);
    }
    if (type && type !== 'ALL') {
      hydrated = hydrated.filter((q) => q.type === type);
    }
    if (difficulty && difficulty !== 'ALL') {
      hydrated = hydrated.filter((q) => q.difficulty === difficulty);
    }
    if (search) {
      hydrated = hydrated.filter(
        (q) =>
          q.content.toLowerCase().includes(search) ||
          (q.lesson_title || '').toLowerCase().includes(search) ||
          (q.subject_name || '').toLowerCase().includes(search)
      );
    }

    res.json({ questions: hydrated });
  });

  app.post('/api/questions', requireAuth, requireRole('TEACHER', 'ADMIN'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const { lesson_id, type, difficulty, content, explanation, options } = req.body || {};

    if (!lesson_id || !content || !explanation || !Array.isArray(options) || options.length === 0) {
      res.status(400).json({ error: 'Thiếu nội dung câu hỏi, giải thích hoặc phương án trả lời.' });
      return;
    }

    const qId = `q-${crypto.randomUUID().slice(0, 8)}`;
    db.questions.unshift({
      id: qId,
      lesson_id: String(lesson_id),
      created_by: req.authUser!.sub,
      type: (type || 'SINGLE_CHOICE') as QuestionType,
      difficulty: (difficulty || 'MEDIUM') as DifficultyLevel,
      content: String(content).trim(),
      media_url: null,
      media_type: 'NONE',
      explanation: String(explanation).trim(),
      created_at: new Date().toISOString(),
    });

    options.forEach(
      (opt: { option_key?: string; content?: string; is_correct?: boolean }, idx: number) => {
        db.question_options.push({
          id: `${qId}-opt-${idx + 1}`,
          question_id: qId,
          option_key: String(opt.option_key || ['A', 'B', 'C', 'D'][idx] || `O${idx + 1}`),
          content: String(opt.content || '').trim(),
          is_correct: Boolean(opt.is_correct),
        });
      }
    );

    saveDb();
    res.status(201).json({ question: hydrateQuestionForTeacher(db, qId) });
  });

  app.put('/api/questions/:id', requireAuth, requireRole('TEACHER', 'ADMIN'), (req, res) => {
    const db = getDb();
    const existing = db.questions.find((q) => q.id === req.params.id);
    if (!existing) {
      res.status(404).json({ error: 'Không tìm thấy câu hỏi.' });
      return;
    }

    const { lesson_id, type, difficulty, content, explanation, options } = req.body || {};
    if (lesson_id) existing.lesson_id = String(lesson_id);
    if (type) existing.type = type as QuestionType;
    if (difficulty) existing.difficulty = difficulty as DifficultyLevel;
    if (typeof content === 'string' && content.trim()) existing.content = content.trim();
    if (typeof explanation === 'string' && explanation.trim()) existing.explanation = explanation.trim();

    if (Array.isArray(options) && options.length > 0) {
      db.question_options = db.question_options.filter((o) => o.question_id !== existing.id);
      options.forEach(
        (opt: { option_key?: string; content?: string; is_correct?: boolean }, idx: number) => {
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

    saveDb();
    res.json({ question: hydrateQuestionForTeacher(db, existing.id) });
  });

  app.delete('/api/questions/:id', requireAuth, requireRole('TEACHER', 'ADMIN'), (req, res) => {
    const db = getDb();
    const idx = db.questions.findIndex((q) => q.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy câu hỏi cần xóa.' });
      return;
    }
    const [removed] = db.questions.splice(idx, 1);
    db.question_options = db.question_options.filter((o) => o.question_id !== removed.id);
    db.assignments.forEach((a) => {
      a.question_ids = a.question_ids.filter((qid) => qid !== removed.id);
    });
    saveDb();
    res.json({ deleted: true, id: removed.id });
  });

  app.post('/api/questions/import', requireAuth, requireRole('TEACHER', 'ADMIN'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const items = Array.isArray(req.body?.questions) ? req.body.questions : [];
    if (items.length === 0) {
      res.status(400).json({ error: 'Danh sách câu hỏi nhập vào đang trống.' });
      return;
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
        const qId = `q-imp-${crypto.randomUUID().slice(0, 8)}`;
        db.questions.unshift({
          id: qId,
          lesson_id: item.lesson_id || defaultLessonId,
          created_by: req.authUser!.sub,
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

    saveDb();
    res.status(201).json({ imported: importedCount });
  });

  // ================== ASSIGNMENTS CRUD ==================
  app.get('/api/assignments', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.sub;
    const role = req.authUser!.role;

    let list = db.assignments;
    if (role === 'STUDENT') {
      const classIds = db.class_members
        .filter((cm) => cm.student_id === userId)
        .map((cm) => cm.class_id);
      list = list.filter((a) => classIds.length === 0 || classIds.includes(a.class_id));
    }

    const enriched = list.map((a) => {
      const cls = db.classes.find((c) => c.id === a.class_id);
      const teacher = db.profiles.find((p) => p.id === a.teacher_id);
      const userSessions = db.game_sessions.filter(
        (gs) => gs.assignment_id === a.id && gs.student_id === userId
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

    res.json({ assignments: enriched });
  });

  app.post('/api/assignments', requireAuth, requireRole('TEACHER', 'ADMIN'), (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const { class_id, title, game_type, deadline, max_attempts, question_ids } = req.body || {};

    if (!class_id || !title || !game_type || !deadline) {
      res.status(400).json({ error: 'Vui lòng điền đầy đủ thông tin bài tập.' });
      return;
    }

    const selectedIds: string[] =
      Array.isArray(question_ids) && question_ids.length > 0
        ? question_ids.map(String)
        : selectQuestionsForGame(game_type as GameType);

    const newAsg = {
      id: `asg-${crypto.randomUUID().slice(0, 8)}`,
      class_id: String(class_id),
      teacher_id: req.authUser!.sub,
      title: String(title).trim(),
      game_type: game_type as GameType,
      deadline: new Date(deadline).toISOString(),
      max_attempts: Math.max(1, Number(max_attempts) || 3),
      created_at: new Date().toISOString(),
      question_ids: selectedIds,
    };

    db.assignments.unshift(newAsg);
    saveDb();
    res.status(201).json({ assignment: newAsg });
  });

  app.delete('/api/assignments/:id', requireAuth, requireRole('TEACHER', 'ADMIN'), (req, res) => {
    const db = getDb();
    const idx = db.assignments.findIndex((a) => a.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy bài tập.' });
      return;
    }
    db.assignments.splice(idx, 1);
    saveDb();
    res.json({ deleted: true });
  });

  // ================== GAME SESSIONS & ANTI-CHEAT GRADING RPC ==================
  app.post('/api/game-sessions/start', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const userId = req.authUser!.sub;
    const assignmentId = req.body?.assignment_id ? String(req.body.assignment_id) : null;
    const subjectId = req.body?.subject_id ? String(req.body.subject_id) : undefined;
    const rawDifficulty = req.body?.difficulty ? String(req.body.difficulty).toUpperCase() : 'ALL';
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
    let gameType = (req.body?.game_type || 'ARENA') as GameType;
    let questionIds: string[] = [];
    let assignmentTitle: string | null = null;

    if (assignmentId) {
      const assignment = db.assignments.find((a) => a.id === assignmentId);
      if (!assignment) {
        res.status(404).json({ error: 'Không tìm thấy bài tập được giao.' });
        return;
      }
      const attempts = db.game_sessions.filter(
        (gs) => gs.assignment_id === assignment.id && gs.student_id === userId && gs.completed
      ).length;
      if (req.authUser!.role === 'STUDENT' && attempts >= assignment.max_attempts) {
        res.status(400).json({
          error: `Bạn đã dùng hết ${assignment.max_attempts} lượt làm bài tập này.`,
        });
        return;
      }
      gameType = assignment.game_type;
      questionIds = assignment.question_ids;
      assignmentTitle = assignment.title;
    } else {
      questionIds = selectQuestionsForGame(gameType, subjectId, difficulty);
    }

    const studentQuestions: StudentQuestion[] = questionIds
      .map((qid) => toStudentQuestionView(db, qid))
      .filter((q): q is StudentQuestion => q !== null);

    if (studentQuestions.length === 0) {
      res.status(400).json({ error: 'Chưa có câu hỏi phù hợp cho trò chơi này.' });
      return;
    }

    const sessionId = `sess-${crypto.randomUUID().slice(0, 10)}`;
    const session = {
      id: sessionId,
      assignment_id: assignmentId,
      student_id: userId,
      game_type: gameType,
      total_score: 0,
      time_spent_seconds: 0,
      completed: false,
      created_at: new Date().toISOString(),
    };
    db.game_sessions.unshift(session);
    saveDb();

    res.status(201).json({
      session: {
        ...session,
        assignment_title: assignmentTitle,
      },
      questions: studentQuestions,
    });
  });

  /**
   * Anti-Cheat Server-Side Grading Endpoint (mirrors `public.submit_single_answer` RPC)
   */
  app.post('/api/game-sessions/:id/submit-answer', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const session = db.game_sessions.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Không tìm thấy phiên trò chơi.' });
      return;
    }
    // Strict ownership verification
    if (session.student_id !== req.authUser!.sub) {
      res.status(403).json({ error: 'Phiên trò chơi không thuộc tài khoản của bạn.' });
      return;
    }
    if (session.completed) {
      res.status(400).json({ error: 'Phiên trò chơi đã kết thúc.' });
      return;
    }

    const questionId = String(req.body?.question_id || '');
    const question = db.questions.find((q) => q.id === questionId);
    if (!question) {
      res.status(404).json({ error: 'Câu hỏi không tồn tại.' });
      return;
    }

    // Prevent double-submission cheating on the same question in one session
    const alreadySubmitted = db.game_answers.some(
      (ga) => ga.session_id === session.id && ga.question_id === questionId
    );
    if (alreadySubmitted) {
      res.status(409).json({ error: 'Câu hỏi này đã được chấm điểm trong phiên hiện tại.' });
      return;
    }

    const options = db.question_options.filter((o) => o.question_id === question.id);
    let isCorrect = false;
    let correctKeys: string[] = [];
    const submittedPayload: Record<string, unknown> = {};

    if (question.type === 'FILL_BLANK') {
      const textAnswer = String(req.body?.text_answer || '');
      submittedPayload.text_answer = textAnswer;
      const expected = options[0]?.content || '';
      isCorrect =
        normalizeVietnameseAnswer(textAnswer).length > 0 &&
        normalizeVietnameseAnswer(textAnswer) === normalizeVietnameseAnswer(expected);
      correctKeys = [expected];
    } else if (question.type === 'MATCHING') {
      // submitted_pairs: Array<{ left_id: string; right_id: string }>
      // Each left_id is `${opt.id}::L` and right_id is `${opt.id}::R`
      const pairs = Array.isArray(req.body?.pairs) ? req.body.pairs : [];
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
      // ordered_option_ids: string[]
      const orderedIds: string[] = Array.isArray(req.body?.ordered_option_ids)
        ? req.body.ordered_option_ids.map(String)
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
      const selectedIds: string[] = Array.isArray(req.body?.selected_option_ids)
        ? req.body.selected_option_ids.map(String)
        : [];
      submittedPayload.selected_option_ids = selectedIds;
      const expectedCorrectIds = options.filter((o) => o.is_correct).map((o) => o.id).sort();
      const sortedSelected = [...new Set(selectedIds)].sort();
      isCorrect =
        sortedSelected.length === expectedCorrectIds.length &&
        sortedSelected.every((id, idx) => id === expectedCorrectIds[idx]);
      correctKeys = options.filter((o) => o.is_correct).map((o) => o.content);
    } else {
      // SINGLE_CHOICE, TRUE_FALSE, READING, SITUATION
      const selectedOptionId = String(req.body?.selected_option_id || '');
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
      id: `ga-${crypto.randomUUID().slice(0, 10)}`,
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

    saveDb();

    res.json({
      is_correct: isCorrect,
      earned_points: earnedPoints,
      explanation: question.explanation,
      correct_keys: correctKeys,
      total_score: session.total_score,
      new_xp: student?.xp_points ?? 0,
      new_level: student?.level ?? 1,
    });
  });

  app.post('/api/game-sessions/:id/complete', requireAuth, (req: AuthenticatedRequest, res) => {
    const db = getDb();
    const session = db.game_sessions.find((s) => s.id === req.params.id);
    if (!session) {
      res.status(404).json({ error: 'Không tìm thấy phiên trò chơi.' });
      return;
    }
    if (session.student_id !== req.authUser!.sub) {
      res.status(403).json({ error: 'Không có quyền cập nhật phiên này.' });
      return;
    }
    session.completed = true;
    session.time_spent_seconds = Math.max(1, Math.round(Number(req.body?.time_spent_seconds) || 1));
    saveDb();

    const answers = db.game_answers.filter((ga) => ga.session_id === session.id);
    res.json({
      session: {
        ...session,
        correct_count: answers.filter((a) => a.is_correct).length,
        total_answered: answers.length,
      },
    });
  });

  // ================== AI QUIZ GENERATOR (TEACHER & ADMIN) ==================
  app.post('/api/ai/generate-quiz', requireAuth, requireRole('TEACHER', 'ADMIN'), async (req, res) => {
    try {
      const { documentText, subjectName, topicTitle, questionCount } = req.body || {};
      if (!documentText || String(documentText).trim().length < 20) {
        res.status(400).json({
          error: 'Vui lòng nhập nội dung bài giảng hoặc đoạn tài liệu ít nhất 20 ký tự.',
        });
        return;
      }

      const generated = await generateGrade7QuizWithGemini({
        documentText: String(documentText),
        subjectName: String(subjectName || 'Khoa học tự nhiên 7'),
        topicTitle: String(topicTitle || 'Chủ đề lớp 7 GDPT 2018'),
        questionCount: Number(questionCount) || 5,
      });

      res.json({ questions: generated });
    } catch (err) {
      console.error('AI quiz generation error:', err);
      const message = err instanceof Error ? err.message : 'Lỗi kết nối dịch vụ AI sinh câu hỏi.';
      res.status(500).json({ error: message });
    }
  });

  // ================== ADMIN MANAGEMENT ROUTES ==================
  app.patch('/api/admin/users/:id/role', requireAuth, requireRole('ADMIN'), (req, res) => {
    const db = getDb();
    const target = db.profiles.find((p) => p.id === req.params.id);
    if (!target) {
      res.status(404).json({ error: 'Không tìm thấy tài khoản.' });
      return;
    }
    const nextRole = String(req.body?.role || '').toUpperCase() as UserRole;
    if (!['STUDENT', 'TEACHER', 'PARENT', 'ADMIN'].includes(nextRole)) {
      res.status(400).json({ error: 'Vai trò không hợp lệ.' });
      return;
    }
    target.role = nextRole;
    target.updated_at = new Date().toISOString();
    saveDb();
    res.json({ profile: toPublicProfile(target) });
  });

  app.post('/api/admin/classes', requireAuth, requireRole('ADMIN'), (req, res) => {
    const db = getDb();
    const name = String(req.body?.name || '').trim();
    const schoolId = String(req.body?.school_id || db.schools[0]?.id || 'sch-1');
    const teacherId = String(req.body?.teacher_id || db.profiles.find((p) => p.role === 'TEACHER')?.id || '');
    const academicYear = String(req.body?.academic_year || '2026-2027').trim();

    if (!name) {
      res.status(400).json({ error: 'Vui lòng nhập tên lớp học.' });
      return;
    }

    const newClass = {
      id: `cls-${crypto.randomUUID().slice(0, 6)}`,
      school_id: schoolId,
      teacher_id: teacherId,
      name,
      grade: 7,
      academic_year: academicYear,
      created_at: new Date().toISOString(),
    };
    db.classes.push(newClass);
    saveDb();
    res.status(201).json({ classroom: newClass });
  });

  app.delete('/api/admin/classes/:id', requireAuth, requireRole('ADMIN'), (req, res) => {
    const db = getDb();
    const idx = db.classes.findIndex((c) => c.id === req.params.id);
    if (idx === -1) {
      res.status(404).json({ error: 'Không tìm thấy lớp học.' });
      return;
    }
    db.classes.splice(idx, 1);
    db.class_members = db.class_members.filter((cm) => cm.class_id !== req.params.id);
    saveDb();
    res.json({ deleted: true });
  });

  app.post('/api/admin/parent-links', requireAuth, requireRole('ADMIN'), (req, res) => {
    const db = getDb();
    const parentId = String(req.body?.parent_id || '');
    const studentId = String(req.body?.student_id || '');
    const relationship = String(req.body?.relationship || 'Phụ huynh').trim();

    if (!parentId || !studentId) {
      res.status(400).json({ error: 'Vui lòng chọn phụ huynh và học sinh.' });
      return;
    }
    if (db.parent_student_links.some((l) => l.parent_id === parentId && l.student_id === studentId)) {
      res.status(409).json({ error: 'Liên kết phụ huynh - học sinh này đã tồn tại.' });
      return;
    }
    const link = {
      id: `psl-${crypto.randomUUID().slice(0, 6)}`,
      parent_id: parentId,
      student_id: studentId,
      relationship,
    };
    db.parent_student_links.push(link);
    saveDb();
    res.status(201).json({ link });
  });

  // ================== FRONTEND SERVING ==================
  if (!isProduction) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('/{*splat}', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Học Vui Mỗi Ngày - Lớp 7 server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
