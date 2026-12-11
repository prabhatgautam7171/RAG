
import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";
import { uploadPdf } from "../middleware/upload.middleware.js";

import {
  uploadDocument,
  getDocuments,
  deleteDocument,
  replaceDocument,
} from "../controllers/document.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getDocuments);

router.post("/upload", uploadPdf.single("file"), uploadDocument);

router.put(
  "/:documentId/replace",
  uploadPdf.single("file"),
  replaceDocument
);

router.delete("/:documentId", deleteDocument);

export default router;
