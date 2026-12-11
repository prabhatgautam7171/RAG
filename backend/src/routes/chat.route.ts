
import { Router } from "express";

import { authenticate } from "../middleware/auth.middleware.js";

import {
  sendMessage,
  getConversations,
  getConversationMessages,
} from "../controllers/chat.controller.js";

const router = Router();

router.use(authenticate);

router.get("/", getConversations);

router.get("/:conversationId/messages", getConversationMessages);

router.post("/", sendMessage);

export default router;
