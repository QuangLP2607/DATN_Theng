import { PDFParse } from "pdf-parse";

import { AppError } from "../../core/error";

import { generateQuestionsFromText } from "./providers/gemini.provider";
import type { GeneratedQuestions } from "./dto/question-generation.schema";

const MAX_TEXT_LENGTH = Number(process.env.AI_PDF_MAX_TEXT_CHARS || 100000);

export const generateQuestionsFromPdf = async (
  file: Express.Multer.File | undefined,
): Promise<GeneratedQuestions> => {
  if (!file) {
    throw AppError.badRequest("Vui lòng tải lên file PDF.");
  }

  if (file.mimetype !== "application/pdf") {
    throw AppError.badRequest("File tải lên phải có định dạng PDF.");
  }

  let text: string;

  const parser = new PDFParse({
    data: new Uint8Array(file.buffer),
  });

  try {
    const pdfData = await parser.getText();
    text = pdfData.text.trim();
  } catch (error) {
    console.error("PDF PARSE ORIGINAL ERROR:", error);

    throw AppError.badRequest(
      "Không thể đọc file PDF. Vui lòng kiểm tra lại tài liệu.",
    );
  } finally {
    await parser.destroy();
  }

  if (!text) {
    throw AppError.badRequest(
      "PDF không chứa văn bản có thể trích xuất. Tài liệu scan hoặc hình ảnh chưa được hỗ trợ.",
    );
  }

  if (text.length > MAX_TEXT_LENGTH) {
    throw AppError.badRequest(
      `Nội dung PDF quá dài. Giới hạn tối đa ${MAX_TEXT_LENGTH.toLocaleString("vi-VN")} ký tự.`,
    );
  }

  if (text.length < 50) {
    throw AppError.badRequest(
      "Nội dung tài liệu quá ít để trích xuất câu hỏi.",
    );
  }

  return generateQuestionsFromText(text);
};
