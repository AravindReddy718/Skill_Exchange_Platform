
import dotenv from "dotenv";
import http from "http";
import { Server } from "socket.io";
import socketAuthMiddleware from "./middleware/socketAuthMiddleware.js";
import mongoose from "mongoose";
import Conversation from "./models/Conversation.js";
import app from "./app.js";
import connectDB from "./config/db.js";
import { sendMessage } from "./modules/member/chat/chat.service.js";
dotenv.config();

const PORT = process.env.PORT || 5001;

const httpServer = http.createServer(app);

export const io = new Server(httpServer, {
  cors: {
    origin: process.env.CLIENT_URL || "http://localhost:5173",
    methods: ["GET", "POST"],
    credentials: true,
  },
});

io.use(socketAuthMiddleware);
io.on("connection", (socket) => {
  console.log(`Member connected: ${socket.user._id}`);

  socket.on("join_conversation", async (conversationId, callback) => {
    try {
      if (!mongoose.isValidObjectId(conversationId)) {
        throw new Error("Invalid conversation ID.");
      }

      const conversation = await Conversation.findOne({
        _id: conversationId,
        participants: socket.user._id,
      }).populate("exchangeRequest", "status");

      if (!conversation) {
        throw new Error("Conversation not found or access denied.");
      }

      if (conversation.exchangeRequest?.status !== "accepted") {
        throw new Error("Chat is available only for accepted exchanges.");
      }

      socket.join(conversationId);

      callback?.({
        success: true,
        message: "Joined conversation successfully.",
      });
    } catch (error) {
      callback?.({
        success: false,
        message: error.message,
      });
    }
  });

  socket.on("send_message", async (data, callback) => {
    try {
      const { conversationId, content, messageType } = data;

      // Persist message and validate conversation access
      const message = await sendMessage(
        conversationId,
        socket.user._id,
        { content, messageType }
      );

      // Notify other members in this conversation
      socket.to(conversationId).emit("new_message", {
        conversationId,
        message,
      });

      // Confirm successful delivery to sender
      callback?.({
        success: true,
        message,
      });
    } catch (error) {
      callback?.({
        success: false,
        message: error.message,
      });
    }
});

  socket.on("disconnect", () => {
    console.log(`Member disconnected: ${socket.user._id}`);
  });
});

const startServer = async () => {
  await connectDB();

  httpServer.listen(PORT, () => {
    console.log(`Server running on port ${PORT}`);
    console.log("Socket.IO server initialized");
  });
};

startServer();
