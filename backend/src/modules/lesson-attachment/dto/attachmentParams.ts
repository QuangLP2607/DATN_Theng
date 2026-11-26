import { z } from "zod";

import { uuidParamSchema } from "../../../utils/zod";

export const lessonIdParamsSchema = uuidParamSchema("lessonId");

export const attachmentIdParamsSchema = uuidParamSchema("id");

export type LessonIdParamsDto = z.infer<typeof lessonIdParamsSchema>;

export type AttachmentIdParamsDto = z.infer<typeof attachmentIdParamsSchema>;
