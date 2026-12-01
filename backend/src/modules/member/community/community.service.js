
import Post from "../../../models/Post.js";
import Report from "../../../models/Report.js";
import mongoose from "mongoose";
import User from "../../../models/User.js";

// Create a community post
export const createPost = async (userId, content) => {
  if (!content || typeof content !== "string" || !content.trim()) {
    throw new Error("Post content is required");
  }

  const post = await Post.create({
    author: userId,
    content: content.trim(),
  });

  return post.populate("author", "name username profilePicture");
};

// Get community feed
export const getCommunityFeed = async (page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const [posts, total] = await Promise.all([
    Post.find()
      .populate("author", "name username profilePicture")
      .populate("comments.user", "name username profilePicture")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Post.countDocuments(),
  ]);

  return {
    posts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get posts created by a particular member
export const getMyPosts = async (userId, page = 1, limit = 10) => {
  const skip = (page - 1) * limit;

  const [posts, total] = await Promise.all([
    Post.find({ author: userId })
      .populate("author", "name username profilePicture")
      .populate("comments.user", "name username profilePicture")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Post.countDocuments({ author: userId }),
  ]);

  return {
    posts,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Update your own post
export const updatePost = async (postId, userId, content) => {
  if (!content || typeof content !== "string" || !content.trim()) {
    throw new Error("Post content is required");
  }

  const post = await Post.findOneAndUpdate(
    { _id: postId, author: userId },
    { $set: { content: content.trim() } },
    { new: true, runValidators: true }
  ).populate("author", "name username profilePicture");

  if (!post) {
    throw new Error("Post not found or you are not authorized to update it");
  }

  return post;
};

// Delete your own post
export const deletePost = async (postId, userId) => {
  const post = await Post.findOneAndDelete({
    _id: postId,
    author: userId,
  });

  if (!post) {
    throw new Error("Post not found or you are not authorized to delete it");
  }

  return { message: "Post deleted successfully" };
};


// Like a post
export const likePost = async (postId, userId) => {
  const post = await Post.findByIdAndUpdate(
    postId,
    { $addToSet: { likes: userId } },
    { new: true }
  );

  if (!post) {
    throw new Error("Post not found");
  }

  return post;
};

// Unlike a post
export const unlikePost = async (postId, userId) => {
  const post = await Post.findByIdAndUpdate(
    postId,
    { $pull: { likes: userId } },
    { new: true }
  );

  if (!post) {
    throw new Error("Post not found");
  }

  return post;
};

// Add a comment
export const addComment = async (postId, userId, content) => {
  if (!content || typeof content !== "string" || !content.trim()) {
    throw new Error("Comment content is required");
  }

  if (content.trim().length > 1000) {
    throw new Error("Comment cannot exceed 1000 characters");
  }

  const post = await Post.findById(postId);

  if (!post) {
    throw new Error("Post not found");
  }

  post.comments.push({
    user: userId,
    content: content.trim(),
  });

  await post.save();

  await post.populate(
    "comments.user",
    "name username profilePicture"
  );

  return post.comments[post.comments.length - 1];
};

// Delete your own comment
export const deleteComment = async (postId, commentId, userId) => {
  const post = await Post.findById(postId);

  if (!post) {
    throw new Error("Post not found");
  }

  const comment = post.comments.id(commentId);

  if (!comment) {
    throw new Error("Comment not found");
  }

  if (!comment.user.equals(userId)) {
    throw new Error("You are not authorized to delete this comment");
  }

  comment.deleteOne();

  await post.save();

  return { message: "Comment deleted successfully" };
};


const VALID_REPORT_REASONS = [
  "harassment",
  "spam",
  "inappropriate_content",
  "misinformation",
  "other",
];

// Submit a report
export const createReport = async (userId, data) => {
  const {
    targetType,
    targetId,
    reason,
    description = "",
  } = data;

  if (!["user", "post", "comment"].includes(targetType)) {
    throw new Error("Invalid report target type");
  }

  if (!mongoose.Types.ObjectId.isValid(targetId)) {
    throw new Error("Invalid target ID");
  }

  if (!VALID_REPORT_REASONS.includes(reason)) {
    throw new Error("Invalid report reason");
  }

  if (typeof description !== "string" || description.length > 1000) {
    throw new Error("Description cannot exceed 1000 characters");
  }

  let reportedUser = null;

  if (targetType === "user") {
    if (targetId === userId.toString()) {
      throw new Error("You cannot report yourself");
    }

    const user = await User.findById(targetId).select("_id");

    if (!user) {
      throw new Error("Reported user not found");
    }

    reportedUser = user._id;
  }

  if (targetType === "post") {
    const post = await Post.findById(targetId).select("author");

    if (!post) {
      throw new Error("Post not found");
    }

    reportedUser = post.author;
  }

  if (targetType === "comment") {
    const post = await Post.findOne({
      "comments._id": targetId,
    }).select("comments");

    if (!post) {
      throw new Error("Comment not found");
    }

    const comment = post.comments.id(targetId);
    reportedUser = comment.user;
  }

  if (reportedUser.toString() === userId.toString()) {
    throw new Error("You cannot report your own content");
  }

  const existingReport = await Report.findOne({
    reporter: userId,
    targetType,
    targetId,
    status: "pending",
  });

  if (existingReport) {
    throw new Error("You have already reported this content");
  }

  const report = await Report.create({
    reporter: userId,
    reportedUser,
    targetType,
    targetId,
    reason,
    description: description.trim(),
  });

  return report;
};