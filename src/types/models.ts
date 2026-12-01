export type UserRole = 'STUDENT' | 'TEACHER' | 'PARENT' | 'ADMIN';

export type QuestionType =
  | 'SINGLE_CHOICE'
  | 'MULTI_CHOICE'
  | 'TRUE_FALSE'
  | 'FILL_BLANK'
  | 'MATCHING'
  | 'ORDERING'
  | 'DRAG_DROP'
  | 'READING'
  | 'SITUATION';

export type DifficultyLevel = 'EASY' | 'MEDIUM' | 'HARD' | 'GENIUS';

export type GameType =
  | 'ARENA'
  | 'RACE'
  | 'DECODE'
  | 'MATCH'
  | 'CHALLENGE_60S'
  | 'CROSSWORD'
  | 'MAP_EXP'
  | 'LAB';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  avatar_url?: string | null;
  phone?: string | null;
  xp_points: number;
  level: number;
  created_at: string;
  updated_at: string;
}

export interface School {
  id: string;
  name: string;
  code: string;
  address?: string | null;
  created_at: string;
}

export interface Classroom {
  id: string;
  school_id: string;
  teacher_id: string;
  name: string;
  grade: number;
  academic_year: string;
  created_at: string;
  school_name?: string;
  teacher_name?: string;
  student_count?: number;
}

export interface ClassMember {
  id: string;
  class_id: string;
  student_id: string;
}

export interface ParentStudentLink {
  id: string;
  parent_id: string;
  student_id: string;
  relationship: string;
}

export interface TextbookSeries {
  id: string;
  name: string;
  code: string;
}

export interface Subject {
  id: string;
  code: string;
  name: string;
  icon: string;
  color_code: string;
}

export interface Topic {
  id: string;
  subject_id: string;
  textbook_id: string;
  semester: 1 | 2;
  title: string;
  order_index: number;
}

export interface Lesson {
  id: string;
  topic_id: string;
  title: string;
  order_index: number;
}

export interface QuestionOption {
  id: string;
  question_id: string;
  option_key: string;
  content: string;
  is_correct: boolean;
}

export interface StudentQuestionOption {
  option_id: string;
  option_key: string;
  option_content: string;
}

export interface Question {
  id: string;
  lesson_id: string;
  created_by: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  content: string;
  media_url?: string | null;
  media_type?: 'IMAGE' | 'AUDIO' | 'NONE' | null;
  explanation: string;
  created_at: string;
  options: QuestionOption[];
  subject_id?: string;
  subject_name?: string;
  subject_code?: string;
  topic_title?: string;
  lesson_title?: string;
}

/**
 * Student-safe question view: strictly omits `is_correct` and `explanation`
 * prior to server-side answer submission.
 */
export interface StudentQuestion {
  question_id: string;
  lesson_id: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  content: string;
  media_url?: string | null;
  media_type?: 'IMAGE' | 'AUDIO' | 'NONE' | null;
  subject_name?: string;
  subject_code?: string;
  lesson_title?: string;
  options: StudentQuestionOption[];
}

export interface Assignment {
  id: string;
  class_id: string;
  teacher_id: string;
  title: string;
  game_type: GameType;
  deadline: string;
  max_attempts: number;
  created_at: string;
  class_name?: string;
  teacher_name?: string;
  question_ids: string[];
  question_count?: number;
  subject_name?: string;
  attempts_used?: number;
  best_score?: number | null;
  completed?: boolean;
}

export interface GameSession {
  id: string;
  assignment_id?: string | null;
  student_id: string;
  game_type: GameType;
  total_score: number;
  time_spent_seconds: number;
  completed: boolean;
  created_at: string;
  assignment_title?: string | null;
  student_name?: string;
  correct_count?: number;
  total_answered?: number;
}

export interface GameAnswer {
  id: string;
  session_id: string;
  question_id: string;
  submitted_answer: Record<string, unknown>;
  is_correct: boolean;
  earned_points: number;
  created_at: string;
}

export interface SubmitAnswerResponse {
  is_correct: boolean;
  earned_points: number;
  explanation: string;
  correct_keys: string[];
  total_score: number;
  new_xp: number;
  new_level: number;
}

export interface GameMeta {
  type: GameType;
  title: string;
  subtitle: string;
  mechanism: string;
  compatibleTypes: string;
  accentHex: string;
}

export const GAME_CATALOG: GameMeta[] = [
  {
    type: 'ARENA',
    title: 'Đấu trường tri thức',
    subtitle: 'Trắc nghiệm đếm ngược 20 giây mỗi câu',
    mechanism: 'Áp lực thời gian, chuỗi combo điểm thưởng và thăng hạng XP.',
    compatibleTypes: 'Trắc nghiệm 1 đáp án · Đúng/Sai',
    accentHex: '#0284C7',
  },
  {
    type: 'RACE',
    title: 'Đường đua kiến thức',
    subtitle: 'Tăng tốc xe đua vượt chướng ngại vật',
    mechanism: 'Mỗi đáp án đúng tăng tốc độ trên đường đua đến đích.',
    compatibleTypes: 'Trắc nghiệm · Điền từ nhanh',
    accentHex: '#059669',
  },
  {
    type: 'DECODE',
    title: 'Giải mã bí mật',
    subtitle: 'Mở từng mảnh ghép bức tranh di sản',
    mechanism: 'Đọc hiểu và phân tích tình huống để lật mở bức tranh ẩn.',
    compatibleTypes: 'Đọc hiểu · Tình huống thực tế',
    accentHex: '#D97706',
  },
  {
    type: 'MATCH',
    title: 'Ghép đôi thông minh',
    subtitle: 'Nối thuật ngữ, công thức và mốc lịch sử',
    mechanism: 'Kết nối chính xác các cặp kiến thức khoa học và xã hội.',
    compatibleTypes: 'Nối cặp (Matching)',
    accentHex: '#4F46E5',
  },
  {
    type: 'CHALLENGE_60S',
    title: 'Thử thách 60 giây',
    subtitle: 'Phản xạ tốc độ trả lời tối đa trong 1 phút',
    mechanism: 'Trả lời liên hoàn các câu hỏi ngắn trong 60 giây đồng hồ.',
    compatibleTypes: 'Đúng/Sai · Trắc nghiệm cơ bản',
    accentHex: '#DC2626',
  },
  {
    type: 'CROSSWORD',
    title: 'Ô chữ kiến thức',
    subtitle: 'Giải từ khóa hàng ngang mở từ khóa hàng dọc',
    mechanism: 'Điền khái niệm chuẩn lớp 7 để khám phá từ khóa chủ đề.',
    compatibleTypes: 'Điền từ · Khái niệm môn học',
    accentHex: '#0D9488',
  },
  {
    type: 'MAP_EXP',
    title: 'Bản đồ khám phá',
    subtitle: 'Chinh phục 5 trạm đảo tri thức liên môn',
    mechanism: 'Vượt qua lần lượt các trạm học tập trên bản đồ chương trình.',
    compatibleTypes: 'Tổng hợp đa dạng câu hỏi',
    accentHex: '#2563EB',
  },
  {
    type: 'LAB',
    title: 'Phòng thí nghiệm tri thức',
    subtitle: 'Thực hành KHTN 7 & sắp xếp quy trình ảo',
    mechanism: 'Sắp xếp thứ tự thí nghiệm và chọn đúng dụng cụ, hóa chất.',
    compatibleTypes: 'Sắp xếp thứ tự · Kéo thả KHTN 7',
    accentHex: '#7C3AED',
  },
];

export const ROLE_LABELS: Record<UserRole, string> = {
  STUDENT: 'Học sinh',
  TEACHER: 'Giáo viên',
  PARENT: 'Phụ huynh',
  ADMIN: 'Quản trị viên',
};

export const DIFFICULTY_LABELS: Record<DifficultyLevel, string> = {
  EASY: 'Nhận biết',
  MEDIUM: 'Thông hiểu',
  HARD: 'Vận dụng',
  GENIUS: 'Nâng cao',
};

export const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  SINGLE_CHOICE: 'Trắc nghiệm 1 đáp án',
  MULTI_CHOICE: 'Trắc nghiệm nhiều đáp án',
  TRUE_FALSE: 'Đúng / Sai',
  FILL_BLANK: 'Điền khuyết',
  MATCHING: 'Nối cặp',
  ORDERING: 'Sắp xếp thứ tự',
  DRAG_DROP: 'Kéo thả / Chọn vật liệu',
  READING: 'Đọc hiểu',
  SITUATION: 'Tình huống',
};
