import mongoose from "mongoose";
import Report from "../../../models/Report.js";
import Post from "../../../models/Post.js";
import User from "../../../models/User.js";

const createHttpError = (statusCode, message) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

const USER_REPORT_SELECT = "name username email isSuspended";

/**
 * Resolve the reported user ID from a Report document when `reportedUser` is null.
 */
const resolveTargetUserId = async (report) => {
  if (report.reportedUser) return report.reportedUser;
  if (!report.targetId) return null;

  if (report.targetType === "user") {
    return report.targetId;
  }
  if (report.targetType === "post") {
    const post = await Post.findById(report.targetId).select("author").lean();
    return post?.author || null;
  }
  if (report.targetType === "comment") {
    const post = await Post.findOne(
      { "comments._id": report.targetId },
      { "comments.$": 1 }
    ).lean();
    return post?.comments?.[0]?.user || null;
  }
  return null;
};

/**
 * List reports for moderation with optional status/targetType filters and pagination.
 */
export const getReports = async ({ status, targetType, page = 1, limit = 20 }) => {
  const safePage = Math.max(1, Number.parseInt(page, 10) || 1);
  const safeLimit = Math.min(100, Math.max(1, Number.parseInt(limit, 10) || 20));
  const skip = (safePage - 1) * safeLimit;

  const filter = {};
  if (["pending", "reviewed", "resolved", "dismissed"].includes(status)) {
    filter.status = status;
  }
  if (["user", "post", "comment"].includes(targetType)) {
    filter.targetType = targetType;
  }

  const [items, total] = await Promise.all([
    Report.find(filter)
      .populate("reporter", "name username email")
      .populate("reportedUser", USER_REPORT_SELECT)
      .populate("reviewedBy", "name username")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(safeLimit)
      .lean(),
    Report.countDocuments(filter),
  ]);

  const missingUserReports = items.filter(
    (item) => !item.reportedUser && item.targetId
  );

  if (missingUserReports.length > 0) {
    const userTargetIds = missingUserReports
      .filter((r) => r.targetType === "user")
      .map((r) => r.targetId);
    const postTargetIds = missingUserReports
      .filter((r) => r.targetType === "post")
      .map((r) => r.targetId);
    const commentTargetIds = missingUserReports
      .filter((r) => r.targetType === "comment")
      .map((r) => r.targetId);

    const [directUsers, posts, commentPosts] = await Promise.all([
      userTargetIds.length
        ? User.find({ _id: { $in: userTargetIds } })
            .select(USER_REPORT_SELECT)
            .lean()
        : [],
      postTargetIds.length
        ? Post.find({ _id: { $in: postTargetIds } })
            .populate("author", USER_REPORT_SELECT)
            .select("author")
            .lean()
        : [],
      commentTargetIds.length
        ? Post.find({ "comments._id": { $in: commentTargetIds } })
            .populate("comments.user", USER_REPORT_SELECT)
            .select("comments._id comments.user")
            .lean()
        : [],
    ]);

    const userById = new Map(directUsers.map((u) => [String(u._id), u]));
    const postAuthorById = new Map(
      posts.map((p) => [String(p._id), p.author || null])
    );
    const commentAuthorById = new Map();
    for (const post of commentPosts) {
      for (const comment of post.comments || []) {
        commentAuthorById.set(String(comment._id), comment.user || null);
      }
    }

    for (const item of missingUserReports) {
      const targetKey = String(item.targetId);
      if (item.targetType === "user") {
        item.reportedUser = userById.get(targetKey) || null;
      } else if (item.targetType === "post") {
        item.reportedUser = postAuthorById.get(targetKey) || null;
      } else if (item.targetType === "comment") {
        item.reportedUser = commentAuthorById.get(targetKey) || null;
      }
    }
  }

  return {
    items,
    total,
    page: safePage,
    limit: safeLimit,
    totalPages: Math.ceil(total / safeLimit) || 1,
  };
};

/**
 * Moderate a report: dismiss it, delete reported post/comment, or suspend reported user.
 */
export const resolveReportAction = async ({
  reportId,
  action,
  adminNote = "",
  currentAdminId,
}) => {
  if (!mongoose.Types.ObjectId.isValid(reportId)) {
    throw createHttpError(400, "Invalid report ID.");
  }

  if (!["dismiss", "delete_content", "suspend_user"].includes(action)) {
    throw createHttpError(
      400,
      "Action must be 'dismiss', 'delete_content', or 'suspend_user'."
    );
  }

  const report = await Report.findById(reportId);
  if (!report) {
    throw createHttpError(404, "Report not found.");
  }

  if (["resolved", "dismissed"].includes(report.status)) {
    throw createHttpError(
      400,
      `Report has already been ${report.status}.`
    );
  }

  if (action === "dismiss") {
    report.status = "dismissed";
  } else if (action === "delete_content") {
    if (report.targetType === "post") {
      await Post.findByIdAndDelete(report.targetId);
    } else if (report.targetType === "comment") {
      await Post.updateOne(
        { "comments._id": report.targetId },
        { $pull: { comments: { _id: report.targetId } } }
      );
    } else {
      throw createHttpError(
        400,
        "Cannot delete content for a user report. Use 'suspend_user' instead."
      );
    }
    report.status = "resolved";
  } else if (action === "suspend_user") {
    const targetUserId = await resolveTargetUserId(report);

    if (!targetUserId) {
      throw createHttpError(400, "No reported user associated with this report.");
    }

    if (String(targetUserId) === String(currentAdminId)) {
      throw createHttpError(400, "You cannot suspend your own account.");
    }

    const user = await User.findById(targetUserId);
    if (!user) {
      throw createHttpError(404, "Reported user not found.");
    }

    if (user.role === "admin") {
      throw createHttpError(403, "Admin accounts cannot be suspended.");
    }

    user.isSuspended = true;
    await user.save();
    report.status = "resolved";
  }

  report.reviewedBy = currentAdminId;
  report.adminNote = typeof adminNote === "string" ? adminNote.trim() : "";
  await report.save();

  await report.populate([
    { path: "reporter", select: "name username email" },
    { path: "reportedUser", select: "name username email isSuspended" },
    { path: "reviewedBy", select: "name username" },
  ]);

  return report;
};
