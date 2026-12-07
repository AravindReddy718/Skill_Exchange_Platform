import { useEffect, useMemo, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  LuArrowLeft,
  LuArrowLeftRight,
  LuCalendar,
  LuSearch,
  LuSend,
} from "react-icons/lu";
import { io } from "socket.io-client";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";
import {
  getSessionExpiresAt,
  getStoredToken,
  isSessionExpired,
  notifySessionExpired,
} from "../../../utils/session";
import "./ChatPage.css";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001/api";

const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

function getInitials(name = "") {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return (parts[0] || "M").slice(0, 2).toUpperCase();
}

function formatMessageTime(dateValue) {
  if (!dateValue) return "";
  const d = new Date(dateValue);
  if (Number.isNaN(d.getTime())) return "";
  return d.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" });
}

function ChatPage() {
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [mobileView, setMobileView] = useState("list");

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const selectedConversationRef = useRef(null);
  const messagesEndRef = useRef(null);

  useEffect(() => {
    selectedConversationRef.current = selectedConversation?._id || null;
  }, [selectedConversation?._id]);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages.length]);

  useEffect(() => {
    let cancelled = false;

    const fetchConversations = async () => {
      try {
        setError("");
        const response = await api.get("/member/chat");
        if (cancelled) return;

        const data = response.data.conversations || [];
        setConversations(data);

        if (data.length > 0) {
          setSelectedConversation(data[0]);
        }
      } catch (err) {
        if (!cancelled) {
          setError(
            err.response?.data?.message || "Failed to load conversations"
          );
        }
      } finally {
        if (!cancelled) {
          setLoadingConversations(false);
        }
      }
    };

    fetchConversations();
    return () => {
      cancelled = true;
    };
  }, []);

  const fetchMessages = async (conversationId) => {
    try {
      setLoadingMessages(true);
      setError("");

      const response = await api.get(`/member/chat/${conversationId}`);
      if (selectedConversationRef.current === conversationId) {
        setMessages(response.data.conversation.messages || []);
      }
    } catch (err) {
      setError(err.response?.data?.message || "Failed to load messages");
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  };

  useEffect(() => {
    const token = getStoredToken();
    if (!token || !user?._id) return undefined;
    if (isSessionExpired(token)) {
      notifySessionExpired({ markExpired: getSessionExpiresAt(token) !== null });
      return undefined;
    }

    const socket = io(SOCKET_URL, {
      auth: { token },
      reconnection: true,
    });

    socketRef.current = socket;

    socket.on("connect", () => {
      setConnected(true);
      const conversationId = selectedConversationRef.current;

      if (conversationId) {
        socket.emit("join_conversation", conversationId, (result) => {
          if (!result?.success) {
            setError(result?.message || "Unable to join conversation");
            return;
          }
          fetchMessages(conversationId);
        });
      }
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", (err) => {
      setConnected(false);
      if (
        err.message === "Invalid or expired token." ||
        err.message === "Authentication required." ||
        err.message === "Invalid token payload."
      ) {
        notifySessionExpired();
        return;
      }
      setError(err.message || "Chat connection failed");
    });

    socket.on("new_message", ({ conversationId, message }) => {
      if (selectedConversationRef.current !== conversationId) return;

      setMessages((current) => {
        const alreadyExists = current.some(
          (item) => String(item._id) === String(message._id)
        );
        return alreadyExists ? current : [...current, message];
      });

      setConversations((current) =>
        current.map((conversation) =>
          conversation._id === conversationId
            ? {
                ...conversation,
                messages: [...(conversation.messages || []), message],
              }
            : conversation
        )
      );
    });

    return () => {
      socket.disconnect();
      socketRef.current = null;
    };
  }, [user?._id]);

  useEffect(() => {
    const conversationId = selectedConversation?._id;
    let cancelled = false;

    async function loadSelectedMessages() {
      if (!conversationId) {
        setMessages([]);
        return;
      }

      try {
        setLoadingMessages(true);
        setError("");
        const response = await api.get(`/member/chat/${conversationId}`);
        if (!cancelled && selectedConversationRef.current === conversationId) {
          setMessages(response.data.conversation.messages || []);
        }
      } catch (err) {
        if (!cancelled) {
          setError(err.response?.data?.message || "Failed to load messages");
          setMessages([]);
        }
      } finally {
        if (!cancelled) {
          setLoadingMessages(false);
        }
      }

      const socket = socketRef.current;
      if (socket?.connected) {
        socket.emit("join_conversation", conversationId, (result) => {
          if (!result?.success) {
            setError(result?.message || "Unable to join conversation");
          }
        });
      }
    }

    loadSelectedMessages();
    return () => {
      cancelled = true;
    };
  }, [selectedConversation?._id]);

  const getOtherParticipant = (conversation) =>
    conversation.participants?.find(
      (participant) => String(participant._id) !== String(user?._id)
    );

  const filteredConversations = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return conversations;
    return conversations.filter((conv) => {
      const other = conv.participants?.find(
        (p) => String(p._id) !== String(user?._id)
      );
      const last = conv.messages?.[conv.messages.length - 1]?.content || "";
      return (
        (other?.name || "").toLowerCase().includes(q) ||
        (other?.username || "").toLowerCase().includes(q) ||
        last.toLowerCase().includes(q)
      );
    });
  }, [conversations, searchQuery, user?._id]);

  const handleSendMessage = (e) => {
    e.preventDefault();

    const content = messageInput.trim();
    const conversationId = selectedConversation?._id;
    const socket = socketRef.current;

    if (!content || !conversationId || sending) return;

    if (!socket?.connected) {
      setError("Chat is disconnected. Please wait for reconnection.");
      return;
    }

    setSending(true);
    setError("");

    socket.emit(
      "send_message",
      {
        conversationId,
        content,
        messageType: "text",
      },
      (result) => {
        setSending(false);

        if (!result?.success) {
          setError(result?.message || "Failed to send message");
          return;
        }

        const savedMessage = result.message;

        setMessages((current) => {
          const alreadyExists = current.some(
            (item) => String(item._id) === String(savedMessage._id)
          );
          return alreadyExists ? current : [...current, savedMessage];
        });

        setConversations((current) =>
          current.map((conversation) =>
            conversation._id === conversationId
              ? {
                  ...conversation,
                  messages: [
                    ...(conversation.messages || []),
                    savedMessage,
                  ],
                }
              : conversation
          )
        );

        setMessageInput("");
      }
    );
  };

  if (loadingConversations) {
    return (
      <div className="chat-page">
        <div className="chat-empty-state">Loading conversations...</div>
      </div>
    );
  }

  const activeOther = selectedConversation
    ? getOtherParticipant(selectedConversation)
    : null;

  return (
    <div className="chat-page">
      <div className="chat-topbar">
        <div className="chat-breadcrumb">
          <LuArrowLeftRight size={14} />
          <span>Exchanges</span>
          <span>/</span>
          <strong>Direct Dialogue</strong>
        </div>

        <span className="chat-sync-status">
          <span
            className={`chat-sync-dot ${
              connected ? "chat-sync-dot--online" : ""
            }`}
          />
          {connected ? "WebSocket Synced" : "Disconnected"}
        </span>
      </div>

      {error && (
        <div role="alert" className="chat-alert">
          {error}
        </div>
      )}

      {conversations.length === 0 ? (
        <div className="chat-empty-state">
          No conversations available. Conversations are created when an exchange
          request is accepted.
        </div>
      ) : (
        <div
          className={`chat-shell ${
            mobileView === "thread"
              ? "chat-shell--mobile-thread"
              : "chat-shell--mobile-list"
          }`}
        >
          {/* Left Conversations Sidebar */}
          <aside className="chat-sidebar" aria-label="Conversations">
            <div className="chat-sidebar-head">
              <div className="chat-sidebar-title-row">
                <span className="chat-sidebar-title">
                  Messages
                  <span className="chat-count-badge">
                    {conversations.length}
                  </span>
                </span>
                <span
                  className={`chat-conn-pill ${
                    connected ? "chat-conn-pill--online" : ""
                  }`}
                >
                  {connected ? "Connected" : "Offline"}
                </span>
              </div>

              <div className="chat-search-wrap">
                <LuSearch size={14} className="chat-search-icon" />
                <input
                  type="search"
                  className="chat-search-input"
                  placeholder="Search conversations..."
                  aria-label="Search conversations"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>
            </div>

            <div className="chat-conv-list">
              {filteredConversations.length === 0 ? (
                <div className="chat-empty-thread" style={{ padding: 20 }}>
                  No matching conversations.
                </div>
              ) : (
                filteredConversations.map((conversation) => {
                  const otherUser = getOtherParticipant(conversation);
                  const lastMessage =
                    conversation.messages?.[conversation.messages.length - 1];
                  const isActive =
                    selectedConversation?._id === conversation._id;

                  return (
                    <button
                      key={conversation._id}
                      type="button"
                      className={`chat-conv-item ${isActive ? "active" : ""}`}
                      onClick={() => {
                        setSelectedConversation(conversation);
                        setMobileView("thread");
                      }}
                    >
                      <span className="chat-avatar">
                        {otherUser?.profilePicture ? (
                          <img
                            src={otherUser.profilePicture}
                            alt={otherUser.name || "Member"}
                          />
                        ) : (
                          getInitials(otherUser?.name)
                        )}
                      </span>
                      <div className="chat-conv-body">
                        <div className="chat-conv-top">
                          <span className="chat-conv-name">
                            {otherUser?.name || "Unknown member"}
                          </span>
                          <span className="chat-conv-time">
                            {formatMessageTime(lastMessage?.createdAt)}
                          </span>
                        </div>
                        <p className="chat-conv-preview">
                          {lastMessage?.content || "No messages yet"}
                        </p>
                      </div>
                    </button>
                  );
                })
              )}
            </div>
          </aside>

          {/* Right Message Thread */}
          <section className="chat-thread" aria-label="Message thread">
            {selectedConversation && (
              <>
                <div className="chat-thread-head">
                  <div className="chat-thread-peer">
                    <button
                      type="button"
                      className="chat-back-btn"
                      onClick={() => setMobileView("list")}
                      aria-label="Back to conversations"
                    >
                      <LuArrowLeft size={16} />
                      <span>Chats</span>
                    </button>
                    <span className="chat-avatar chat-avatar--teal">
                      {activeOther?.profilePicture ? (
                        <img
                          src={activeOther.profilePicture}
                          alt={activeOther.name || "Member"}
                        />
                      ) : (
                        getInitials(activeOther?.name)
                      )}
                    </span>
                    <div className="chat-thread-peer-meta">
                      <h2 className="chat-thread-name">
                        {activeOther?.name || "Member"}
                      </h2>
                      <span className="chat-thread-handle">
                        @{activeOther?.username || "member"}
                      </span>
                    </div>
                  </div>

                  <Link to="/member/calendar" className="chat-schedule-link">
                    <LuCalendar size={14} />
                    <span>Schedule Session</span>
                  </Link>
                </div>

                <div className="chat-messages-scroll">
                  {loadingMessages ? (
                    <p className="chat-empty-thread">Loading messages...</p>
                  ) : messages.length === 0 ? (
                    <p className="chat-empty-thread">
                      No messages yet. Start the conversation!
                    </p>
                  ) : (
                    messages.map((message) => {
                      const isOwnMessage =
                        String(message.sender?._id) === String(user?._id);

                      return (
                        <div
                          key={message._id}
                          className={`chat-msg-row ${
                            isOwnMessage ? "chat-msg-row--own" : ""
                          }`}
                        >
                          {!isOwnMessage && (
                            <span
                              className="chat-avatar chat-avatar--teal"
                              style={{ width: 30, height: 30, fontSize: 11 }}
                            >
                              {getInitials(message.sender?.name)}
                            </span>
                          )}

                          <div className="chat-msg-bubble">
                            <p className="chat-msg-text">{message.content}</p>
                            <div className="chat-msg-meta">
                              {formatMessageTime(message.createdAt)}
                              {isOwnMessage ? " · Delivered" : ""}
                            </div>
                          </div>
                        </div>
                      );
                    })
                  )}
                  <div ref={messagesEndRef} />
                </div>

                <form onSubmit={handleSendMessage} className="chat-composer">
                  <input
                    type="text"
                    className="chat-composer-input"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type your message..."
                    maxLength={2000}
                    disabled={sending || loadingMessages || !connected}
                    required
                  />

                  <button
                    type="submit"
                    className="chat-send-btn"
                    disabled={
                      sending ||
                      loadingMessages ||
                      !connected ||
                      !messageInput.trim()
                    }
                  >
                    <span>{sending ? "Sending..." : "Send"}</span>
                    <LuSend size={14} />
                  </button>
                </form>
              </>
            )}
          </section>
        </div>
      )}
    </div>
  );
}

export default ChatPage;
