import { z } from "zod";

import { uuidParamSchema } from "../../../utils/zod";

export const chapterIdParamsSchema = uuidParamSchema("chapterId");

export const lessonIdParamsSchema = uuidParamSchema("id");

export type ChapterIdParams = z.infer<typeof chapterIdParamsSchema>;
export type LessonIdParams = z.infer<typeof lessonIdParamsSchema>;
