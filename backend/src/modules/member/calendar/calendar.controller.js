
import {
  createSession,
  getMySessions,
  getSessionById,
  updateSession,
  cancelSession,
  completeSession,
} from "./calendar.service.js";

export const scheduleSession = async (req, res, next) => {
  try {
    const session = await createSession(req.user._id, req.body);

    res.status(201).json({
      success: true,
      message: "Session scheduled successfully",
      session,
    });
  } catch (error) {
    next(error);
  }
};

export const getSessions = async (req, res, next) => {
  try {
    const sessions = await getMySessions(
      req.user._id,
      req.query.status
    );

    res.status(200).json({
      success: true,
      count: sessions.length,
      sessions,
    });
  } catch (error) {
    next(error);
  }
};

export const getSession = async (req, res, next) => {
  try {
    const session = await getSessionById(
      req.params.sessionId,
      req.user._id
    );

    res.status(200).json({
      success: true,
      session,
    });
  } catch (error) {
    next(error);
  }
};

export const editSession = async (req, res, next) => {
  try {
    const session = await updateSession(
      req.params.sessionId,
      req.user._id,
      req.body
    );

    res.status(200).json({
      success: true,
      message: "Session updated successfully",
      session,
    });
  } catch (error) {
    next(error);
  }
};

export const cancel = async (req, res, next) => {
  try {
    const session = await cancelSession(
      req.params.sessionId,
      req.user._id
    );

    res.status(200).json({
      success: true,
      message: "Session cancelled successfully",
      session,
    });
  } catch (error) {
    next(error);
  }
};

export const complete = async (req, res, next) => {
  try {
    const session = await completeSession(
      req.params.sessionId,
      req.user._id
    );

    res.status(200).json({
      success: true,
      message: "Session marked as completed",
      session,
    });
  } catch (error) {
    next(error);
  }
};
