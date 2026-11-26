import type { Request, Response, NextFunction } from "express";

import { sendResponse } from "../../core/response";

import { generateQuestionsFromPdf } from "./service";

export const generateQuestions = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const result = await generateQuestionsFromPdf(req.file);

    sendResponse(res, 200, {
      message: "Tạo câu hỏi từ tài liệu thành công.",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};
