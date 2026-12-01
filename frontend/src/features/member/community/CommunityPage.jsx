
import { useEffect, useState } from "react";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";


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

  const fetchPosts = async (pageNumber = 1, append = false) => {
        try {
            if (append) {
            setLoadingMore(true);
            } else {
            setLoading(true);
            setError("");
            }

            const response = await api.get(
            `/member/community?page=${pageNumber}&limit=10`
            );

            const newPosts = response.data.posts;
            const pagination = response.data.pagination;

            setPosts((prev) =>
            append ? [...prev, ...newPosts] : newPosts
            );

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

  const handleCreatePost = async (e) => {
    e.preventDefault();

    if (!content.trim()) {
        setMessage("Post content cannot be empty");
        return;
    }

    try {
        setCreating(true);
        setMessage("");

        await api.post("/member/community", {
        content: content.trim(),
        });

        setContent("");
        setMessage("Post created successfully!");

        await fetchPosts();
    } catch (err) {
        setMessage(
        err.response?.data?.message || "Failed to create post"
        );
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

        await fetchPosts();
    } catch (err) {
        setError(
        err.response?.data?.message || "Failed to update like"
        );
    }
   };

   const handleAddComment = async (postId) => {
        const content = commentInputs[postId]?.trim();

        if (!content) return;

        try {
            setCommentLoading((prev) => ({
            ...prev,
            [postId]: true,
            }));

            setError("");

            await api.post(`/member/community/${postId}/comments`, {
            content,
            });

            setCommentInputs((prev) => ({
            ...prev,
            [postId]: "",
            }));

            await fetchPosts();
        } catch (err) {
            setError(
            err.response?.data?.message || "Failed to add comment"
            );
        } finally {
            setCommentLoading((prev) => ({
            ...prev,
            [postId]: false,
            }));
        }
    };

    const handleDeleteComment = async (postId, commentId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this comment?"
        );

        if (!confirmed) return;

        try {
            setError("");

            await api.delete(
            `/member/community/${postId}/comments/${commentId}`
            );

            await fetchPosts();
        } catch (err) {
            setError(
            err.response?.data?.message || "Failed to delete comment"
            );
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

            await fetchPosts();
        } catch (err) {
            setError(
            err.response?.data?.message || "Failed to update post"
            );
        }
    };

    const handleDeletePost = async (postId) => {
        const confirmed = window.confirm(
            "Are you sure you want to delete this post?"
        );

        if (!confirmed) return;

        try {
            setError("");

            await api.delete(`/member/community/${postId}`);

            await fetchPosts();
        } catch (err) {
            setError(
            err.response?.data?.message || "Failed to delete post"
            );
        }
    };

    const handleReport = async (targetType, targetId) => {
        const reason = window.prompt(
            "Enter reason: harassment, spam, inappropriate_content, misinformation, other"
        );

        if (!reason) return;

        const validReasons = [
            "harassment",
            "spam",
            "inappropriate_content",
            "misinformation",
            "other",
        ];

        if (!validReasons.includes(reason.trim())) {
            setError("Invalid report reason");
            return;
        }

        const description = window.prompt(
            "Provide additional details (optional):"
        ) || "";

        try {
            setError("");

            await api.post("/member/community/reports", {
            targetType,
            targetId,
            reason: reason.trim(),
            description,
            });

            setMessage("Report submitted successfully");
        } catch (err) {
            setError(
            err.response?.data?.message || "Failed to submit report"
            );
        }
    };

  useEffect(() => {
    fetchPosts();
  }, []);

  if (loading) {
    return <p>Loading community posts...</p>;
  }

  if (error) {
    return <p>{error}</p>;
  }


return (
  <div>
    <h1>Community</h1>
    <p>Share knowledge and interact with other members.</p>

    {/* Create Post */}
    <form onSubmit={handleCreatePost}>
      <textarea
        value={content}
        onChange={(e) => setContent(e.target.value)}
        placeholder="What would you like to share with the community?"
        maxLength={5000}
        rows={4}
      />

      <p>{content.length}/5000 characters</p>

      <button type="submit" disabled={creating}>
        {creating ? "Posting..." : "Create Post"}
      </button>
    </form>

    {message && <p>{message}</p>}
    {error && <p>{error}</p>}

    <button onClick={fetchPosts}>Refresh Feed</button>

    {posts.length === 0 ? (
      <p>No posts available yet.</p>
    ) : (
      posts.map((post) => (
        <div key={post._id}>
          <hr />

          {/* Author and Post Actions */}
          <h3>{post.author?.name || "Unknown member"}</h3>
          <p>@{post.author?.username}</p>

          {post.author?._id === currentUserId ? (
            <div>
              <button
                onClick={() => {
                  setEditingPostId(post._id);
                  setEditContent(post.content);
                }}
              >
                Edit
              </button>

              <button onClick={() => handleDeletePost(post._id)}>
                Delete Post
              </button>
            </div>
          ) : (
            <button
              onClick={() => handleReport("user", post.author._id)}
            >
              Report Member
            </button>
          )}

          {/* Edit Post / Display Content */}
          {editingPostId === post._id ? (
            <div>
              <textarea
                value={editContent}
                onChange={(e) => setEditContent(e.target.value)}
                maxLength={5000}
                rows={4}
              />

              <button onClick={() => handleUpdatePost(post._id)}>
                Save Changes
              </button>

              <button
                onClick={() => {
                  setEditingPostId(null);
                  setEditContent("");
                }}
              >
                Cancel
              </button>
            </div>
          ) : (
            <p>{post.content}</p>
          )}

          <small>
            {new Date(post.createdAt).toLocaleString()}
          </small>

          {/* Report Post */}
          {post.author?._id !== currentUserId && (
            <button onClick={() => handleReport("post", post._id)}>
              Report Post
            </button>
          )}

          {/* Like / Unlike */}
          <div>
            <button onClick={() => handleLike(post._id)}>
              {post.likes?.some(
                (id) => id.toString() === currentUserId
              )
                ? "Unlike"
                : "Like"}
            </button>

            <span>
              {" "}Likes: {post.likes?.length || 0} |
              Comments: {post.comments?.length || 0}
            </span>
          </div>

          {/* Comments Section */}
          <div>
            <h4>Comments ({post.comments?.length || 0})</h4>

            {post.comments?.map((comment) => (
              <div key={comment._id}>
                <p>
                  <strong>
                    {comment.user?.name || "Unknown member"}
                  </strong>
                  {" — "}
                  {comment.content}
                </p>

                <small>
                  {new Date(comment.createdAt).toLocaleString()}
                </small>

                {comment.user?._id === currentUserId ? (
                  <button
                    onClick={() =>
                      handleDeleteComment(post._id, comment._id)
                    }
                  >
                    Delete
                  </button>
                ) : (
                  <button
                    onClick={() =>
                      handleReport("comment", comment._id)
                    }
                  >
                    Report Comment
                  </button>
                )}
              </div>
            ))}

            {/* Add Comment */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                handleAddComment(post._id);
              }}
            >
              <input
                type="text"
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
                disabled={
                  commentLoading[post._id] ||
                  !commentInputs[post._id]?.trim()
                }
              >
                {commentLoading[post._id] ? "Posting..." : "Comment"}
              </button>
            </form>
          </div>
        </div>
      ))
    )}
    {hasMore && posts.length > 0 && (
        <button
            onClick={() => fetchPosts(page + 1, true)}
            disabled={loadingMore}
        >
            {loadingMore ? "Loading..." : "Load More"}
        </button>
    )}

  </div>
);

}

export default CommunityPage;
