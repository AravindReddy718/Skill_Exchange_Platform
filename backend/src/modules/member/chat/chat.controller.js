import {
  getMyConversations,
  getConversationById,
  sendMessage,
} from "./chat.service.js";

export const getConversations = async (req, res, next) => {
  try {
    const conversations = await getMyConversations(req.user._id);

    res.status(200).json({
      success: true,
      count: conversations.length,
      conversations,
    });
  } catch (error) {
    next(error);
  }
};

export const getConversation = async (req, res, next) => {
  try {
    const conversation = await getConversationById(
      req.params.conversationId,
      req.user._id
    );

    res.status(200).json({
      success: true,
      conversation,
    });
  } catch (error) {
    next(error);
  }
};

export const send = async (req, res, next) => {
  try {
    const message = await sendMessage(
      req.params.conversationId,
      req.user._id,
      req.body
    );

    res.status(201).json({
      success: true,
      message: "Message sent successfully",
      data: message,
    });
  } catch (error) {
    next(error);
  }
};