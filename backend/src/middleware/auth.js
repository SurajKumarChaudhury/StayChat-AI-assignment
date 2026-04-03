import User from "../models/User.js";
import { verifyToken } from "../utils/auth.js";

const authMiddleware = async (request, response, next) => {
  const header = request.headers.authorization || "";
  const token = header.startsWith("Bearer ") ? header.slice(7) : "";

  if (!token) {
    return response.status(401).json({ message: "Authentication required." });
  }

  try {
    const payload = verifyToken(token);
    const user = await User.findById(payload.sub).lean();

    if (!user) {
      return response.status(401).json({ message: "Session is no longer valid." });
    }

    request.user = {
      id: user._id.toString(),
      username: user.username
    };

    return next();
  } catch (_error) {
    return response.status(401).json({ message: "Invalid or expired session." });
  }
};

export default authMiddleware;

