import type { NextFunction, Request, Response } from "express";

import { AppError } from "../core/error";

const notFoundHandler = (req: Request, _res: Response, next: NextFunction) => {
  next(AppError.notFound("Không tìm thấy tài nguyên yêu cầu."));
};

export default notFoundHandler;
