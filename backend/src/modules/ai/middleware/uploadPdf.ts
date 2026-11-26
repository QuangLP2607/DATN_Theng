import multer from "multer";
import type { Request, Response, NextFunction } from "express";

import { AppError } from "../../../core/error";

const MAX_FILE_SIZE = 20 * 1024 * 1024;

const uploadPdf = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: MAX_FILE_SIZE,
    files: 1,
  },
  fileFilter: (_req, file, callback) => {
    const isPdf =
      file.mimetype === "application/pdf" &&
      file.originalname.toLowerCase().endsWith(".pdf");

    if (!isPdf) {
      callback(new Error("Chỉ chấp nhận file PDF."));
      return;
    }

    callback(null, true);
  },
});

export const uploadSinglePdf = (
  req: Request,
  res: Response,
  next: NextFunction,
): void => {
  uploadPdf.single("file")(req, res, (error: unknown) => {
    if (!error) {
      next();
      return;
    }

    if (error instanceof multer.MulterError) {
      if (error.code === "LIMIT_FILE_SIZE") {
        next(AppError.badRequest("File PDF không được vượt quá 20 MB."));
        return;
      }

      if (error.code === "LIMIT_FILE_COUNT") {
        next(AppError.badRequest("Chỉ được tải lên một file PDF."));
        return;
      }

      next(AppError.badRequest("File tải lên không hợp lệ."));
      return;
    }

    next(
      AppError.badRequest(
        error instanceof Error ? error.message : "File tải lên không hợp lệ.",
      ),
    );
  });
};
