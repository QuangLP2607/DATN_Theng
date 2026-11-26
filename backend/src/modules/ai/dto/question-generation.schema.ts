import { z } from "zod";

export const generatedQuestionOptionSchema = z
  .object({
    content: z.string(),
    isCorrect: z.boolean(),
  })
  .strict();

export const generatedQuestionSchema = z
  .object({
    content: z.string(),
    options: z.array(generatedQuestionOptionSchema),
    explanation: z.string().optional(),
    difficulty: z.enum(["EASY", "MEDIUM", "HARD"]).optional(),
  })
  .strict();

export const generatedQuestionsSchema = z
  .object({
    questions: z.array(generatedQuestionSchema),
  })
  .strict();

export type GeneratedQuestionOption = z.infer<
  typeof generatedQuestionOptionSchema
>;

export type GeneratedQuestion = z.infer<typeof generatedQuestionSchema>;

export type GeneratedQuestions = z.infer<typeof generatedQuestionsSchema>;
