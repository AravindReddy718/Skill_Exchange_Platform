import jwt from "jsonwebtoken";
import User from "../models/User.js";

const socketAuthMiddleware = async (socket, next) => {
  try {
    const token = socket.handshake.auth?.token;

    if (!token) {
      return next(new Error("Authentication required."));
    }

    if (!process.env.JWT_SECRET) {
      return next(new Error("JWT_SECRET is not configured."));
    }

    const decoded = jwt.verify(token, process.env.JWT_SECRET);

    if (!decoded.id || decoded.purpose) {
      return next(new Error("Invalid token payload."));
    }

    const user = await User.findById(decoded.id).select("-password");

    if (!user) {
      return next(new Error("User not found."));
    }

    if (user.isSuspended) {
      return next(new Error("Your account has been suspended."));
    }

    if (user.role !== "member") {
      return next(new Error("Only members can access chat."));
    }

    socket.user = user;

    next();
  } catch (error) {
    next(new Error("Invalid or expired token."));
  }
};

export default socketAuthMiddleware;