import { Router } from "express";

import {
  getAttachments,
  getAttachmentById,
  createFileUploadUrl,
  completeFileAttachmentUpload,
  createLinkAttachment,
  updateAttachment,
  createReplaceFileUploadUrl,
  completeReplaceFileUpload,
  deleteAttachment,
} from "./controller";

import { authMiddleware } from "../../middlewares/auth";
import { validateZod } from "../../middlewares/validateZod";

import { loadAbility } from "../access/middlewares/ability.middleware";

import {
  lessonIdParamsSchema,
  attachmentIdParamsSchema,
} from "./dto/attachmentParams";

import { listAttachmentsQuerySchema } from "./dto/listAttachments";
import { createLinkAttachmentSchema } from "./dto/createLinkAttachment";
import { updateAttachmentSchema } from "./dto/updateAttachment";

import {
  createFileUploadSchema,
  completeFileUploadSchema,
} from "./dto/fileUpload";

const router = Router();

router.use(authMiddleware, loadAbility);

// -----------------------------------------------------------------------------
// Lesson attachments
// -----------------------------------------------------------------------------

router.get(
  "/lessons/:lessonId/attachments",
  validateZod({
    params: lessonIdParamsSchema,
    query: listAttachmentsQuerySchema,
  }),
  getAttachments,
);

// Create file attachment: request Presigned POST.
router.post(
  "/lessons/:lessonId/attachments/file/presign",
  validateZod({
    params: lessonIdParamsSchema,
    body: createFileUploadSchema,
  }),
  createFileUploadUrl,
);

// Create file attachment: confirm upload completed.
router.post(
  "/lessons/:lessonId/attachments/file/complete",
  validateZod({
    params: lessonIdParamsSchema,
    body: completeFileUploadSchema,
  }),
  completeFileAttachmentUpload,
);

// Create external link attachment.
router.post(
  "/lessons/:lessonId/attachments/link",
  validateZod({
    params: lessonIdParamsSchema,
    body: createLinkAttachmentSchema,
  }),
  createLinkAttachment,
);

// -----------------------------------------------------------------------------
// Attachment
// -----------------------------------------------------------------------------

router.get(
  "/attachments/:id",
  validateZod({
    params: attachmentIdParamsSchema,
  }),
  getAttachmentById,
);

router.patch(
  "/attachments/:id",
  validateZod({
    params: attachmentIdParamsSchema,
    body: updateAttachmentSchema,
  }),
  updateAttachment,
);

router.delete(
  "/attachments/:id",
  validateZod({
    params: attachmentIdParamsSchema,
  }),
  deleteAttachment,
);

// -----------------------------------------------------------------------------
// Replace attachment file
// -----------------------------------------------------------------------------

router.post(
  "/attachments/:id/file/presign",
  validateZod({
    params: attachmentIdParamsSchema,
    body: createFileUploadSchema,
  }),
  createReplaceFileUploadUrl,
);

router.post(
  "/attachments/:id/file/complete",
  validateZod({
    params: attachmentIdParamsSchema,
    body: completeFileUploadSchema,
  }),
  completeReplaceFileUpload,
);

export default router;
