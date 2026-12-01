-- KÍCH HOẠT EXTENSIONS
create extension if not exists "uuid-ossp";
create extension if not exists "pgcrypto";

-- ENUM LOẠI TÀI KHOẢN VÀ DẠNG CÂU HỎI
create type user_role as enum ('STUDENT', 'TEACHER', 'PARENT', 'ADMIN');
create type question_type as enum (
  'SINGLE_CHOICE', 'MULTI_CHOICE', 'TRUE_FALSE', 
  'FILL_BLANK', 'MATCHING', 'ORDERING', 'DRAG_DROP', 'READING', 'SITUATION'
);
create type difficulty_level as enum ('EASY', 'MEDIUM', 'HARD', 'GENIUS');

-- 1. BẢNG PROFILES (Mở rộng từ auth.users)
create table public.profiles (
  id uuid references auth.users(id) on delete cascade primary key,
  full_name text not null,
  role user_role not null default 'STUDENT',
  avatar_url text,
  phone text,
  xp_points integer not null default 0,
  level integer not null default 1,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- 2. TRƯỜNG HỌC, LỚP VÀ THÀNH VIÊN
create table public.schools (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  code text unique not null,
  address text,
  created_at timestamptz default now()
);

create table public.classes (
  id uuid default uuid_generate_v4() primary key,
  school_id uuid references public.schools(id) on delete cascade,
  teacher_id uuid references public.profiles(id),
  name text not null,
  grade integer not null default 7,
  academic_year text not null default '2026-2027',
  created_at timestamptz default now()
);

create table public.class_members (
  id uuid default uuid_generate_v4() primary key,
  class_id uuid references public.classes(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  unique(class_id, student_id)
);

create table public.parent_student_links (
  id uuid default uuid_generate_v4() primary key,
  parent_id uuid references public.profiles(id) on delete cascade,
  student_id uuid references public.profiles(id) on delete cascade,
  relationship text default 'Phụ huynh',
  unique(parent_id, student_id)
);

-- 3. MÔN HỌC, BỘ SÁCH, CHỦ ĐỀ, BÀI HỌC
create table public.textbook_series (
  id uuid default uuid_generate_v4() primary key,
  name text not null,
  code text unique not null
);

create table public.subjects (
  id uuid default uuid_generate_v4() primary key,
  code text unique not null,
  name text not null,
  icon text,
  color_code text
);

create table public.topics (
  id uuid default uuid_generate_v4() primary key,
  subject_id uuid references public.subjects(id) on delete cascade,
  textbook_id uuid references public.textbook_series(id),
  semester integer check (semester in (1, 2)),
  title text not null,
  order_index integer not null default 1
);

create table public.lessons (
  id uuid default uuid_generate_v4() primary key,
  topic_id uuid references public.topics(id) on delete cascade,
  title text not null,
  order_index integer not null default 1
);

-- 4. NGÂN HÀNG CÂU HỎI VÀ ĐÁP ÁN BẢO MẬT
create table public.questions (
  id uuid default uuid_generate_v4() primary key,
  lesson_id uuid references public.lessons(id) on delete cascade,
  created_by uuid references public.profiles(id),
  type question_type not null default 'SINGLE_CHOICE',
  difficulty difficulty_level not null default 'MEDIUM',
  content text not null,
  media_url text,
  media_type text,
  explanation text not null,
  created_at timestamptz default now()
);

create table public.question_options (
  id uuid default uuid_generate_v4() primary key,
  question_id uuid references public.questions(id) on delete cascade,
  option_key text not null,
  content text not null,
  is_correct boolean not null default false
);

-- 5. BÀI TẬP VÀ PHIÊN TRÒ CHƠI
create table public.assignments (
  id uuid default uuid_generate_v4() primary key,
  class_id uuid references public.classes(id) on delete cascade,
  teacher_id uuid references public.profiles(id),
  title text not null,
  game_type text not null,
  deadline timestamptz not null,
  max_attempts integer not null default 1,
  created_at timestamptz default now()
);

create table public.assignment_questions (
  assignment_id uuid references public.assignments(id) on delete cascade,
  question_id uuid references public.questions(id) on delete cascade,
  primary key (assignment_id, question_id)
);

create table public.game_sessions (
  id uuid default uuid_generate_v4() primary key,
  assignment_id uuid references public.assignments(id) on delete set null,
  student_id uuid references public.profiles(id) on delete cascade,
  game_type text not null,
  total_score integer not null default 0,
  time_spent_seconds integer not null default 0,
  completed boolean not null default false,
  created_at timestamptz default now()
);

create table public.game_answers (
  id uuid default uuid_generate_v4() primary key,
  session_id uuid references public.game_sessions(id) on delete cascade,
  question_id uuid references public.questions(id),
  submitted_answer jsonb not null,
  is_correct boolean not null,
  earned_points integer not null default 0,
  created_at timestamptz default now()
);

-- 6. ROW LEVEL SECURITY (RLS) POLICIES
alter table public.profiles enable row level security;
alter table public.questions enable row level security;
alter table public.question_options enable row level security;
alter table public.game_sessions enable row level security;
alter table public.game_answers enable row level security;

create policy "Allow read profile" on public.profiles 
  for select using (auth.uid() = id or exists(select 1 from public.profiles where id = auth.uid() and role = 'ADMIN'));

create policy "Allow profile update self" on public.profiles 
  for update using (auth.uid() = id) 
  with check (auth.uid() = id and role = (select role from public.profiles where id = auth.uid()));

-- Question Options: Học sinh KHÔNG THỂ SELECT trường is_correct khi đang làm bài
create view public.student_question_view as
  select q.id as question_id, q.content, q.type, q.media_url, q.media_type,
         o.id as option_id, o.option_key, o.content as option_content
  from public.questions q
  join public.question_options o on q.id = o.question_id;

-- 7. BACKEND FUNCTION CHẤM ĐIỂM CHỐNG HACK
create or replace function public.submit_single_answer(
  p_session_id uuid,
  p_question_id uuid,
  p_selected_option_id uuid
)
returns jsonb
language plpgsql
security definer
as $$
declare
  v_is_correct boolean;
  v_score integer := 0;
  v_student_id uuid;
begin
  select student_id into v_student_id from public.game_sessions where id = p_session_id;
  if v_student_id <> auth.uid() then
    raise exception 'Unauthorized game session';
  end if;

  select is_correct into v_is_correct
  from public.question_options
  where id = p_selected_option_id and question_id = p_question_id;

  if v_is_correct is true then
    v_score := 10;
  end if;

  insert into public.game_answers(session_id, question_id, submitted_answer, is_correct, earned_points)
  values (p_session_id, p_question_id, json_build_object('selected_option_id', p_selected_option_id)::jsonb, v_is_correct, v_score);

  update public.game_sessions
  set total_score = total_score + v_score
  where id = p_session_id;

  return jsonb_build_object(
    'is_correct', v_is_correct,
    'earned_points', v_score
  );
end;
$$;
