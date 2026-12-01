
import { useEffect, useRef, useState } from "react";
import { io } from "socket.io-client";
import api from "../../../services/api";
import { useAuth } from "../../../context/AuthContext";

const API_URL =
  import.meta.env.VITE_API_URL || "http://localhost:5001/api";

const SOCKET_URL = API_URL.replace(/\/api\/?$/, "");

function ChatPage() {
  const { user } = useAuth();

  const [conversations, setConversations] = useState([]);
  const [selectedConversation, setSelectedConversation] = useState(null);
  const [messages, setMessages] = useState([]);
  const [messageInput, setMessageInput] = useState("");

  const [loadingConversations, setLoadingConversations] = useState(true);
  const [loadingMessages, setLoadingMessages] = useState(false);
  const [sending, setSending] = useState(false);
  const [connected, setConnected] = useState(false);
  const [error, setError] = useState("");

  const socketRef = useRef(null);
  const selectedConversationRef = useRef(null);

  // Keep the selected conversation available to socket callbacks.
  useEffect(() => {
    selectedConversationRef.current = selectedConversation?._id || null;
  }, [selectedConversation?._id]);

  // Fetch conversations.
  useEffect(() => {
    const fetchConversations = async () => {
      try {
        setError("");

        const response = await api.get("/member/chat");
        const data = response.data.conversations || [];

        setConversations(data);

        if (data.length > 0) {
          setSelectedConversation(data[0]);
        }
      } catch (err) {
        setError(
          err.response?.data?.message || "Failed to load conversations"
        );
      } finally {
        setLoadingConversations(false);
      }
    };

    fetchConversations();
  }, []);

  // Fetch conversation history.
  const fetchMessages = async (conversationId) => {
    try {
      setLoadingMessages(true);
      setError("");

      const response = await api.get(`/member/chat/${conversationId}`);

      if (selectedConversationRef.current === conversationId) {
        setMessages(response.data.conversation.messages || []);
      }
    } catch (err) {
      setError(
        err.response?.data?.message || "Failed to load messages"
      );
      setMessages([]);
    } finally {
      setLoadingMessages(false);
    }
  };

  // Establish authenticated Socket.IO connection.
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token || !user?._id) return;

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

          // Recover messages that may have arrived while disconnected.
          fetchMessages(conversationId);
        });
      }
    });

    socket.on("disconnect", () => {
      setConnected(false);
    });

    socket.on("connect_error", (err) => {
      setConnected(false);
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

  // Load history and join the selected room.
  useEffect(() => {
    const conversationId = selectedConversation?._id;

    if (!conversationId) {
      setMessages([]);
      return;
    }

    setMessages([]);
    fetchMessages(conversationId);

    const socket = socketRef.current;

    if (socket?.connected) {
      socket.emit("join_conversation", conversationId, (result) => {
        if (!result?.success) {
          setError(result?.message || "Unable to join conversation");
        }
      });
    }
  }, [selectedConversation?._id]);

  // Find the other participant.
  const getOtherParticipant = (conversation) => {
    return conversation.participants?.find(
      (participant) => String(participant._id) !== String(user?._id)
    );
  };

  // Send a real-time message.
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

          return alreadyExists
            ? current
            : [...current, savedMessage];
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
    return <p>Loading conversations...</p>;
  }

  return (
    <div>
      <h1>Messages</h1>

      <p>
        Status: {connected ? "Connected" : "Disconnected"}
      </p>

      {error && <p role="alert">{error}</p>}

      {conversations.length === 0 ? (
        <p>
          No conversations available. Conversations are created
          when an exchange request is accepted.
        </p>
      ) : (
        <div style={{ display: "flex", gap: "24px" }}>
          <section style={{ width: "30%" }}>
            <h2>Conversations</h2>

            {conversations.map((conversation) => {
              const otherUser = getOtherParticipant(conversation);
              const lastMessage =
                conversation.messages?.[
                  conversation.messages.length - 1
                ];

              return (
                <button
                  key={conversation._id}
                  type="button"
                  onClick={() => setSelectedConversation(conversation)}
                  style={{
                    display: "block",
                    width: "100%",
                    padding: "12px",
                    marginBottom: "8px",
                    textAlign: "left",
                    background:
                      selectedConversation?._id === conversation._id
                        ? "#e5e7eb"
                        : "white",
                  }}
                >
                  <strong>{otherUser?.name || "Unknown member"}</strong>
                  <p>{lastMessage?.content || "No messages yet"}</p>
                </button>
              );
            })}
          </section>

          <section style={{ flex: 1 }}>
            {selectedConversation && (
              <>
                <h2>
                  Chat with{" "}
                  {getOtherParticipant(selectedConversation)?.name ||
                    "Member"}
                </h2>

                <div
                  style={{
                    height: "400px",
                    overflowY: "auto",
                    border: "1px solid #ccc",
                    padding: "12px",
                  }}
                >
                  {loadingMessages ? (
                    <p>Loading messages...</p>
                  ) : messages.length === 0 ? (
                    <p>No messages yet. Start the conversation!</p>
                  ) : (
                    messages.map((message) => {
                      const isOwnMessage =
                        String(message.sender?._id) === String(user?._id);

                      return (
                        <div
                          key={message._id}
                          style={{
                            marginBottom: "16px",
                            textAlign: isOwnMessage ? "right" : "left",
                          }}
                        >
                          <strong>
                            {isOwnMessage
                              ? "You"
                              : message.sender?.name || "Member"}
                          </strong>

                          <p>{message.content}</p>

                          <small>
                            {message.createdAt
                              ? new Date(message.createdAt).toLocaleString()
                              : ""}
                          </small>
                        </div>
                      );
                    })
                  )}
                </div>

                <form onSubmit={handleSendMessage}>
                  <input
                    type="text"
                    value={messageInput}
                    onChange={(e) => setMessageInput(e.target.value)}
                    placeholder="Type your message..."
                    maxLength={2000}
                    disabled={sending || loadingMessages || !connected}
                    required
                  />

                  <button
                    type="submit"
                    disabled={
                      sending ||
                      loadingMessages ||
                      !connected ||
                      !messageInput.trim()
                    }
                  >
                    {sending ? "Sending..." : "Send"}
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
