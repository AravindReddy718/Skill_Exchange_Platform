
import express from "express";

import {
  createPostController,
  getCommunityFeedController,
  getMyPostsController,
  updatePostController,
  deletePostController,
  likePostController,
  unlikePostController,
  addCommentController,
  deleteCommentController,
  createReportController,
} from "./community.controller.js";

import authMiddleware from "../../../middleware/authMiddleware.js";
import roleMiddleware from "../../../middleware/roleMiddleware.js";

const router = express.Router();

// All community routes require an authenticated member
router.use(authMiddleware, roleMiddleware("member"));

// Create a post
router.post("/", createPostController);

// Get community feed
router.get("/", getCommunityFeedController);

// Get my posts
router.get("/my", getMyPostsController);

// Update a post
router.put("/:postId", updatePostController);

// Delete a post
router.delete("/:postId", deletePostController);

// Like a post
router.post("/:postId/like", likePostController);

// Unlike a post
router.delete("/:postId/like", unlikePostController);

// Add a comment
router.post("/:postId/comments", addCommentController);

// Delete your own comment
router.delete("/:postId/comments/:commentId", deleteCommentController);

// Create a report
router.post("/reports", createReportController);

export default router;
