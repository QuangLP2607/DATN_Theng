import { GoogleGenAI, Type, type Schema } from "@google/genai";

import {
  generatedQuestionsSchema,
  type GeneratedQuestions,
} from "../dto/question-generation.schema";

// ==================== RESPONSE SCHEMA ====================

const questionResponseSchema: Schema = {
  type: Type.OBJECT,
  properties: {
    questions: {
      type: Type.ARRAY,
      items: {
        type: Type.OBJECT,
        properties: {
          content: {
            type: Type.STRING,
          },
          options: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                content: {
                  type: Type.STRING,
                },
                isCorrect: {
                  type: Type.BOOLEAN,
                },
              },
              required: ["content", "isCorrect"],
            },
          },
          explanation: {
            type: Type.STRING,
          },
          difficulty: {
            type: Type.STRING,
            enum: ["EASY", "MEDIUM", "HARD"],
          },
        },
        required: ["content", "options"],
      },
    },
  },
  required: ["questions"],
};

// ==================== PROMPT ====================

const QUESTION_GENERATION_PROMPT = `
Bạn là công cụ trích xuất câu hỏi từ tài liệu học tập.

Chỉ sử dụng thông tin có trong tài liệu được cung cấp.
Tuyệt đối không bổ sung kiến thức bên ngoài, không suy đoán,
không tự giải bài để tạo đáp án nếu tài liệu không cung cấp căn cứ.

Nhiệm vụ:
- Đọc toàn bộ phần văn bản tài liệu và trích xuất các câu hỏi cùng đáp án có thể xác định rõ từ tài liệu.
- Tạo câu hỏi trắc nghiệm từ nội dung có sẵn, giữ nguyên ý nghĩa, thuật ngữ, số liệu, đơn vị và công thức.
- Trích xuất đầy đủ các lựa chọn và xác định đáp án đúng chỉ khi tài liệu thể hiện rõ đáp án hoặc có căn cứ trực tiếp, rõ ràng trong tài liệu.
- Không tự tạo đáp án nhiễu mới. Chỉ lấy các lựa chọn có trong tài liệu.
- Nếu tài liệu ghi rõ phần giải thích cho câu hỏi thì mới trả trường explanation. Không tự viết giải thích.
- Nếu tài liệu ghi rõ độ khó (dễ/trung bình/khó) thì mới trả difficulty tương ứng EASY/MEDIUM/HARD. Không tự đánh giá độ khó.
- Nếu một câu không đủ dữ kiện để xác định đáp án đúng, bỏ qua câu đó thay vì đánh dấu tùy ý.
- Không tạo câu trùng lặp. Không cố tăng số lượng bằng cách diễn đạt lại cùng một câu.
- Không trả metadata, ID, vị trí, subjectGradeId, chapterId, createdBy, type hay bất kỳ trường nào khác ngoài schema.
- Nếu tài liệu có câu hỏi tự luận, chỉ trích xuất khi nội dung câu hỏi rõ ràng; options trả [] và không tự tạo lời giải.
- Chỉ trả về các câu hỏi có căn cứ từ tài liệu. Không cố tạo câu hỏi từ mọi đoạn văn nếu nội dung không phù hợp.
- Trả về JSON thuần theo schema, không markdown hoặc lời dẫn.

Schema:
{
  "questions": [
    {
      "content": "string",
      "options": [
        {
          "content": "string",
          "isCorrect": boolean
        }
      ],
      "explanation": "string (optional)",
      "difficulty": "EASY | MEDIUM | HARD (optional)"
    }
  ]
}

Quy tắc:
- Không trả bất kỳ trường nào ngoài schema.
- explanation và difficulty phải được bỏ khỏi object nếu tài liệu không có thông tin tương ứng.
- Mỗi câu hỏi phải có content và options.
- Với câu tự luận, options phải là [].
- Nếu không trích xuất được câu hỏi hợp lệ, trả {"questions": []}.
`;

// ==================== GEMINI CLIENT ====================

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

// ==================== RETRY ====================

const sleep = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

const isRetryable = (error: unknown): boolean => {
  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : String(error).toLowerCase();

  return /500|502|503|504|unavailable|high demand|overloaded|temporarily/i.test(
    message,
  );
};

// ==================== GENERATE QUESTIONS ====================

export const generateQuestionsFromText = async (
  text: string,
): Promise<GeneratedQuestions> => {
  const model = process.env.GEMINI_MODEL || "gemini-2.5-flash";

  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt += 1) {
    try {
      const response = await ai.models.generateContent({
        model,
        contents: `${QUESTION_GENERATION_PROMPT}

NỘI DUNG TÀI LIỆU:

${text}`,
        config: {
          responseMimeType: "application/json",
          responseSchema: questionResponseSchema,
          temperature: 0.1,
        },
      });

      const responseText = response.text?.trim();

      if (!responseText) {
        throw new Error("Gemini trả về nội dung rỗng.");
      }

      const parsed: unknown = JSON.parse(responseText);

      return generatedQuestionsSchema.parse(parsed);
    } catch (error) {
      lastError = error;

      // Stop immediately if the error is not retryable.
      if (attempt >= 2 || !isRetryable(error)) {
        break;
      }

      // Retry delays: 1.5s, then 3.5s.
      await sleep(attempt === 0 ? 1500 : 3500);
    }
  }

  throw lastError instanceof Error
    ? lastError
    : new Error("Không thể tạo câu hỏi từ AI.");
};
