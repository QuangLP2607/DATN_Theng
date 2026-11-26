import type { NextFunction, Request, Response } from "express";

import { AppError } from "../../core/error";
import { sendResponse } from "../../core/response";

import * as attachmentService from "./service";

import type {
  LessonIdParamsDto,
  AttachmentIdParamsDto,
} from "./dto/attachmentParams";

import type { ListAttachmentsQueryDto } from "./dto/listAttachments";
import type { CreateLinkAttachmentDto } from "./dto/createLinkAttachment";
import type { UpdateAttachmentDto } from "./dto/updateAttachment";
import type {
  CreateFileUploadDto,
  CompleteFileUploadDto,
} from "./dto/fileUpload";

import type { AppAbility } from "../access/casl-prisma";

/*
 * -------------------- HELPERS --------------------
 */

const getAbility = (req: Request): AppAbility => {
  if (!req.ability) {
    throw AppError.unauthorized("Access ability is not available");
  }

  return req.ability;
};

/*
 * -------------------- GET ATTACHMENTS --------------------
 */

export const getAttachments = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { lessonId } = res.locals.validated.params as LessonIdParamsDto;
    const query = res.locals.validated.query as ListAttachmentsQueryDto;

    const attachments = await attachmentService.getAttachments(
      getAbility(req),
      lessonId,
      query,
    );

    sendResponse(res, 200, {
      message: "Attachments retrieved successfully",
      data: attachments,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- GET ATTACHMENT BY ID --------------------
 */

export const getAttachmentById = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as AttachmentIdParamsDto;

    const attachment = await attachmentService.getAttachmentById(
      getAbility(req),
      id,
    );

    sendResponse(res, 200, {
      message: "Attachment retrieved successfully",
      data: attachment,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- CREATE FILE: PRESIGN --------------------
 */

export const createFileUploadUrl = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { lessonId } = res.locals.validated.params as LessonIdParamsDto;
    const input = res.locals.validated.body as CreateFileUploadDto;

    const result = await attachmentService.createFileUploadUrl(
      getAbility(req),
      lessonId,
      input,
    );

    sendResponse(res, 200, {
      message: "Upload URL created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- CREATE FILE: COMPLETE --------------------
 */

export const completeFileAttachmentUpload = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { lessonId } = res.locals.validated.params as LessonIdParamsDto;
    const input = res.locals.validated.body as CompleteFileUploadDto;

    const attachment = await attachmentService.completeFileAttachmentUpload(
      getAbility(req),
      lessonId,
      input,
    );

    sendResponse(res, 201, {
      message: "Attachment created successfully",
      data: attachment,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- CREATE LINK ATTACHMENT --------------------
 */

export const createLinkAttachment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { lessonId } = res.locals.validated.params as LessonIdParamsDto;
    const input = res.locals.validated.body as CreateLinkAttachmentDto;

    const attachment = await attachmentService.createLinkAttachment(
      getAbility(req),
      lessonId,
      input,
    );

    sendResponse(res, 201, {
      message: "Attachment created successfully",
      data: attachment,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- UPDATE ATTACHMENT --------------------
 */

export const updateAttachment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as AttachmentIdParamsDto;
    const input = res.locals.validated.body as UpdateAttachmentDto;

    const attachment = await attachmentService.updateAttachment(
      getAbility(req),
      id,
      input,
    );

    sendResponse(res, 200, {
      message: "Attachment updated successfully",
      data: attachment,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- REPLACE FILE: PRESIGN --------------------
 */

export const createReplaceFileUploadUrl = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as AttachmentIdParamsDto;
    const input = res.locals.validated.body as CreateFileUploadDto;

    const result = await attachmentService.createReplaceFileUploadUrl(
      getAbility(req),
      id,
      input,
    );

    sendResponse(res, 200, {
      message: "Replacement upload URL created successfully",
      data: result,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- REPLACE FILE: COMPLETE --------------------
 */

export const completeReplaceFileUpload = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as AttachmentIdParamsDto;
    const input = res.locals.validated.body as CompleteFileUploadDto;

    const attachment = await attachmentService.completeReplaceFileUpload(
      getAbility(req),
      id,
      input,
    );

    sendResponse(res, 200, {
      message: "Attachment file replaced successfully",
      data: attachment,
    });
  } catch (error) {
    next(error);
  }
};

/*
 * -------------------- DELETE ATTACHMENT --------------------
 */

export const deleteAttachment = async (
  req: Request,
  res: Response,
  next: NextFunction,
): Promise<void> => {
  try {
    const { id } = res.locals.validated.params as AttachmentIdParamsDto;

    await attachmentService.deleteAttachment(getAbility(req), id);

    sendResponse(res, 200, {
      message: "Attachment deleted successfully",
      data: null,
    });
  } catch (error) {
    next(error);
  }
};
