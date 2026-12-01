import express from "express";
import {
  getConversations,
  getConversation,
  send,
} from "./chat.controller.js";

import authMiddleware from "../../../middleware/authMiddleware.js";
import roleMiddleware from "../../../middleware/roleMiddleware.js";

const router = express.Router();

// All chat routes require an authenticated member
router.use(authMiddleware, roleMiddleware("member"));

// Get all conversations
router.get("/", getConversations);

// Get a specific conversation
router.get("/:conversationId", getConversation);

// Send a message
router.post("/:conversationId/messages", send);

export default router;