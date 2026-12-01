# Học Vui Mỗi Ngày - Lớp 7 (Smart Learning Grade 7)

Nền tảng học tập thông minh chuẩn chương trình **GDPT 2018 Lớp 7** tích hợp **8 trò chơi giáo dục**, chấm điểm bảo mật phía máy chủ (chống gian lận đáp án), phân quyền 4 vai trò (`STUDENT`, `TEACHER`, `PARENT`, `ADMIN`) và công cụ **AI sinh câu hỏi** từ tài liệu giảng dạy.

## Tính năng chính

- **4 Cổng phân quyền riêng biệt (RBAC)**:
  - **Học sinh**: Bảng điều khiển tiến độ XP/Cấp độ, biểu đồ độ chính xác theo môn học, bài tập được giao, 8 trò chơi tương tác và bảng xếp hạng.
  - **Giáo viên**: Quản trị lớp học, Ngân hàng câu hỏi đầy đủ CRUD + Nhập/Xuất CSV (có kiểm tra lỗi từng dòng), Trợ lý AI biên soạn câu hỏi chuẩn Lớp 7, Giao bài tập trò chơi.
  - **Phụ huynh**: Theo dõi biểu đồ tiến bộ XP, thời lượng học, nhật ký phiên chơi và nhắc hạn bài tập của con.
  - **Quản trị viên**: Quản trị toàn hệ thống, phân quyền tài khoản, quản lý lớp học và liên kết phụ huynh – học sinh.
- **8 Trò chơi giáo dục hoàn chỉnh**:
  1. Đấu trường tri thức (`ARENA`)
  2. Đường đua kiến thức (`RACE`)
  3. Giải mã bí mật (`DECODE`)
  4. Ghép đôi thông minh (`MATCH`)
  5. Thử thách 60 giây (`CHALLENGE_60S`)
  6. Ô chữ kiến thức (`CROSSWORD`)
  7. Bản đồ khám phá (`MAP_EXP`)
  8. Phòng thí nghiệm tri thức (`LAB`)
- **Bảo mật & Chống gian lận**:
  - Mật khẩu được băm bằng `scrypt` + salt ngẫu nhiên trên máy chủ.
  - Học sinh chỉ nhận `student_question_view` (không bao giờ trả trường `is_correct` về trình duyệt trước khi nộp bài).
  - Mọi câu trả lời đều được xác thực quyền sở hữu phiên và chấm điểm trên máy chủ qua `/api/game-sessions/:id/submit-answer`.

## Tài khoản mẫu kiểm thử

| Vai trò | Email | Mật khẩu |
| :--- | :--- | :--- |
| Học sinh (Lớp 7A1) | `minhanh@hocvui.edu.vn` | `Hocvui@7A1` |
| Giáo viên | `cohuong@hocvui.edu.vn` | `Giaovien@2026` |
| Phụ huynh | `phuhuynh@hocvui.edu.vn` | `Phuhuynh@2026` |
| Quản trị viên | `admin@hocvui.edu.vn` | `Quantri@2026` |

## Cài đặt & Chạy cục bộ

```bash
npm install
npm run dev
```

Đóng gói bản production:

```bash
npm run build
npm run start
```

## Triển khai cơ sở dữ liệu PostgreSQL / Supabase

Tệp SQL đầy đủ (bao gồm bảng, enum, RLS policies, `student_question_view` và hàm RPC `submit_single_answer`) được lưu sẵn tại `supabase/migrations/001_initial_schema.sql`.
