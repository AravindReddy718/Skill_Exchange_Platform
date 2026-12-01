import mongoose from "mongoose";
import Conversation from "../../../models/Conversation.js";
import ExchangeRequest from "../../../models/ExchangeRequest.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Get conversations belonging to the logged-in member
export const getMyConversations = async (userId) => {
  const conversations = await Conversation.find({
    participants: userId,
  })
    .populate("participants", "name username profilePicture")
    .populate("exchangeRequest", "status skillOffered skillRequested")
    .sort({ updatedAt: -1 });

  // Only show conversations linked to accepted exchanges
  return conversations.filter(
    (conversation) => conversation.exchangeRequest?.status === "accepted"
  );
};

// Get a conversation and its messages
export const getConversationById = async (conversationId, userId) => {
  const { conversation } = await getAuthorizedConversation(
    conversationId,
    userId
  );

  return Conversation.populate(conversation, [
    { path: "participants", select: "name username profilePicture" },
    { path: "messages.sender", select: "name username profilePicture" },
  ]);
};

// Verify participant and accepted exchange status
const getAuthorizedConversation = async (conversationId, userId) => {
  if (!mongoose.isValidObjectId(conversationId)) {
    throw createError("Invalid conversation ID");
  }

  const conversation = await Conversation.findOne({
    _id: conversationId,
    participants: userId,
  });

  if (!conversation) {
    throw createError("Conversation not found", 404);
  }

  const exchange = await ExchangeRequest.findById(
    conversation.exchangeRequest
  ).select("status");

  if (!exchange || exchange.status !== "accepted") {
    throw createError(
      "Chat is available only for accepted exchange requests",
      403
    );
  }

  return { conversation, exchange };
};

// Send a message in an accepted exchange conversation
export const sendMessage = async (
  conversationId,
  userId,
  messageData
) => {
  const { content, messageType = "text" } = messageData;

  if (typeof content !== "string" || !content.trim()) {
    throw createError("Message content is required");
  }

  if (content.length > 2000) {
    throw createError("Message cannot exceed 2000 characters");
  }

  if (!["text", "resource"].includes(messageType)) {
    throw createError("Invalid message type");
  }

  const { conversation } = await getAuthorizedConversation(
    conversationId,
    userId
  );

  conversation.messages.push({
    sender: userId,
    content: content.trim(),
    messageType,
  });

  await conversation.save();

  await conversation.populate(
    "messages.sender",
    "name username profilePicture"
  );

  return conversation.messages[conversation.messages.length - 1];
};