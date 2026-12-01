import { GoogleGenAI, Type } from '@google/genai';
import type { DifficultyLevel, QuestionType } from '../src/types/models.ts';

export interface GeneratedQuestionDraft {
  content: string;
  type: QuestionType;
  difficulty: DifficultyLevel;
  explanation: string;
  options: Array<{
    option_key: string;
    content: string;
    is_correct: boolean;
  }>;
}

export async function generateGrade7QuizWithGemini(params: {
  documentText: string;
  subjectName: string;
  topicTitle: string;
  questionCount: number;
}): Promise<GeneratedQuestionDraft[]> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'Chưa cấu hình GEMINI_API_KEY trên máy chủ. Vui lòng thiết lập khóa trong Settings > Secrets.'
    );
  }

  const ai = new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });

  const count = Math.min(Math.max(Number(params.questionCount) || 5, 1), 10);

  const systemInstruction = `Bạn là chuyên gia giáo dục biên soạn chương trình GDPT 2018 lớp 7 môn ${params.subjectName}.
Dựa trên tài liệu giáo viên cung cấp, hãy tạo chính xác ${count} câu hỏi trắc nghiệm khách quan chuẩn kiến thức lớp 7 cho chủ đề "${params.topicTitle}".
Yêu cầu bắt buộc:
1. Phân bổ độ khó hợp lý: EASY (Nhận biết), MEDIUM (Thông hiểu), HARD (Vận dụng).
2. Mỗi câu hỏi SINGLE_CHOICE có đúng 4 phương án A, B, C, D và đúng 1 phương án is_correct = true.
3. Câu hỏi TRUE_FALSE có 2 phương án TRUE ("Đúng") và FALSE ("Sai") với đúng 1 phương án is_correct = true.
4. Phần explanation ngắn gọn, chuẩn sư phạm, hướng dẫn học sinh tư duy và hiểu bản chất.
5. Ngôn ngữ hoàn toàn bằng tiếng Việt chuẩn mực (trừ môn Tiếng Anh 7 có thể dùng câu tiếng Anh kèm giải thích tiếng Việt).`;

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: `Tài liệu gốc do giáo viên cung cấp:\n${params.documentText.slice(0, 12000)}`,
    config: {
      systemInstruction,
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          questions: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                content: { type: Type.STRING, description: 'Nội dung câu hỏi lớp 7' },
                type: {
                  type: Type.STRING,
                  description: 'SINGLE_CHOICE hoặc TRUE_FALSE',
                },
                difficulty: {
                  type: Type.STRING,
                  description: 'EASY, MEDIUM hoặc HARD',
                },
                explanation: {
                  type: Type.STRING,
                  description: 'Lời giải thích sư phạm ngắn gọn',
                },
                options: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      option_key: { type: Type.STRING },
                      content: { type: Type.STRING },
                      is_correct: { type: Type.BOOLEAN },
                    },
                    required: ['option_key', 'content', 'is_correct'],
                  },
                },
              },
              required: ['content', 'type', 'difficulty', 'explanation', 'options'],
            },
          },
        },
        required: ['questions'],
      },
    },
  });

  const text = (response.text ?? '').trim();
  if (!text) {
    throw new Error('Mô hình AI không trả về dữ liệu câu hỏi.');
  }

  const parsed = JSON.parse(text) as { questions?: GeneratedQuestionDraft[] };
  if (!Array.isArray(parsed.questions) || parsed.questions.length === 0) {
    throw new Error('Không thể phân tích danh sách câu hỏi từ AI.');
  }

  return parsed.questions.map((item) => ({
    content: String(item.content || '').trim(),
    type: item.type === 'TRUE_FALSE' ? 'TRUE_FALSE' : 'SINGLE_CHOICE',
    difficulty: (['EASY', 'MEDIUM', 'HARD', 'GENIUS'].includes(item.difficulty)
      ? item.difficulty
      : 'MEDIUM') as DifficultyLevel,
    explanation: String(item.explanation || '').trim(),
    options: Array.isArray(item.options)
      ? item.options.map((opt, idx) => ({
          option_key: String(opt.option_key || ['A', 'B', 'C', 'D'][idx] || `O${idx + 1}`),
          content: String(opt.content || '').trim(),
          is_correct: Boolean(opt.is_correct),
        }))
      : [],
  }));
}
