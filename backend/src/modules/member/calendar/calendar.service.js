
import mongoose from "mongoose";
import Session from "../../../models/Session.js";
import ExchangeRequest from "../../../models/ExchangeRequest.js";

const createError = (message, statusCode = 400) => {
  const error = new Error(message);
  error.statusCode = statusCode;
  return error;
};

// Schedule a session for an accepted exchange
export const createSession = async (userId, sessionData) => {
  const {
    exchangeRequest,
    title,
    description = "",
    startTime,
    endTime,
    meetingLink = "",
  } = sessionData;

  if (!exchangeRequest || !title || !startTime || !endTime) {
    throw createError(
      "Exchange request, title, start time and end time are required"
    );
  }

  if (!mongoose.isValidObjectId(exchangeRequest)) {
    throw createError("Invalid exchange request ID");
  }

  if (typeof title !== "string" || !title.trim()) {
    throw createError("Session title is required");
  }

  const start = new Date(startTime);
  const end = new Date(endTime);

  if (
    Number.isNaN(start.getTime()) ||
    Number.isNaN(end.getTime()) ||
    end <= start
  ) {
    throw createError("Invalid session time range");
  }

  const exchange = await ExchangeRequest.findById(exchangeRequest);

  if (!exchange || exchange.status !== "accepted") {
    throw createError(
      "Sessions can only be scheduled for accepted exchanges",
      403
    );
  }

  const isParticipant =
    exchange.sender.toString() === userId.toString() ||
    exchange.receiver.toString() === userId.toString();

  if (!isParticipant) {
    throw createError("You are not part of this exchange", 403);
  }

  const otherParticipant =
    exchange.sender.toString() === userId.toString()
      ? exchange.receiver
      : exchange.sender;

  return Session.create({
    exchangeRequest: exchange._id,
    organizer: userId,
    participant: otherParticipant,
    title: title.trim(),
    description,
    startTime: start,
    endTime: end,
    meetingLink,
  });
};

// Get all sessions involving the logged-in member
export const getMySessions = async (userId, status) => {
  const filter = {
    $or: [
      { organizer: userId },
      { participant: userId },
    ],
  };

  if (status) {
    if (!["scheduled", "completed", "cancelled"].includes(status)) {
      throw createError("Invalid session status");
    }

    filter.status = status;
  }

  return Session.find(filter)
    .populate("organizer", "name username profilePicture")
    .populate("participant", "name username profilePicture")
    .populate("exchangeRequest", "status skillOffered skillRequested")
    .sort({ startTime: 1 });
};

// Get a specific session belonging to the logged-in member
export const getSessionById = async (sessionId, userId) => {
  if (!mongoose.isValidObjectId(sessionId)) {
    throw createError("Invalid session ID");
  }

  const session = await Session.findOne({
    _id: sessionId,
    $or: [
      { organizer: userId },
      { participant: userId },
    ],
  })
    .populate("organizer", "name username profilePicture")
    .populate("participant", "name username profilePicture")
    .populate("exchangeRequest", "status skillOffered skillRequested");

  if (!session) {
    throw createError("Session not found", 404);
  }

  return session;
};

// Update a scheduled session
export const updateSession = async (sessionId, userId, updateData) => {
  if (!mongoose.isValidObjectId(sessionId)) {
    throw createError("Invalid session ID");
  }

  const session = await Session.findOne({
    _id: sessionId,
    $or: [{ organizer: userId }, { participant: userId }],
  });

  if (!session) {
    throw createError("Session not found", 404);
  }

  if (session.status !== "scheduled") {
    throw createError("Only scheduled sessions can be updated");
  }

  const allowedFields = [
    "title",
    "description",
    "startTime",
    "endTime",
    "meetingLink",
  ];

  for (const field of allowedFields) {
    if (updateData[field] !== undefined) {
      session[field] = updateData[field];
    }
  }

  if (updateData.title !== undefined && !session.title.trim()) {
    throw createError("Session title is required");
  }

  if (
    Number.isNaN(new Date(session.startTime).getTime()) ||
    Number.isNaN(new Date(session.endTime).getTime()) ||
    session.endTime <= session.startTime
  ) {
    throw createError("Invalid session time range");
  }

  await session.save();

  return session;
};

// Cancel a scheduled session
export const cancelSession = async (sessionId, userId) => {
  if (!mongoose.isValidObjectId(sessionId)) {
    throw createError("Invalid session ID");
  }

  const session = await Session.findOne({
    _id: sessionId,
    $or: [{ organizer: userId }, { participant: userId }],
  });

  if (!session) {
    throw createError("Session not found", 404);
  }

  if (session.status !== "scheduled") {
    throw createError("Only scheduled sessions can be cancelled");
  }

  session.status = "cancelled";
  await session.save();

  return session;
};

// Mark a scheduled session as completed
export const completeSession = async (sessionId, userId) => {
  if (!mongoose.isValidObjectId(sessionId)) {
    throw createError("Invalid session ID");
  }

  const session = await Session.findOne({
    _id: sessionId,
    $or: [{ organizer: userId }, { participant: userId }],
  });

  if (!session) {
    throw createError("Session not found", 404);
  }

  if (session.status !== "scheduled") {
    throw createError("Only scheduled sessions can be completed");
  }

  session.status = "completed";
  await session.save();

  return session;
};