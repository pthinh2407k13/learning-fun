import type {
  Assignment,
  ClassMember,
  Classroom,
  GameAnswer,
  GameSession,
  Lesson,
  ParentStudentLink,
  Profile,
  Question,
  QuestionOption,
  School,
  Subject,
  TextbookSeries,
  Topic,
} from '../types/models';

export interface StoredUser extends Profile {
  password_hash: string;
}

export interface StoredQuestion extends Omit<Question, 'options'> {}

export interface DatabaseSchema {
  profiles: StoredUser[];
  schools: School[];
  classes: Classroom[];
  class_members: ClassMember[];
  parent_student_links: ParentStudentLink[];
  textbook_series: TextbookSeries[];
  subjects: Subject[];
  topics: Topic[];
  lessons: Lesson[];
  questions: StoredQuestion[];
  question_options: QuestionOption[];
  assignments: Assignment[];
  game_sessions: GameSession[];
  game_answers: GameAnswer[];
}

export function createSeedDatabase(
  hashPasswordFn: (plain: string) => string
): DatabaseSchema {
  const now = new Date().toISOString();
  const daysFromNow = (days: number) =>
    new Date(Date.now() + days * 24 * 60 * 60 * 1000).toISOString();
  const daysAgo = (days: number) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();

  const profiles: StoredUser[] = [
    {
      id: 'usr-student-1',
      email: 'minhanh@hocvui.edu.vn',
      full_name: 'Nguyễn Minh Anh',
      role: 'STUDENT',
      phone: '0912345601',
      xp_points: 680,
      level: 4,
      created_at: daysAgo(45),
      updated_at: now,
      password_hash: hashPasswordFn('Hocvui@7A1'),
    },
    {
      id: 'usr-student-2',
      email: 'giabao@hocvui.edu.vn',
      full_name: 'Trần Gia Bảo',
      role: 'STUDENT',
      phone: '0912345602',
      xp_points: 540,
      level: 3,
      created_at: daysAgo(44),
      updated_at: now,
      password_hash: hashPasswordFn('Hocvui@7A1'),
    },
    {
      id: 'usr-student-3',
      email: 'khanhlinh@hocvui.edu.vn',
      full_name: 'Lê Khánh Linh',
      role: 'STUDENT',
      phone: '0912345603',
      xp_points: 790,
      level: 4,
      created_at: daysAgo(43),
      updated_at: now,
      password_hash: hashPasswordFn('Hocvui@7A1'),
    },
    {
      id: 'usr-student-4',
      email: 'ducmanh@hocvui.edu.vn',
      full_name: 'Phạm Đức Mạnh',
      role: 'STUDENT',
      phone: '0912345604',
      xp_points: 410,
      level: 3,
      created_at: daysAgo(40),
      updated_at: now,
      password_hash: hashPasswordFn('Hocvui@7A1'),
    },
    {
      id: 'usr-teacher-1',
      email: 'cohuong@hocvui.edu.vn',
      full_name: 'Cô Phạm Thu Hương',
      role: 'TEACHER',
      phone: '0988112233',
      xp_points: 0,
      level: 1,
      created_at: daysAgo(60),
      updated_at: now,
      password_hash: hashPasswordFn('Giaovien@2026'),
    },
    {
      id: 'usr-parent-1',
      email: 'phuhuynh@hocvui.edu.vn',
      full_name: 'Ông Nguyễn Văn Hùng',
      role: 'PARENT',
      phone: '0909445566',
      xp_points: 0,
      level: 1,
      created_at: daysAgo(45),
      updated_at: now,
      password_hash: hashPasswordFn('Phuhuynh@2026'),
    },
    {
      id: 'usr-admin-1',
      email: 'admin@hocvui.edu.vn',
      full_name: 'Quản trị Hệ thống',
      role: 'ADMIN',
      phone: '0901000999',
      xp_points: 0,
      level: 1,
      created_at: daysAgo(90),
      updated_at: now,
      password_hash: hashPasswordFn('Quantri@2026'),
    },
  ];

  const schools: School[] = [
    {
      id: 'sch-1',
      name: 'Trường THCS Nguyễn Du',
      code: 'THCS-ND-HN',
      address: 'Quận Hoàn Kiếm, Hà Nội',
      created_at: daysAgo(120),
    },
  ];

  const classes: Classroom[] = [
    {
      id: 'cls-7a1',
      school_id: 'sch-1',
      teacher_id: 'usr-teacher-1',
      name: 'Lớp 7A1',
      grade: 7,
      academic_year: '2026-2027',
      created_at: daysAgo(60),
    },
    {
      id: 'cls-7a2',
      school_id: 'sch-1',
      teacher_id: 'usr-teacher-1',
      name: 'Lớp 7A2',
      grade: 7,
      academic_year: '2026-2027',
      created_at: daysAgo(60),
    },
  ];

  const class_members: ClassMember[] = [
    { id: 'cm-1', class_id: 'cls-7a1', student_id: 'usr-student-1' },
    { id: 'cm-2', class_id: 'cls-7a1', student_id: 'usr-student-2' },
    { id: 'cm-3', class_id: 'cls-7a1', student_id: 'usr-student-3' },
    { id: 'cm-4', class_id: 'cls-7a2', student_id: 'usr-student-4' },
  ];

  const parent_student_links: ParentStudentLink[] = [
    {
      id: 'psl-1',
      parent_id: 'usr-parent-1',
      student_id: 'usr-student-1',
      relationship: 'Bố',
    },
  ];

  const textbook_series: TextbookSeries[] = [
    { id: 'tb-kntt', name: 'Kết nối tri thức với cuộc sống', code: 'KNTT' },
    { id: 'tb-ctst', name: 'Chân trời sáng tạo', code: 'CTST' },
    { id: 'tb-cd', name: 'Cánh Diều', code: 'CD' },
  ];

  const subjects: Subject[] = [
    { id: 'sub-math', code: 'MATH', name: 'Toán học 7', icon: 'Calculator', color_code: '#0284C7' },
    { id: 'sub-sci', code: 'NATURAL_SCI', name: 'Khoa học tự nhiên 7', icon: 'FlaskConical', color_code: '#059669' },
    { id: 'sub-lit', code: 'LIT', name: 'Ngữ văn 7', icon: 'BookOpen', color_code: '#D97706' },
    { id: 'sub-eng', code: 'ENG', name: 'Tiếng Anh 7', icon: 'Languages', color_code: '#4F46E5' },
    { id: 'sub-hist', code: 'HIST_GEO', name: 'Lịch sử & Địa lí 7', icon: 'Globe2', color_code: '#0D9488' },
    { id: 'sub-it', code: 'IT', name: 'Tin học 7', icon: 'Cpu', color_code: '#7C3AED' },
  ];

  const topics: Topic[] = [
    { id: 'top-math-1', subject_id: 'sub-math', textbook_id: 'tb-kntt', semester: 1, title: 'Số hữu tỉ & Số thực', order_index: 1 },
    { id: 'top-math-2', subject_id: 'sub-math', textbook_id: 'tb-kntt', semester: 1, title: 'Góc và đường thẳng song song', order_index: 2 },
    { id: 'top-sci-1', subject_id: 'sub-sci', textbook_id: 'tb-kntt', semester: 1, title: 'Nguyên tử, Nguyên tố & Phân tử', order_index: 1 },
    { id: 'top-sci-2', subject_id: 'sub-sci', textbook_id: 'tb-kntt', semester: 2, title: 'Trao đổi chất và Chuyển hóa năng lượng', order_index: 2 },
    { id: 'top-lit-1', subject_id: 'sub-lit', textbook_id: 'tb-kntt', semester: 1, title: 'Bầu trời tuổi thơ & Khúc nhạc tâm hồn', order_index: 1 },
    { id: 'top-eng-1', subject_id: 'sub-eng', textbook_id: 'tb-kntt', semester: 1, title: 'Hobbies & Healthy Living', order_index: 1 },
    { id: 'top-hist-1', subject_id: 'sub-hist', textbook_id: 'tb-kntt', semester: 1, title: 'Tây Âu trung đại & Đại Việt thời Lý - Trần', order_index: 1 },
    { id: 'top-it-1', subject_id: 'sub-it', textbook_id: 'tb-kntt', semester: 1, title: 'Máy tính, Hệ điều hành & Bảng tính', order_index: 1 },
  ];

  const lessons: Lesson[] = [
    { id: 'les-math-1', topic_id: 'top-math-1', title: 'Tập hợp các số hữu tỉ và lũy thừa', order_index: 1 },
    { id: 'les-math-2', topic_id: 'top-math-2', title: 'Hai đường thẳng song song và tổng ba góc tam giác', order_index: 2 },
    { id: 'les-sci-1', topic_id: 'top-sci-1', title: 'Cấu tạo nguyên tử và bảng tuần hoàn', order_index: 1 },
    { id: 'les-sci-2', topic_id: 'top-sci-2', title: 'Quang hợp ở thực vật và thí nghiệm tinh bột', order_index: 2 },
    { id: 'les-lit-1', topic_id: 'top-lit-1', title: 'Đọc hiểu văn bản truyện và biện pháp tu từ', order_index: 1 },
    { id: 'les-eng-1', topic_id: 'top-eng-1', title: 'Present Simple, Past Simple & Vocabulary', order_index: 1 },
    { id: 'les-hist-1', topic_id: 'top-hist-1', title: 'Nhà Lý xây dựng quốc gia Đại Việt & Di sản thiên nhiên', order_index: 1 },
    { id: 'les-it-1', topic_id: 'top-it-1', title: 'Thiết bị vào - ra và hàm cơ bản trong bảng tính', order_index: 1 },
  ];

  const questions: StoredQuestion[] = [];
  const question_options: QuestionOption[] = [];

  const addQuestion = (
    q: Omit<StoredQuestion, 'created_at' | 'created_by'>,
    opts: Array<{ key: string; content: string; is_correct: boolean }>
  ) => {
    questions.push({
      ...q,
      created_by: 'usr-teacher-1',
      created_at: daysAgo(20),
    });
    opts.forEach((opt, idx) => {
      question_options.push({
        id: `${q.id}-opt-${idx + 1}`,
        question_id: q.id,
        option_key: opt.key,
        content: opt.content,
        is_correct: opt.is_correct,
      });
    });
  };

  // --- 1. SINGLE_CHOICE & TRUE_FALSE (Arena, Race, Challenge 60s, Map) ---
  addQuestion(
    {
      id: 'q-math-1',
      lesson_id: 'les-math-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'EASY',
      content: 'Kết quả của phép tính (-3/4) + (5/4) bằng bao nhiêu?',
      explanation: 'Hai phân số cùng mẫu số 4 nên cộng tử số: (-3 + 5)/4 = 2/4 = 1/2.',
    },
    [
      { key: 'A', content: '1/2', is_correct: true },
      { key: 'B', content: '-1/2', is_correct: false },
      { key: 'C', content: '2', is_correct: false },
      { key: 'D', content: '8/4', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-math-2',
      lesson_id: 'les-math-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'MEDIUM',
      content: 'Giá trị của biểu thức lũy thừa (2³ · 2⁴) : 2⁵ là:',
      explanation: 'Áp dụng quy tắc nhân chia lũy thừa cùng cơ số: 2^(3+4-5) = 2² = 4.',
    },
    [
      { key: 'A', content: '2', is_correct: false },
      { key: 'B', content: '4', is_correct: true },
      { key: 'C', content: '8', is_correct: false },
      { key: 'D', content: '16', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-math-3',
      lesson_id: 'les-math-2',
      type: 'SINGLE_CHOICE',
      difficulty: 'MEDIUM',
      content: 'Cho tam giác ABC có góc A = 50°, góc B = 65°. Số đo góc C là:',
      explanation: 'Tổng ba góc trong một tam giác bằng 180°, suy ra góc C = 180° - 50° - 65° = 65°.',
    },
    [
      { key: 'A', content: '55°', is_correct: false },
      { key: 'B', content: '60°', is_correct: false },
      { key: 'C', content: '65°', is_correct: true },
      { key: 'D', content: '75°', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-math-4',
      lesson_id: 'les-math-2',
      type: 'TRUE_FALSE',
      difficulty: 'EASY',
      content: 'Đúng hay Sai: Hai góc đối đỉnh thì luôn có số đo bằng nhau.',
      explanation: 'Theo tính chất hai góc đối đỉnh trong hình học lớp 7, hai góc đối đỉnh luôn bằng nhau.',
    },
    [
      { key: 'TRUE', content: 'Đúng', is_correct: true },
      { key: 'FALSE', content: 'Sai', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-sci-1',
      lesson_id: 'les-sci-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'EASY',
      content: 'Trong nguyên tử, loại hạt nào mang điện tích âm chuyển động quanh hạt nhân?',
      explanation: 'Vỏ nguyên tử được tạo bởi các hạt electron mang điện tích âm, còn hạt nhân gồm proton (+) và neutron (không mang điện).',
    },
    [
      { key: 'A', content: 'Proton', is_correct: false },
      { key: 'B', content: 'Neutron', is_correct: false },
      { key: 'C', content: 'Electron', is_correct: true },
      { key: 'D', content: 'Ion dương', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-sci-2',
      lesson_id: 'les-sci-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'MEDIUM',
      content: 'Kí hiệu hóa học của nguyên tố Sắt (Iron) và Đồng (Copper) lần lượt là:',
      explanation: 'Sắt có kí hiệu hóa học là Fe (Ferrum), Đồng có kí hiệu hóa học là Cu (Cuprum).',
    },
    [
      { key: 'A', content: 'Fe và Cu', is_correct: true },
      { key: 'B', content: 'S và C', is_correct: false },
      { key: 'C', content: 'Fe và Co', is_correct: false },
      { key: 'D', content: 'Fa và Cu', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-sci-3',
      lesson_id: 'les-sci-2',
      type: 'TRUE_FALSE',
      difficulty: 'EASY',
      content: 'Đúng hay Sai: Quá trình quang hợp ở cây xanh hấp thụ khí carbon dioxide (CO₂) và giải phóng khí oxygen (O₂).',
      explanation: 'Dưới ánh sáng mặt trời và chất diệp lục, thực vật sử dụng nước và CO₂ để tạo chất hữu cơ và giải phóng O₂.',
    },
    [
      { key: 'TRUE', content: 'Đúng', is_correct: true },
      { key: 'FALSE', content: 'Sai', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-eng-1',
      lesson_id: 'les-eng-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'EASY',
      content: 'Choose the correct verb form: "My sister enjoys ______ miniature models in her free time."',
      explanation: 'Sau động từ "enjoy" luôn dùng danh động từ V-ing (building).',
    },
    [
      { key: 'A', content: 'build', is_correct: false },
      { key: 'B', content: 'building', is_correct: true },
      { key: 'C', content: 'to build', is_correct: false },
      { key: 'D', content: 'built', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-eng-2',
      lesson_id: 'les-eng-1',
      type: 'TRUE_FALSE',
      difficulty: 'EASY',
      content: 'True or False: In English, "chapped lips" means dry and cracked lips often caused by cold weather.',
      explanation: '"Chapped lips" (môi nứt nẻ) là từ vựng trọng tâm Unit 2 - Healthy Living môn Tiếng Anh 7.',
    },
    [
      { key: 'TRUE', content: 'Đúng (True)', is_correct: true },
      { key: 'FALSE', content: 'Sai (False)', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-hist-1',
      lesson_id: 'les-hist-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'MEDIUM',
      content: 'Năm 1010, vua Lý Thái Tổ đã quyết định dời đô từ Hoa Lư về địa danh nào?',
      explanation: 'Mùa thu năm 1010, vua Lý Công Uẩn (Lý Thái Tổ) ban Chiếu dời đô, dời kinh đô từ Hoa Lư ra thành Đại La và đổi tên thành Thăng Long.',
    },
    [
      { key: 'A', content: 'Phú Xuân', is_correct: false },
      { key: 'B', content: 'Đại La (đổi tên thành Thăng Long)', is_correct: true },
      { key: 'C', content: 'Cổ Loa', is_correct: false },
      { key: 'D', content: 'Tây Đô', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-it-1',
      lesson_id: 'les-it-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'EASY',
      content: 'Trong phần mềm bảng tính (Excel / Google Sheets), hàm nào dùng để tính trung bình cộng của một vùng ô?',
      explanation: 'Hàm AVERAGE tính giá trị trung bình cộng, SUM tính tổng, MAX tìm lớn nhất và MIN tìm nhỏ nhất.',
    },
    [
      { key: 'A', content: '=SUM()', is_correct: false },
      { key: 'B', content: '=COUNT()', is_correct: false },
      { key: 'C', content: '=AVERAGE()', is_correct: true },
      { key: 'D', content: '=MAX()', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-it-2',
      lesson_id: 'les-it-1',
      type: 'TRUE_FALSE',
      difficulty: 'EASY',
      content: 'Đúng hay Sai: Loa máy tính và màn hình máy tính là các thiết bị đầu ra (Output devices).',
      explanation: 'Màn hình hiển thị thông tin và loa phát âm thanh ra ngoài cho người dùng nên đều là thiết bị ra.',
    },
    [
      { key: 'TRUE', content: 'Đúng', is_correct: true },
      { key: 'FALSE', content: 'Sai', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-lit-1',
      lesson_id: 'les-lit-1',
      type: 'TRUE_FALSE',
      difficulty: 'MEDIUM',
      content: 'Đúng hay Sai: Trong câu "Trăng tròn như chiếc đĩa bạc", tác giả đã sử dụng biện pháp tu từ so sánh.',
      explanation: 'Từ so sánh "như" kết nối vế A (Trăng tròn) với vế B (chiếc đĩa bạc) tạo nên phép tu từ so sánh.',
    },
    [
      { key: 'TRUE', content: 'Đúng', is_correct: true },
      { key: 'FALSE', content: 'Sai', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-math-5',
      lesson_id: 'les-math-1',
      type: 'TRUE_FALSE',
      difficulty: 'MEDIUM',
      content: 'Đúng hay Sai: Số vô tỉ √2 có thể viết được dưới dạng phân số tối giản a/b với a, b là số nguyên.',
      explanation: 'Số vô tỉ là số thập phân vô hạn không tuần hoàn, không thể biểu diễn dưới dạng phân số a/b (a, b ∈ Z, b ≠ 0).',
    },
    [
      { key: 'TRUE', content: 'Đúng', is_correct: false },
      { key: 'FALSE', content: 'Sai', is_correct: true },
    ]
  );

  // --- 2. READING & SITUATION (Secret Decoder - 6 tiles!) ---
  addQuestion(
    {
      id: 'q-dec-1',
      lesson_id: 'les-hist-1',
      type: 'READING',
      difficulty: 'MEDIUM',
      content: '[Đọc hiểu] Vịnh Hạ Long thuộc tỉnh Quảng Ninh có hàng nghìn đảo đá vôi lớn nhỏ kiến tạo qua hàng trăm triệu năm, được UNESCO công nhận là Di sản Thiên nhiên Thế giới. Dạng địa hình đặc trưng nhất của vịnh là gì?',
      explanation: 'Hàng nghìn đảo đá vôi bị nước mưa và nước biển bào mòn qua hàng triệu năm tạo nên địa hình Karst (các-xtơ) độc đáo.',
    },
    [
      { key: 'A', content: 'Địa hình núi lửa phun trào', is_correct: false },
      { key: 'B', content: 'Địa hình Karst đá vôi ngập biển', is_correct: true },
      { key: 'C', content: 'Đồng bằng phù sa châu thổ', is_correct: false },
      { key: 'D', content: 'Cao nguyên badan khô hạn', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-dec-2',
      lesson_id: 'les-lit-1',
      type: 'READING',
      difficulty: 'MEDIUM',
      content: '[Đọc hiểu] Trong truyện "Bầy chim chìa vôi" (Nguyễn Quang Thiều), hai anh em Mên và Mon đã thức trắng trong đêm mưa bão để lo lắng cho điều gì?',
      explanation: 'Hai cậu bé lo bãi cát giữa sông bị nước lũ nhấn chìm sẽ cuốn trôi tổ chim chìa vôi non chưa kịp bay.',
    },
    [
      { key: 'A', content: 'Lo dải cát giữa sông ngập nước làm trôi tổ chim chìa vôi non', is_correct: true },
      { key: 'B', content: 'Lo thuyền đánh cá của bố bị mất neo ngoài bến', is_correct: false },
      { key: 'C', content: 'Lo ruộng lúa đầu làng bị gió quật đổ', is_correct: false },
      { key: 'D', content: 'Lo không kịp đến trường vào sáng hôm sau', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-dec-3',
      lesson_id: 'les-sci-2',
      type: 'SITUATION',
      difficulty: 'MEDIUM',
      content: '[Tình huống KHTN 7] Vì sao vào ban đêm, chúng ta không nên đặt quá nhiều chậu cây xanh rậm rạp trong phòng ngủ đóng kín cửa?',
      explanation: 'Ban đêm không có ánh sáng nên cây ngừng quang hợp nhưng vẫn tiếp tục hô hấp, lấy khí O₂ và thải ra CO₂ làm giảm lượng O₂ trong phòng kín.',
    },
    [
      { key: 'A', content: 'Cây tỏa ra nhiệt lượng rất lớn làm nóng phòng', is_correct: false },
      { key: 'B', content: 'Cây hô hấp lấy khí O₂ và thải ra khí CO₂ trong bóng tối', is_correct: true },
      { key: 'C', content: 'Cây hút toàn bộ hơi ẩm khiến không khí khô', is_correct: false },
      { key: 'D', content: 'Cây giải phóng quá nhiều khí O₂ gây khó ngủ', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-dec-4',
      lesson_id: 'les-math-1',
      type: 'SITUATION',
      difficulty: 'MEDIUM',
      content: '[Tình huống Toán 7] Một cửa hàng giảm giá 20% cho chiếc ba lô có giá niêm yết 350.000 đồng. Bạn An cần trả bao nhiêu tiền để mua chiếc ba lô đó?',
      explanation: 'Số tiền được giảm là 20% × 350.000 = 70.000đ. Số tiền cần trả là 350.000 - 70.000 = 280.000 đồng.',
    },
    [
      { key: 'A', content: '270.000 đồng', is_correct: false },
      { key: 'B', content: '280.000 đồng', is_correct: true },
      { key: 'C', content: '300.000 đồng', is_correct: false },
      { key: 'D', content: '330.000 đồng', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-dec-5',
      lesson_id: 'les-hist-1',
      type: 'SITUATION',
      difficulty: 'HARD',
      content: '[Tình huống Lịch sử 7] Trước nguy cơ quân Tống xâm lược năm 1075, Thái úy Lý Thường Kiệt đã thực hiện chủ trương quân sự độc đáo nào?',
      explanation: 'Lý Thường Kiệt chủ trương "Tiên phát chế nhân" — chủ động đánh đòn phủ đầu vào căn cứ tập kết của quân Tống trước khi chúng tiến sang Đại Việt.',
    },
    [
      { key: 'A', content: 'Vườn không nhà trống rút toàn bộ về phía Nam', is_correct: false },
      { key: 'B', content: 'Ngồi yên đợi giặc rồi hòa đàm', is_correct: false },
      { key: 'C', content: '"Tiên phát chế nhân" — chủ động tiến công trước để tự vệ', is_correct: true },
      { key: 'D', content: 'Chỉ phòng thủ trên biển Đông', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-dec-6',
      lesson_id: 'les-it-1',
      type: 'SITUATION',
      difficulty: 'EASY',
      content: '[Tình huống Tin học 7] Khi gặp một tài khoản lạ trên mạng xã hội yêu cầu gửi mật khẩu và ảnh thẻ học sinh để "nhận quà miễn phí", em nên làm gì?',
      explanation: 'Tuyệt đối không cung cấp thông tin cá nhân hay mật khẩu cho người lạ; cần chặn tài khoản và báo ngay cho bố mẹ hoặc thầy cô.',
    },
    [
      { key: 'A', content: 'Gửi thử thông tin để xem có nhận được quà không', is_correct: false },
      { key: 'B', content: 'Chia sẻ bài đăng đó cho bạn bè cùng lớp', is_correct: false },
      { key: 'C', content: 'Từ chối cung cấp thông tin, chặn tài khoản và báo cho người lớn', is_correct: true },
      { key: 'D', content: 'Chỉ gửi ảnh thẻ học sinh và giữ lại mật khẩu', is_correct: false },
    ]
  );

  // --- 3. MATCHING (Smart Match) ---
  addQuestion(
    {
      id: 'q-match-1',
      lesson_id: 'les-sci-1',
      type: 'MATCHING',
      difficulty: 'MEDIUM',
      content: 'Ghép mỗi nguyên tố hóa học (Cột A) với kí hiệu và ứng dụng đúng (Cột B):',
      explanation: 'O (Oxygen - duy trì hô hấp), Na (Sodium - có trong muối ăn NaCl), Ca (Calcium - cấu tạo xương), C (Carbon - có trong kim cương và than chì).',
    },
    [
      { key: 'L1::R1', content: 'Oxygen::Kí hiệu O — Khí duy trì sự hô hấp và sự cháy', is_correct: true },
      { key: 'L2::R2', content: 'Sodium (Natri)::Kí hiệu Na — Thành phần của muối ăn (NaCl)', is_correct: true },
      { key: 'L3::R3', content: 'Calcium::Kí hiệu Ca — Thành phần quan trọng của xương và răng', is_correct: true },
      { key: 'L4::R4', content: 'Carbon::Kí hiệu C — Tạo nên than chì và kim cương', is_correct: true },
    ]
  );

  addQuestion(
    {
      id: 'q-match-2',
      lesson_id: 'les-math-2',
      type: 'MATCHING',
      difficulty: 'MEDIUM',
      content: 'Ghép mỗi khái niệm Hình học 7 (Cột A) với tính chất tương ứng (Cột B):',
      explanation: 'Góc bẹt = 180°, góc vuông = 90°, tia phân giác chia đôi góc, tổng ba góc tam giác = 180°.',
    },
    [
      { key: 'L1::R1', content: 'Hai góc kề bù::Có tổng số đo bằng 180°', is_correct: true },
      { key: 'L2::R2', content: 'Tia phân giác của góc::Chia góc đó thành hai góc bằng nhau', is_correct: true },
      { key: 'L3::R3', content: 'Hai đường thẳng vuông góc::Cắt nhau tạo thành góc 90°', is_correct: true },
      { key: 'L4::R4', content: 'Hai góc so le trong (đường thẳng song song)::Có số đo bằng nhau', is_correct: true },
    ]
  );

  addQuestion(
    {
      id: 'q-match-3',
      lesson_id: 'les-hist-1',
      type: 'MATCHING',
      difficulty: 'MEDIUM',
      content: 'Ghép các sự kiện Lịch sử 7 (Cột A) với mốc thời gian chính xác (Cột B):',
      explanation: '1010: Dời đô Thăng Long; 1070: Xây dựng Văn Miếu; 1077: Chiến thắng phòng tuyến Như Nguyệt; 1288: Chiến thắng Bạch Đằng thời Trần.',
    },
    [
      { key: 'L1::R1', content: 'Vua Lý Thái Tổ dời đô về Thăng Long::Năm 1010', is_correct: true },
      { key: 'L2::R2', content: 'Xây dựng Văn Miếu ở kinh đô Thăng Long::Năm 1070', is_correct: true },
      { key: 'L3::R3', content: 'Chiến thắng trên phòng tuyến sông Như Nguyệt::Năm 1077', is_correct: true },
      { key: 'L4::R4', content: 'Chiến thắng Bạch Đằng chống quân Nguyên lần 3::Năm 1288', is_correct: true },
    ]
  );

  // --- 4. FILL_BLANK (Crossword Puzzle & Race) ---
  addQuestion(
    {
      id: 'q-cw-1',
      lesson_id: 'les-sci-1',
      type: 'FILL_BLANK',
      difficulty: 'EASY',
      content: 'Gợi ý hàng ngang 1 (8 chữ cái, viết liền không dấu): Hạt mang điện tích âm chuyển động quanh hạt nhân nguyên tử.',
      explanation: 'ELECTRON là hạt mang điện tích âm ở lớp vỏ nguyên tử.',
    },
    [{ key: 'ANSWER', content: 'ELECTRON', is_correct: true }]
  );

  addQuestion(
    {
      id: 'q-cw-2',
      lesson_id: 'les-math-2',
      type: 'FILL_BLANK',
      difficulty: 'EASY',
      content: 'Gợi ý hàng ngang 2 (7 chữ cái, viết liền không dấu): Hình đa giác có 3 cạnh và tổng 3 góc bằng 180 độ.',
      explanation: 'TAMGIAC (Tam giác) là hình có 3 đỉnh không thẳng hàng và tổng 3 góc trong bằng 180°.',
    },
    [{ key: 'ANSWER', content: 'TAMGIAC', is_correct: true }]
  );

  addQuestion(
    {
      id: 'q-cw-3',
      lesson_id: 'les-sci-2',
      type: 'FILL_BLANK',
      difficulty: 'MEDIUM',
      content: 'Gợi ý hàng ngang 3 (8 chữ cái, viết liền không dấu): Quá trình cây xanh dùng ánh sáng mặt trời tổng hợp chất hữu cơ.',
      explanation: 'QUANGHOP (Quang hợp) là quá trình chuyển hóa quang năng thành hóa năng ở thực vật.',
    },
    [{ key: 'ANSWER', content: 'QUANGHOP', is_correct: true }]
  );

  addQuestion(
    {
      id: 'q-cw-4',
      lesson_id: 'les-hist-1',
      type: 'FILL_BLANK',
      difficulty: 'EASY',
      content: 'Gợi ý hàng ngang 4 (9 chữ cái, viết liền không dấu): Tên kinh đô do vua Lý Thái Tổ đặt năm 1010.',
      explanation: 'THANGLONG (Thăng Long) nghĩa là rồng bay lên — tên kinh đô Đại Việt năm 1010.',
    },
    [{ key: 'ANSWER', content: 'THANGLONG', is_correct: true }]
  );

  addQuestion(
    {
      id: 'q-cw-5',
      lesson_id: 'les-it-1',
      type: 'FILL_BLANK',
      difficulty: 'EASY',
      content: 'Gợi ý hàng ngang 5 (7 chữ cái, viết liền không dấu): Tên hàm bảng tính dùng để tính tổng các ô số (gồm dấu = hoặc tên hàm tiếng Anh 3 chữ: SUM, hay đầy đủ BANGTINH -> nhập BANGTINH).',
      explanation: 'Phần mềm BANGTINH (Bảng tính) hỗ trợ tính toán tự động bằng công thức và hàm.',
    },
    [{ key: 'ANSWER', content: 'BANGTINH', is_correct: true }]
  );

  // --- 5. ORDERING & DRAG_DROP (Knowledge Lab - Virtual KHTN 7 Lab) ---
  addQuestion(
    {
      id: 'q-lab-1',
      lesson_id: 'les-sci-2',
      type: 'ORDERING',
      difficulty: 'MEDIUM',
      content: '[Thí nghiệm KHTN 7] Sắp xếp đúng thứ tự 4 bước thí nghiệm chứng minh tinh bột được tạo thành trong quang hợp ở lá cây:',
      explanation: 'Quy trình chuẩn: (1) Để cây trong tối 2 ngày để hết tinh bột -> (2) Bịt một phần lá bằng băng giấy đen rồi phơi nắng -> (3) Đun lá trong cồn 90° để tẩy chất diệp lục -> (4) Nhỏ dung dịch iodine (i-ốt) quan sát phần chiếu sáng chuyển xanh tím.',
    },
    [
      { key: '1', content: 'Đặt chậu cây vào chỗ tối 2 ngày để tiêu hết tinh bột dự trữ trong lá', is_correct: true },
      { key: '2', content: 'Dùng băng giấy đen bịt kín một phần lá rồi đem chậu cây ra phơi nắng 4–6 giờ', is_correct: true },
      { key: '3', content: 'Ngắt lá, bỏ băng đen rồi đun cách thủy trong cồn 90° để tẩy hết chất diệp lục', is_correct: true },
      { key: '4', content: 'Rửa sạch lá bằng nước ấm và nhỏ vài giọt dung dịch iodine (i-ốt) để quan sát màu', is_correct: true },
    ]
  );

  addQuestion(
    {
      id: 'q-lab-2',
      lesson_id: 'les-sci-1',
      type: 'DRAG_DROP',
      difficulty: 'MEDIUM',
      content: '[Phòng thí nghiệm KHTN 7] Chọn ĐÚNG 3 dụng cụ & hóa chất cần thiết để đo tốc độ chuyển động của một viên bi trên máng nghiêng và xác định tính axit của nước chanh:',
      explanation: 'Cần thước đo chiều dài và đồng hồ bấm giây để tính tốc độ v = s/t, cùng giấy chỉ thị pH (quỳ tím) để kiểm tra môi trường axit của nước chanh.',
    },
    [
      { key: 'ITEM_1', content: 'Thước thẳng chia vạch (đo quãng đường s)', is_correct: true },
      { key: 'ITEM_2', content: 'Đồng hồ bấm giây điện tử (đo thời gian t)', is_correct: true },
      { key: 'ITEM_3', content: 'Giấy chỉ thị pH / giấy quỳ tím', is_correct: true },
      { key: 'ITEM_4', content: 'Kính thiên văn phản xạ', is_correct: false },
      { key: 'ITEM_5', content: 'La bàn địa chất', is_correct: false },
    ]
  );

  addQuestion(
    {
      id: 'q-lab-3',
      lesson_id: 'les-sci-2',
      type: 'ORDERING',
      difficulty: 'HARD',
      content: '[Thí nghiệm KHTN 7] Sắp xếp đúng thứ tự con đường vận chuyển nước và muối khoáng từ đất đi lên lá cây:',
      explanation: 'Nước và muối khoáng đi theo mạch gỗ từ Đất -> Lông hút của rễ -> Mạch gỗ ở rễ và thân -> Mạch gỗ ở lá -> Thoát hơi nước qua khí khổng.',
    },
    [
      { key: '1', content: 'Tế bào lông hút ở rễ hấp thụ nước và muối khoáng hòa tan từ đất', is_correct: true },
      { key: '2', content: 'Nước di chuyển vào mạch gỗ (xylem) của rễ và thân cây', is_correct: true },
      { key: '3', content: 'Dòng mạch gỗ đưa nước lên hệ thống gân lá nhờ lực hút thoát hơi nước', is_correct: true },
      { key: '4', content: 'Hơi nước thoát ra ngoài môi trường qua các tế bào khí khổng ở mặt lá', is_correct: true },
    ]
  );

  // --- ASSIGNMENTS (8 Ready-to-play Assignments across all 8 Games) ---
  const assignments: Assignment[] = [
    {
      id: 'asg-arena-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Đấu trường tuần 12: Số hữu tỉ & Khoa học tự nhiên 7',
      game_type: 'ARENA',
      deadline: daysFromNow(3),
      max_attempts: 3,
      created_at: daysAgo(2),
      question_ids: ['q-math-1', 'q-math-2', 'q-math-3', 'q-sci-1', 'q-sci-2', 'q-hist-1'],
    },
    {
      id: 'asg-race-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Đường đua tốc độ: Toán - Anh - Tin học 7',
      game_type: 'RACE',
      deadline: daysFromNow(4),
      max_attempts: 3,
      created_at: daysAgo(2),
      question_ids: ['q-math-1', 'q-eng-1', 'q-it-1', 'q-sci-1', 'q-math-3'],
    },
    {
      id: 'asg-decode-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Giải mã Di sản Vịnh Hạ Long: Đọc hiểu & Tình huống liên môn',
      game_type: 'DECODE',
      deadline: daysFromNow(5),
      max_attempts: 2,
      created_at: daysAgo(1),
      question_ids: ['q-dec-1', 'q-dec-2', 'q-dec-3', 'q-dec-4', 'q-dec-5', 'q-dec-6'],
    },
    {
      id: 'asg-match-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Ghép đôi thông minh: Nguyên tố, Hình học & Mốc Lịch sử',
      game_type: 'MATCH',
      deadline: daysFromNow(6),
      max_attempts: 3,
      created_at: daysAgo(1),
      question_ids: ['q-match-1', 'q-match-2', 'q-match-3'],
    },
    {
      id: 'asg-60s-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Thử thách 60 giây: Phản xạ Đúng/Sai tổng hợp HK1',
      game_type: 'CHALLENGE_60S',
      deadline: daysFromNow(2),
      max_attempts: 5,
      created_at: daysAgo(1),
      question_ids: ['q-math-4', 'q-sci-3', 'q-eng-2', 'q-it-2', 'q-lit-1', 'q-math-5', 'q-math-1', 'q-sci-1'],
    },
    {
      id: 'asg-cw-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Ô chữ kiến thức: Từ khóa trọng tâm Lớp 7',
      game_type: 'CROSSWORD',
      deadline: daysFromNow(7),
      max_attempts: 3,
      created_at: daysAgo(1),
      question_ids: ['q-cw-1', 'q-cw-2', 'q-cw-3', 'q-cw-4', 'q-cw-5'],
    },
    {
      id: 'asg-map-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Bản đồ khám phá: Chinh phục 5 Đảo Tri Thức Lớp 7',
      game_type: 'MAP_EXP',
      deadline: daysFromNow(8),
      max_attempts: 3,
      created_at: daysAgo(1),
      question_ids: ['q-math-2', 'q-sci-2', 'q-dec-2', 'q-eng-1', 'q-hist-1'],
    },
    {
      id: 'asg-lab-1',
      class_id: 'cls-7a1',
      teacher_id: 'usr-teacher-1',
      title: 'Phòng thí nghiệm KHTN 7: Quang hợp & Đo lường khoa học',
      game_type: 'LAB',
      deadline: daysFromNow(5),
      max_attempts: 3,
      created_at: daysAgo(1),
      question_ids: ['q-lab-1', 'q-lab-2', 'q-lab-3'],
    },
  ];

  // Historical completed game sessions for rich analytics
  const game_sessions: GameSession[] = [
    {
      id: 'sess-seed-1',
      assignment_id: 'asg-arena-1',
      student_id: 'usr-student-1',
      game_type: 'ARENA',
      total_score: 50,
      time_spent_seconds: 84,
      completed: true,
      created_at: daysAgo(5),
    },
    {
      id: 'sess-seed-2',
      assignment_id: 'asg-race-1',
      student_id: 'usr-student-1',
      game_type: 'RACE',
      total_score: 50,
      time_spent_seconds: 62,
      completed: true,
      created_at: daysAgo(4),
    },
    {
      id: 'sess-seed-3',
      assignment_id: 'asg-60s-1',
      student_id: 'usr-student-1',
      game_type: 'CHALLENGE_60S',
      total_score: 70,
      time_spent_seconds: 58,
      completed: true,
      created_at: daysAgo(2),
    },
    {
      id: 'sess-seed-4',
      assignment_id: 'asg-lab-1',
      student_id: 'usr-student-1',
      game_type: 'LAB',
      total_score: 30,
      time_spent_seconds: 112,
      completed: true,
      created_at: daysAgo(1),
    },
    {
      id: 'sess-seed-5',
      assignment_id: 'asg-arena-1',
      student_id: 'usr-student-2',
      game_type: 'ARENA',
      total_score: 40,
      time_spent_seconds: 95,
      completed: true,
      created_at: daysAgo(3),
    },
    {
      id: 'sess-seed-6',
      assignment_id: 'asg-arena-1',
      student_id: 'usr-student-3',
      game_type: 'ARENA',
      total_score: 60,
      time_spent_seconds: 71,
      completed: true,
      created_at: daysAgo(2),
    },
    ...createMultiSubjectSeedSessions(daysAgo),
  ];

  const game_answers: GameAnswer[] = [
    {
      id: 'ga-seed-1',
      session_id: 'sess-seed-1',
      question_id: 'q-math-1',
      submitted_answer: { selected_option_id: 'q-math-1-opt-1' },
      is_correct: true,
      earned_points: 10,
      created_at: daysAgo(5),
    },
    {
      id: 'ga-seed-2',
      session_id: 'sess-seed-1',
      question_id: 'q-math-2',
      submitted_answer: { selected_option_id: 'q-math-2-opt-2' },
      is_correct: true,
      earned_points: 15,
      created_at: daysAgo(5),
    },
    {
      id: 'ga-seed-3',
      session_id: 'sess-seed-1',
      question_id: 'q-math-3',
      submitted_answer: { selected_option_id: 'q-math-3-opt-3' },
      is_correct: true,
      earned_points: 15,
      created_at: daysAgo(5),
    },
    {
      id: 'ga-seed-4',
      session_id: 'sess-seed-1',
      question_id: 'q-sci-1',
      submitted_answer: { selected_option_id: 'q-sci-1-opt-3' },
      is_correct: true,
      earned_points: 10,
      created_at: daysAgo(5),
    },
    {
      id: 'ga-seed-5',
      session_id: 'sess-seed-1',
      question_id: 'q-sci-2',
      submitted_answer: { selected_option_id: 'q-sci-2-opt-1' },
      is_correct: true,
      earned_points: 15,
      created_at: daysAgo(5),
    },
    ...createMultiSubjectSeedAnswers(daysAgo),
  ];

  const advancedSeed = createAdvancedDifficultySeedQuestions(daysAgo);
  questions.push(...advancedSeed.questions);
  question_options.push(...advancedSeed.options);

  return {
    profiles,
    schools,
    classes,
    class_members,
    parent_student_links,
    textbook_series,
    subjects,
    topics,
    lessons,
    questions,
    question_options,
    assignments,
    game_sessions,
    game_answers,
  };
}

export function createMultiSubjectSeedSessions(
  daysAgo: (days: number) => string = (days) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
): GameSession[] {
  return [
    {
      id: 'sess-sub-s2-2',
      assignment_id: 'asg-race-1',
      student_id: 'usr-student-2',
      game_type: 'RACE',
      total_score: 65,
      time_spent_seconds: 68,
      completed: true,
      created_at: daysAgo(2),
    },
    {
      id: 'sess-sub-s3-2',
      assignment_id: 'asg-decode-1',
      student_id: 'usr-student-3',
      game_type: 'DECODE',
      total_score: 85,
      time_spent_seconds: 92,
      completed: true,
      created_at: daysAgo(1),
    },
    {
      id: 'sess-sub-s4-1',
      assignment_id: 'asg-map-1',
      student_id: 'usr-student-4',
      game_type: 'MAP_EXP',
      total_score: 70,
      time_spent_seconds: 80,
      completed: true,
      created_at: daysAgo(2),
    },
  ];
}

export function createMultiSubjectSeedAnswers(
  daysAgo: (days: number) => string = (days) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
): GameAnswer[] {
  const rows: Array<{
    id: string;
    session_id: string;
    question_id: string;
    is_correct: boolean;
    earned_points: number;
    days: number;
  }> = [
    // Student 1 (Nguyễn Minh Anh): Practiced Toán, Tin học, Ngữ văn, KHTN (chưa làm Tiếng Anh & Lịch sử - Địa lí)
    { id: 'ga-seed-sub-1', session_id: 'sess-seed-2', question_id: 'q-math-4', is_correct: true, earned_points: 15, days: 4 },
    { id: 'ga-seed-sub-2', session_id: 'sess-seed-2', question_id: 'q-math-5', is_correct: true, earned_points: 20, days: 4 },
    { id: 'ga-seed-sub-3', session_id: 'sess-seed-2', question_id: 'q-it-1', is_correct: true, earned_points: 20, days: 4 },
    { id: 'ga-seed-sub-4', session_id: 'sess-seed-2', question_id: 'q-it-2', is_correct: true, earned_points: 15, days: 4 },
    { id: 'ga-seed-sub-5', session_id: 'sess-seed-2', question_id: 'q-dec-6', is_correct: true, earned_points: 15, days: 4 },
    { id: 'ga-seed-sub-8', session_id: 'sess-seed-3', question_id: 'q-lit-1', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-9', session_id: 'sess-seed-3', question_id: 'q-dec-2', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-10', session_id: 'sess-seed-4', question_id: 'q-sci-3', is_correct: true, earned_points: 15, days: 1 },
    { id: 'ga-seed-sub-11', session_id: 'sess-seed-4', question_id: 'q-lab-1', is_correct: true, earned_points: 20, days: 1 },

    // Student 3 (Lê Khánh Linh): Strong in KHTN, Ngữ văn, Toán
    { id: 'ga-seed-sub-13', session_id: 'sess-seed-6', question_id: 'q-sci-1', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-14', session_id: 'sess-seed-6', question_id: 'q-sci-2', is_correct: true, earned_points: 20, days: 2 },
    { id: 'ga-seed-sub-15', session_id: 'sess-seed-6', question_id: 'q-sci-3', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-16', session_id: 'sess-seed-6', question_id: 'q-lab-1', is_correct: true, earned_points: 25, days: 2 },
    { id: 'ga-seed-sub-17', session_id: 'sess-sub-s3-2', question_id: 'q-lit-1', is_correct: true, earned_points: 20, days: 1 },
    { id: 'ga-seed-sub-18', session_id: 'sess-sub-s3-2', question_id: 'q-dec-2', is_correct: true, earned_points: 25, days: 1 },
    { id: 'ga-seed-sub-19', session_id: 'sess-sub-s3-2', question_id: 'q-math-1', is_correct: true, earned_points: 15, days: 1 },
    { id: 'ga-seed-sub-20', session_id: 'sess-sub-s3-2', question_id: 'q-math-2', is_correct: true, earned_points: 20, days: 1 },
    { id: 'ga-seed-sub-21', session_id: 'sess-sub-s3-2', question_id: 'q-math-3', is_correct: true, earned_points: 15, days: 1 },
    { id: 'ga-seed-sub-22', session_id: 'sess-sub-s3-2', question_id: 'q-eng-1', is_correct: true, earned_points: 15, days: 1 },
    { id: 'ga-seed-sub-23', session_id: 'sess-sub-s3-2', question_id: 'q-hist-1', is_correct: true, earned_points: 20, days: 1 },
    { id: 'ga-seed-sub-24', session_id: 'sess-sub-s3-2', question_id: 'q-it-1', is_correct: true, earned_points: 15, days: 1 },
    { id: 'ga-seed-sub-25', session_id: 'sess-sub-s3-2', question_id: 'q-it-2', is_correct: false, earned_points: 0, days: 1 },

    // Student 2 (Trần Gia Bảo): Strong in Tiếng Anh, Tin học
    { id: 'ga-seed-sub-26', session_id: 'sess-seed-5', question_id: 'q-eng-1', is_correct: true, earned_points: 20, days: 3 },
    { id: 'ga-seed-sub-27', session_id: 'sess-seed-5', question_id: 'q-eng-2', is_correct: true, earned_points: 20, days: 3 },
    { id: 'ga-seed-sub-28', session_id: 'sess-seed-5', question_id: 'q-math-1', is_correct: true, earned_points: 15, days: 3 },
    { id: 'ga-seed-sub-29', session_id: 'sess-seed-5', question_id: 'q-math-2', is_correct: false, earned_points: 0, days: 3 },
    { id: 'ga-seed-sub-30', session_id: 'sess-sub-s2-2', question_id: 'q-it-1', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-31', session_id: 'sess-sub-s2-2', question_id: 'q-it-2', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-32', session_id: 'sess-sub-s2-2', question_id: 'q-sci-1', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-33', session_id: 'sess-sub-s2-2', question_id: 'q-sci-2', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-34', session_id: 'sess-sub-s2-2', question_id: 'q-lit-1', is_correct: true, earned_points: 15, days: 2 },
    { id: 'ga-seed-sub-35', session_id: 'sess-sub-s2-2', question_id: 'q-hist-1', is_correct: true, earned_points: 15, days: 2 },

    // Student 4 (Phạm Đức Mạnh): Strong in Lịch sử & Địa lí
    { id: 'ga-seed-sub-36', session_id: 'sess-sub-s4-1', question_id: 'q-hist-1', is_correct: true, earned_points: 20, days: 2 },
    { id: 'ga-seed-sub-37', session_id: 'sess-sub-s4-1', question_id: 'q-dec-1', is_correct: true, earned_points: 20, days: 2 },
    { id: 'ga-seed-sub-38', session_id: 'sess-sub-s4-1', question_id: 'q-dec-5', is_correct: true, earned_points: 25, days: 2 },
    { id: 'ga-seed-sub-39', session_id: 'sess-sub-s4-1', question_id: 'q-match-3', is_correct: true, earned_points: 20, days: 2 },
    { id: 'ga-seed-sub-40', session_id: 'sess-sub-s4-1', question_id: 'q-math-1', is_correct: true, earned_points: 10, days: 2 },
    { id: 'ga-seed-sub-41', session_id: 'sess-sub-s4-1', question_id: 'q-math-3', is_correct: false, earned_points: 0, days: 2 },
    { id: 'ga-seed-sub-42', session_id: 'sess-sub-s4-1', question_id: 'q-sci-1', is_correct: true, earned_points: 10, days: 2 },
    { id: 'ga-seed-sub-43', session_id: 'sess-sub-s4-1', question_id: 'q-eng-1', is_correct: true, earned_points: 10, days: 2 },
    { id: 'ga-seed-sub-44', session_id: 'sess-sub-s4-1', question_id: 'q-lit-1', is_correct: false, earned_points: 0, days: 2 },
    { id: 'ga-seed-sub-45', session_id: 'sess-sub-s4-1', question_id: 'q-it-1', is_correct: true, earned_points: 10, days: 2 },
  ];

  return rows.map((r) => ({
    id: r.id,
    session_id: r.session_id,
    question_id: r.question_id,
    submitted_answer: {},
    is_correct: r.is_correct,
    earned_points: r.earned_points,
    created_at: daysAgo(r.days),
  }));
}

export function createAdvancedDifficultySeedQuestions(
  daysAgo: (days: number) => string = (days) =>
    new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString()
): { questions: StoredQuestion[]; options: QuestionOption[] } {
  const questions: StoredQuestion[] = [];
  const options: QuestionOption[] = [];

  const pushQ = (
    q: Omit<StoredQuestion, 'created_at' | 'created_by'>,
    opts: Array<{ key: string; content: string; is_correct: boolean }>
  ) => {
    questions.push({
      ...q,
      created_by: 'usr-teacher-1',
      created_at: daysAgo(10),
    });
    opts.forEach((opt, idx) => {
      options.push({
        id: `${q.id}-opt-${idx + 1}`,
        question_id: q.id,
        option_key: opt.key,
        content: opt.content,
        is_correct: opt.is_correct,
      });
    });
  };

  // --- HARD (Vận dụng) ---
  pushQ(
    {
      id: 'q-adv-math-hard-1',
      lesson_id: 'les-math-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'HARD',
      content: 'Tìm số hữu tỉ x thỏa mãn: |x - 1/2| = 3/4 và x < 0.',
      explanation: '|x - 1/2| = 3/4 => x = 5/4 (loại vì x > 0) hoặc x = 1/2 - 3/4 = -1/4 (thỏa mãn x < 0).',
    },
    [
      { key: 'A', content: 'x = -1/4', is_correct: true },
      { key: 'B', content: 'x = 5/4', is_correct: false },
      { key: 'C', content: 'x = -5/4', is_correct: false },
      { key: 'D', content: 'x = -3/4', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-math-hard-2',
      lesson_id: 'les-math-2',
      type: 'SINGLE_CHOICE',
      difficulty: 'HARD',
      content: 'Cho tam giác ABC có góc A = 50°, tia phân giác góc B và góc C cắt nhau tại I. Số đo góc BIC là:',
      explanation: 'Trong ΔABC: B + C = 180° - 50° = 130° => (B+C)/2 = 65° => góc BIC = 180° - 65° = 115°.',
    },
    [
      { key: 'A', content: '115°', is_correct: true },
      { key: 'B', content: '130°', is_correct: false },
      { key: 'C', content: '105°', is_correct: false },
      { key: 'D', content: '125°', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-sci-hard-1',
      lesson_id: 'les-sci-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'HARD',
      content: 'Nguyên tử X có tổng số hạt proton, neutron và electron là 34, trong đó số hạt mang điện nhiều hơn số hạt không mang điện là 10. Số proton của X là:',
      explanation: '2p + n = 34 và 2p - n = 10 => 4p = 44 => p = 11 (Nguyên tố Sodium - Na).',
    },
    [
      { key: 'A', content: '11', is_correct: true },
      { key: 'B', content: '12', is_correct: false },
      { key: 'C', content: '10', is_correct: false },
      { key: 'D', content: '13', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-lit-hard-1',
      lesson_id: 'les-lit-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'HARD',
      content: 'Trong câu "Mặt trời của bắp thì nằm trên đồi / Mặt trời của mẹ, em nằm trên lưng", biện pháp tu từ nào được dùng ở cụm từ "Mặt trời của mẹ"?',
      explanation: 'Ẩn dụ: ví em bé như mặt trời đem lại ánh sáng, niềm vui và nguồn sống cho mẹ.',
    },
    [
      { key: 'A', content: 'Ẩn dụ', is_correct: true },
      { key: 'B', content: 'So sánh', is_correct: false },
      { key: 'C', content: 'Hoán dụ', is_correct: false },
      { key: 'D', content: 'Nói quá', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-eng-hard-1',
      lesson_id: 'les-eng-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'HARD',
      content: 'Choose the grammatically correct sentence: "Despite ______, he still joined the school marathon."',
      explanation: 'Sau giới từ "Despite" dùng cụm danh từ hoặc V-ing (feeling tired).',
    },
    [
      { key: 'A', content: 'feeling tired', is_correct: true },
      { key: 'B', content: 'he felt tired', is_correct: false },
      { key: 'C', content: 'feel tired', is_correct: false },
      { key: 'D', content: 'to feel tired', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-hist-hard-1',
      lesson_id: 'les-hist-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'HARD',
      content: 'Vì sao Lý Thường Kiệt chủ động thực hiện kế sách "Tiên phát chế nhân" (đánh sang đất Tống năm 1075)?',
      explanation: 'Nhằm phá hủy các căn cứ hậu cần của nhà Tống ở Ung Châu, Khâm Châu, Liêm Châu để làm suy yếu ý đồ xâm lược Đại Việt từ sớm.',
    },
    [
      { key: 'A', content: 'Phá vỡ căn cứ hậu cần, chặn trước âm mưu xâm lược của nhà Tống', is_correct: true },
      { key: 'B', content: 'Mở rộng lãnh thổ lên phía Bắc', is_correct: false },
      { key: 'C', content: 'Giao thương buôn bán với các thương nhân Tây Âu', is_correct: false },
      { key: 'D', content: 'Tìm đường dời đô ra khỏi Thăng Long', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-it-hard-1',
      lesson_id: 'les-it-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'HARD',
      content: 'Trong bảng tính Excel, ô A1=8, A2=6, A3 trống, A4=10. Kết quả của công thức =AVERAGE(A1:A4) là bao nhiêu?',
      explanation: 'Hàm AVERAGE bỏ qua ô trống, nên tính trung bình của 3 ô có số: (8 + 6 + 10) / 3 = 8.',
    },
    [
      { key: 'A', content: '8', is_correct: true },
      { key: 'B', content: '6', is_correct: false },
      { key: 'C', content: '24', is_correct: false },
      { key: 'D', content: 'Báo lỗi #VALUE!', is_correct: false },
    ]
  );

  // --- GENIUS (Nâng cao / Vận dụng cao) ---
  pushQ(
    {
      id: 'q-adv-math-genius-1',
      lesson_id: 'les-math-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'GENIUS',
      content: 'Tính tổng S = 1/(1·2) + 1/(2·3) + 1/(3·4) + ... + 1/(99·100).',
      explanation: 'Tách 1/(n(n+1)) = 1/n - 1/(n+1), khử liên tiếp ta được S = 1 - 1/100 = 99/100.',
    },
    [
      { key: 'A', content: '99/100', is_correct: true },
      { key: 'B', content: '100/99', is_correct: false },
      { key: 'C', content: '98/100', is_correct: false },
      { key: 'D', content: '1/100', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-math-genius-2',
      lesson_id: 'les-math-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'GENIUS',
      content: 'Chữ số tận cùng của lũy thừa 7²⁰²⁶ là chữ số nào?',
      explanation: 'Chu kì chữ số tận cùng của 7^n là 4 (7, 9, 3, 1). Ta có 2026 = 4·506 + 2 nên chữ số tận cùng là 9.',
    },
    [
      { key: 'A', content: '9', is_correct: true },
      { key: 'B', content: '7', is_correct: false },
      { key: 'C', content: '3', is_correct: false },
      { key: 'D', content: '1', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-sci-genius-1',
      lesson_id: 'les-sci-2',
      type: 'SINGLE_CHOICE',
      difficulty: 'GENIUS',
      content: 'Khi đặt một chậu cây xanh trong chuông thủy tinh kín ngoài ánh sáng mạnh có kèm cốc nước vôi trong (hấp thụ CO₂), hiện tượng nào xảy ra sau vài giờ?',
      explanation: 'Nước vôi trong hấp thụ hết CO₂ làm lá cây không thể quang hợp tạo tinh bột dù có đủ ánh sáng.',
    },
    [
      { key: 'A', content: 'Lá không tổng hợp được tinh bột do thiếu khí CO₂', is_correct: true },
      { key: 'B', content: 'Lá quang hợp mạnh gấp đôi nhờ nước vôi trong', is_correct: false },
      { key: 'C', content: 'Cây chuyển hóa trực tiếp nước thành tinh bột không cần CO₂', is_correct: false },
      { key: 'D', content: 'Không có thay đổi nào so với cây để ngoài trời', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-lit-genius-1',
      lesson_id: 'les-lit-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'GENIUS',
      content: 'Sự khác biệt cốt lõi giữa phó từ và trạng ngữ trong câu tiếng Việt là gì?',
      explanation: 'Phó từ đi kèm bổ sung ý nghĩa cho động từ/tính từ trong cụm từ, còn trạng ngữ là thành phần phụ của câu bổ sung thông tin thời gian, nơi chốn, nguyên nhân cho cả nòng cốt câu.',
    },
    [
      { key: 'A', content: 'Phó từ bổ nghĩa cho động/tính từ; trạng ngữ bổ nghĩa cho toàn bộ nòng cốt câu', is_correct: true },
      { key: 'B', content: 'Phó từ luôn đứng đầu câu, trạng ngữ luôn đứng cuối câu', is_correct: false },
      { key: 'C', content: 'Phó từ là thành phần chính của câu, trạng ngữ là từ loại', is_correct: false },
      { key: 'D', content: 'Hai khái niệm hoàn toàn đồng nhất nhau', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-eng-genius-1',
      lesson_id: 'les-eng-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'GENIUS',
      content: 'Which sentence has the closest meaning to: "Not only does Minh play chess well, but he also excels in math."?',
      explanation: '"Not only... but also..." mang nghĩa "không những... mà còn...", tương đương với "both... and...".',
    },
    [
      { key: 'A', content: 'Minh is good at both playing chess and studying math.', is_correct: true },
      { key: 'B', content: 'Minh plays chess better than he studies math.', is_correct: false },
      { key: 'C', content: 'Minh neither plays chess nor excels in math.', is_correct: false },
      { key: 'D', content: 'Minh only likes playing chess instead of math.', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-hist-genius-1',
      lesson_id: 'les-hist-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'GENIUS',
      content: 'Chiến thắng trên sông Bạch Đằng năm 1288 dưới thời Trần kế thừa nghệ thuật quân sự nào của Ngô Quyền năm 938 và phát triển thêm điểm mới nào?',
      explanation: 'Kế thừa trận địa cọc ngầm lợi dụng thủy triều, đồng thời kết hợp chiến thuật "vườn không nhà trống", cắt đường lương thực (Vân Đồn) và phản công tổng lực.',
    },
    [
      { key: 'A', content: 'Kế thừa trận địa cọc ngầm theo thủy triều kết hợp cắt lương thực Vân Đồn và phản công tổng lực', is_correct: true },
      { key: 'B', content: 'Chỉ sử dụng kỵ binh đánh trực diện trên đồng bằng', is_correct: false },
      { key: 'C', content: 'Chủ động rút toàn bộ quân về phía Nam không giao chiến', is_correct: false },
      { key: 'D', content: 'Ký hiệp ước nhượng bộ đất đai để đổi lấy hòa bình', is_correct: false },
    ]
  );

  pushQ(
    {
      id: 'q-adv-it-genius-1',
      lesson_id: 'les-it-1',
      type: 'SINGLE_CHOICE',
      difficulty: 'GENIUS',
      content: 'Thuật toán tìm kiếm nhị phân (Binary Search) trên danh sách đã sắp xếp gồm 64 phần tử cần tối đa bao nhiêu bước so sánh để chắc chắn tìm thấy hoặc kết luận không có?',
      explanation: 'Vì 2⁶ = 64, mỗi bước chia đôi không gian tìm kiếm nên số bước tối đa là log₂(64) + 1 = 7 bước (hoặc 6 lần chia đôi).',
    },
    [
      { key: 'A', content: '7 bước (tối đa log₂(n) + 1)', is_correct: true },
      { key: 'B', content: '64 bước', is_correct: false },
      { key: 'C', content: '32 bước', is_correct: false },
      { key: 'D', content: '16 bước', is_correct: false },
    ]
  );

  return { questions, options };
}
