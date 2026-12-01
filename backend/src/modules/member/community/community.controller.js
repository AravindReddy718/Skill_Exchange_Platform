
import {
  createPost,
  getCommunityFeed,
  getMyPosts,
  updatePost,
  deletePost,
  likePost,
  unlikePost,
  addComment,
  deleteComment,
  createReport,
} from "./community.service.js";

// Create post
export const createPostController = async (req, res, next) => {
  try {
    const post = await createPost(req.user._id, req.body.content);

    res.status(201).json({
      success: true,
      message: "Post created successfully",
      post,
    });
  } catch (error) {
    next(error);
  }
};

// Get community feed
export const getCommunityFeedController = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const result = await getCommunityFeed(page, limit);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// Get my posts
export const getMyPostsController = async (req, res, next) => {
  try {
    const page = Math.max(1, parseInt(req.query.page, 10) || 1);
    const limit = Math.min(
      50,
      Math.max(1, parseInt(req.query.limit, 10) || 10)
    );

    const result = await getMyPosts(req.user._id, page, limit);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};

// Update post
export const updatePostController = async (req, res, next) => {
  try {
    const post = await updatePost(
      req.params.postId,
      req.user._id,
      req.body.content
    );

    res.status(200).json({
      success: true,
      message: "Post updated successfully",
      post,
    });
  } catch (error) {
    next(error);
  }
};

// Delete post
export const deletePostController = async (req, res, next) => {
  try {
    const result = await deletePost(req.params.postId, req.user._id);

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};


export const likePostController = async (req, res, next) => {
  try {
    const post = await likePost(req.params.postId, req.user._id);

    res.status(200).json({
      success: true,
      message: "Post liked successfully",
      likes: post.likes,
    });
  } catch (error) {
    next(error);
  }
};

export const unlikePostController = async (req, res, next) => {
  try {
    const post = await unlikePost(req.params.postId, req.user._id);

    res.status(200).json({
      success: true,
      message: "Post unliked successfully",
      likes: post.likes,
    });
  } catch (error) {
    next(error);
  }
};

export const addCommentController = async (req, res, next) => {
  try {
    const comment = await addComment(
      req.params.postId,
      req.user._id,
      req.body.content
    );

    res.status(201).json({
      success: true,
      message: "Comment added successfully",
      comment,
    });
  } catch (error) {
    next(error);
  }
};

export const deleteCommentController = async (req, res, next) => {
  try {
    const result = await deleteComment(
      req.params.postId,
      req.params.commentId,
      req.user._id
    );

    res.status(200).json({
      success: true,
      ...result,
    });
  } catch (error) {
    next(error);
  }
};


export const createReportController = async (req, res, next) => {
  try {
    const report = await createReport(req.user._id, req.body);

    res.status(201).json({
      success: true,
      message: "Report submitted successfully",
      report,
    });
  } catch (error) {
    next(error);
  }
};
