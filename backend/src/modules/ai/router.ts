import { Router } from "express";

import { authMiddleware } from "../../middlewares/auth";

import { uploadSinglePdf } from "./middleware/uploadPdf";
import { generateQuestions } from "./controller";

const router = Router();

router.post(
  "/generate-questions",
  authMiddleware,
  uploadSinglePdf,
  generateQuestions,
);

export default router;
