import { useEffect, useState } from "react";
import {
  LuFlag,
  LuHeart,
  LuMessageSquare,
  LuPencil,
  LuRefreshCw,
  LuSend,
  LuTrash2,
} from "react-icons/lu";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import "./CommunityPage.css";

const REPORT_REASONS = [
  { value: "harassment", label: "Harassment" },
  { value: "spam", label: "Spam" },
  { value: "inappropriate_content", label: "Inappropriate Content" },
  { value: "misinformation", label: "Misinformation" },
  { value: "other", label: "Other" },
];

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "M").slice(0, 2).toUpperCase();
}

function formatRelativeTime(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  const mins = Math.floor((Date.now() - d.getTime()) / 60000);
  if (mins < 1) return "Just now";
  if (mins < 60) return `${mins}m ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs}h ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days}d ago`;
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function CommunityPage() {
  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [content, setContent] = useState("");
  const [creating, setCreating] = useState(false);
  const [message, setMessage] = useState("");
  const { user } = useAuth();
  const currentUserId = user?._id;
  const [commentInputs, setCommentInputs] = useState({});
  const [commentLoading, setCommentLoading] = useState({});
  const [editingPostId, setEditingPostId] = useState(null);
  const [editContent, setEditContent] = useState("");
  const [page, setPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [refreshTick, setRefreshTick] = useState(0);

  const [confirmDelete, setConfirmDelete] = useState(null);
  const [reportTarget, setReportTarget] = useState(null);
  const [reportReason, setReportReason] = useState("spam");
  const [reportDescription, setReportDescription] = useState("");
  const [submittingReport, setSubmittingReport] = useState(false);

  const fetchPosts = async (pageNumber = 1, append = false) => {
    try {
      if (append) {
        setLoadingMore(true);
      } else {
        setError("");
      }

      const response = await api.get(
        `/member/community?page=${pageNumber}&limit=10`
      );

      const newPosts = response.data.posts || [];
      const pagination = response.data.pagination || { totalPages: 1 };

      setPosts((prev) => (append ? [...prev, ...newPosts] : newPosts));
      setPage(pageNumber);
      setHasMore(pageNumber < pagination.totalPages);
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load community posts"
      );
    } finally {
      setLoading(false);
      setLoadingMore(false);
    }
  };

  useEffect(() => {
    let cancelled = false;

    async function loadInitialPosts() {
      try {
        setError("");
        const response = await api.get("/member/community?page=1&limit=10");
        if (cancelled) return;

        const newPosts = response.data.posts || [];
        const pagination = response.data.pagination || { totalPages: 1 };
        setPosts(newPosts);
        setPage(1);
        setHasMore(1 < pagination.totalPages);
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Failed to load community posts"
          );
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }

    loadInitialPosts();
    return () => {
      cancelled = true;
    };
  }, [refreshTick]);

  useEffect(() => {
    if (!message) return undefined;
    const timer = setTimeout(() => setMessage(""), 5000);
    return () => clearTimeout(timer);
  }, [message]);

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!content.trim()) {
      setError("Post content cannot be empty");
      return;
    }

    try {
      setCreating(true);
      setError("");
      setMessage("");

      await api.post("/member/community", {
        content: content.trim(),
      });

      setContent("");
      setMessage("Post created successfully!");
      await fetchPosts(1, false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to create post");
    } finally {
      setCreating(false);
    }
  };

  const handleLike = async (postId) => {
    try {
      const post = posts.find((p) => p._id === postId);
      if (!post) return;

      const isLiked = post.likes.some(
        (id) => id.toString() === currentUserId
      );

      if (isLiked) {
        await api.delete(`/member/community/${postId}/like`);
      } else {
        await api.post(`/member/community/${postId}/like`);
      }

      await fetchPosts(1, false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update like");
    }
  };

  const handleAddComment = async (postId) => {
    const commentText = commentInputs[postId]?.trim();
    if (!commentText) return;

    try {
      setCommentLoading((prev) => ({ ...prev, [postId]: true }));
      setError("");

      await api.post(`/member/community/${postId}/comments`, {
        content: commentText,
      });

      setCommentInputs((prev) => ({ ...prev, [postId]: "" }));
      await fetchPosts(1, false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to add comment");
    } finally {
      setCommentLoading((prev) => ({ ...prev, [postId]: false }));
    }
  };

  const handleUpdatePost = async (postId) => {
    if (!editContent.trim()) {
      setError("Post content cannot be empty");
      return;
    }

    try {
      setError("");
      await api.put(`/member/community/${postId}`, {
        content: editContent.trim(),
      });

      setEditingPostId(null);
      setEditContent("");
      await fetchPosts(1, false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to update post");
    }
  };

  const executeConfirmedDelete = async () => {
    if (!confirmDelete) return;
    try {
      setError("");
      if (confirmDelete.type === "post") {
        await api.delete(`/member/community/${confirmDelete.postId}`);
        setMessage("Post deleted.");
      } else {
        await api.delete(
          `/member/community/${confirmDelete.postId}/comments/${confirmDelete.commentId}`
        );
        setMessage("Comment deleted.");
      }
      setConfirmDelete(null);
      await fetchPosts(1, false);
    } catch (err) {
      setError(err.response?.data?.message || "Failed to delete item");
    }
  };

  const handleReportSubmit = async (e) => {
    e.preventDefault();
    if (!reportTarget) return;

    try {
      setSubmittingReport(true);
      setError("");
      await api.post("/member/community/reports", {
        targetType: reportTarget.targetType,
        targetId: reportTarget.targetId,
        reason: reportReason,
        description: reportDescription.trim(),
      });

      setMessage("Report submitted successfully");
      setReportTarget(null);
      setReportReason("spam");
      setReportDescription("");
    } catch (err) {
      setError(err.response?.data?.message || "Failed to submit report");
    } finally {
      setSubmittingReport(false);
    }
  };

  if (loading) {
    return (
      <div className="comm-page">
        <div className="comm-empty-card">Loading community posts...</div>
      </div>
    );
  }

  return (
    <div className="comm-page">
      {/* Header */}
      <header className="comm-header">
        <div>
          <h1 className="comm-title">Community Feed</h1>
          <p className="comm-subtitle">
            Share learning tips, ask questions, and connect with peers.
          </p>
        </div>

        <div className="comm-header-right">
          <button
            type="button"
            className="comm-refresh-btn"
            onClick={() => setRefreshTick((t) => t + 1)}
          >
            <LuRefreshCw size={14} />
            <span>Refresh Feed</span>
          </button>
        </div>
      </header>

      {error && (
        <div role="alert" className="comm-alert comm-alert--error">
          {error}
        </div>
      )}
      {message && (
        <div role="status" className="comm-alert comm-alert--success">
          {message}
        </div>
      )}

      {/* Post Composer */}
      <form onSubmit={handleCreatePost} className="comm-composer-card">
        <div className="comm-composer-top">
          <span className="comm-avatar">
            {user?.profilePicture ? (
              <img src={user.profilePicture} alt={user.name || "Member"} />
            ) : (
              getInitials(user?.name)
            )}
          </span>
          <textarea
            className="comm-composer-textarea"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Share a skill tip, resource, or question with the SkillSwap community..."
            maxLength={5000}
            rows={3}
          />
        </div>

        <div className="comm-composer-footer">
          <span className="comm-char-hint">
            {content.length}/5000 characters
          </span>
          <button
            type="submit"
            className="comm-post-btn"
            disabled={creating || !content.trim()}
          >
            <span>{creating ? "Posting..." : "Post"}</span>
            <LuSend size={14} />
          </button>
        </div>
      </form>

      {/* Feed List */}
      {posts.length === 0 ? (
        <div className="comm-empty-card">
          No posts available yet. Be the first to share something with the
          community!
        </div>
      ) : (
        posts.map((post) => {
          const isOwnPost = post.author?._id === currentUserId;
          const isLiked = post.likes?.some(
            (id) => id.toString() === currentUserId
          );

          return (
            <article key={post._id} className="comm-post-card">
              <div className="comm-post-head">
                <div className="comm-author-row">
                  <span className="comm-avatar">
                    {post.author?.profilePicture ? (
                      <img
                        src={post.author.profilePicture}
                        alt={post.author.name || "Member"}
                      />
                    ) : (
                      getInitials(post.author?.name)
                    )}
                  </span>
                  <div>
                    <div className="comm-author-name-line">
                      <h3 className="comm-author-name">
                        {post.author?.name || "Unknown member"}
                      </h3>
                      {isOwnPost && (
                        <span className="comm-author-badge">Author</span>
                      )}
                    </div>
                    <div className="comm-author-meta">
                      @{post.author?.username || "member"} ·{" "}
                      {formatRelativeTime(post.createdAt)}
                    </div>
                  </div>
                </div>

                <div className="comm-post-actions">
                  {isOwnPost ? (
                    <>
                      <button
                        type="button"
                        className="comm-icon-btn"
                        onClick={() => {
                          setEditingPostId(post._id);
                          setEditContent(post.content);
                        }}
                      >
                        <LuPencil size={13} />
                        <span>Edit</span>
                      </button>
                      <button
                        type="button"
                        className="comm-icon-btn comm-icon-btn--danger"
                        onClick={() =>
                          setConfirmDelete({ type: "post", postId: post._id })
                        }
                      >
                        <LuTrash2 size={13} />
                        <span>Delete</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        className="comm-icon-btn"
                        onClick={() =>
                          setReportTarget({
                            targetType: "post",
                            targetId: post._id,
                            label: "Report Post",
                          })
                        }
                      >
                        <LuFlag size={13} />
                        <span>Report Post</span>
                      </button>
                      <button
                        type="button"
                        className="comm-icon-btn"
                        onClick={() =>
                          setReportTarget({
                            targetType: "user",
                            targetId: post.author._id,
                            label: "Report Member",
                          })
                        }
                      >
                        <LuFlag size={13} />
                        <span>Report Member</span>
                      </button>
                    </>
                  )}
                </div>
              </div>

              {editingPostId === post._id ? (
                <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
                  <textarea
                    className="comm-composer-textarea"
                    value={editContent}
                    onChange={(e) => setEditContent(e.target.value)}
                    maxLength={5000}
                    rows={3}
                  />
                  <div style={{ display: "flex", gap: 8 }}>
                    <button
                      type="button"
                      className="comm-post-btn"
                      onClick={() => handleUpdatePost(post._id)}
                    >
                      Save Changes
                    </button>
                    <button
                      type="button"
                      className="comm-icon-btn"
                      onClick={() => {
                        setEditingPostId(null);
                        setEditContent("");
                      }}
                    >
                      Cancel
                    </button>
                  </div>
                </div>
              ) : (
                <p className="comm-post-body">{post.content}</p>
              )}

              <div className="comm-engagement-bar">
                <div className="comm-engagement-left">
                  <button
                    type="button"
                    className={`comm-like-btn ${isLiked ? "liked" : ""}`}
                    onClick={() => handleLike(post._id)}
                  >
                    <LuHeart size={14} />
                    <span>{post.likes?.length || 0} Likes</span>
                  </button>

                  <span className="comm-comment-stat">
                    <LuMessageSquare size={14} />
                    <span>{post.comments?.length || 0} Comments</span>
                  </span>
                </div>
              </div>

              {/* Discussion Thread */}
              <div className="comm-thread-box">
                <div className="comm-thread-head">
                  Discussion Thread ({post.comments?.length || 0})
                </div>

                {post.comments?.map((comment) => {
                  const isOwnComment = comment.user?._id === currentUserId;
                  return (
                    <div key={comment._id} className="comm-comment-item">
                      <span className="comm-avatar comm-avatar--amber comm-avatar--sm">
                        {comment.user?.profilePicture ? (
                          <img
                            src={comment.user.profilePicture}
                            alt={comment.user.name || "Member"}
                          />
                        ) : (
                          getInitials(comment.user?.name)
                        )}
                      </span>
                      <div className="comm-comment-body">
                        <div className="comm-comment-top">
                          <div>
                            <span className="comm-comment-author">
                              {comment.user?.name || "Unknown member"}
                            </span>
                            <span className="comm-comment-meta">
                              @{comment.user?.username || "member"} ·{" "}
                              {formatRelativeTime(comment.createdAt)}
                            </span>
                          </div>

                          {isOwnComment ? (
                            <button
                              type="button"
                              className="comm-comment-action"
                              onClick={() =>
                                setConfirmDelete({
                                  type: "comment",
                                  postId: post._id,
                                  commentId: comment._id,
                                })
                              }
                            >
                              Delete
                            </button>
                          ) : (
                            <button
                              type="button"
                              className="comm-comment-action"
                              onClick={() =>
                                setReportTarget({
                                  targetType: "comment",
                                  targetId: comment._id,
                                  label: "Report Comment",
                                })
                              }
                            >
                              Report
                            </button>
                          )}
                        </div>
                        <p className="comm-comment-text">{comment.content}</p>
                      </div>
                    </div>
                  );
                })}

                <form
                  className="comm-comment-form"
                  onSubmit={(e) => {
                    e.preventDefault();
                    handleAddComment(post._id);
                  }}
                >
                  <span className="comm-avatar comm-avatar--slate comm-avatar--sm">
                    {user?.profilePicture ? (
                      <img
                        src={user.profilePicture}
                        alt={user.name || "Member"}
                      />
                    ) : (
                      getInitials(user?.name)
                    )}
                  </span>
                  <input
                    type="text"
                    className="comm-comment-input"
                    value={commentInputs[post._id] || ""}
                    onChange={(e) =>
                      setCommentInputs((prev) => ({
                        ...prev,
                        [post._id]: e.target.value,
                      }))
                    }
                    placeholder="Write a comment..."
                    maxLength={1000}
                  />
                  <button
                    type="submit"
                    className="comm-comment-send"
                    disabled={
                      commentLoading[post._id] ||
                      !commentInputs[post._id]?.trim()
                    }
                  >
                    {commentLoading[post._id] ? "Posting..." : "Send"}
                  </button>
                </form>
              </div>
            </article>
          );
        })
      )}

      {hasMore && posts.length > 0 && (
        <button
          type="button"
          className="comm-load-more"
          onClick={() => fetchPosts(page + 1, true)}
          disabled={loadingMore}
        >
          {loadingMore ? "Loading..." : "Load More"}
        </button>
      )}

      {/* Delete Confirmation Modal */}
      {confirmDelete && (
        <div
          className="comm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setConfirmDelete(null)}
        >
          <div
            className="comm-modal-card"
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="comm-modal-title">
              Delete {confirmDelete.type === "post" ? "Post" : "Comment"}?
            </h3>
            <p className="comm-modal-text">
              This action cannot be undone.
            </p>
            <div className="comm-modal-actions">
              <button
                type="button"
                className="comm-icon-btn"
                onClick={() => setConfirmDelete(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="comm-icon-btn comm-icon-btn--danger"
                onClick={executeConfirmedDelete}
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Report Modal */}
      {reportTarget && (
        <div
          className="comm-modal-backdrop"
          role="dialog"
          aria-modal="true"
          onClick={() => setReportTarget(null)}
        >
          <form
            className="comm-modal-card"
            onSubmit={handleReportSubmit}
            onClick={(e) => e.stopPropagation()}
          >
            <h3 className="comm-modal-title">{reportTarget.label}</h3>
            <label style={{ fontSize: 13, fontWeight: 700 }}>
              Reason
              <select
                className="comm-comment-input"
                style={{ width: "100%", marginTop: 6 }}
                value={reportReason}
                onChange={(e) => setReportReason(e.target.value)}
              >
                {REPORT_REASONS.map((r) => (
                  <option key={r.value} value={r.value}>
                    {r.label}
                  </option>
                ))}
              </select>
            </label>
            <label style={{ fontSize: 13, fontWeight: 700 }}>
              Additional details (optional)
              <textarea
                className="comm-composer-textarea"
                style={{ width: "100%", marginTop: 6, minHeight: 76 }}
                value={reportDescription}
                onChange={(e) => setReportDescription(e.target.value)}
                placeholder="Describe the issue..."
              />
            </label>
            <div className="comm-modal-actions">
              <button
                type="button"
                className="comm-icon-btn"
                onClick={() => setReportTarget(null)}
                disabled={submittingReport}
              >
                Cancel
              </button>
              <button
                type="submit"
                className="comm-post-btn"
                disabled={submittingReport}
              >
                {submittingReport ? "Submitting..." : "Submit Report"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

export default CommunityPage;
