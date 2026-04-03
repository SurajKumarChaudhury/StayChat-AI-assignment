import bcrypt from "bcryptjs";
import { DEFAULT_DEMO_PASSWORD, DEFAULT_DEMO_USERNAME } from "../config/constants.js";
import User from "../models/User.js";
import { createToken } from "../utils/auth.js";

const sanitizeUser = (user) => ({
  id: user._id.toString(),
  username: user.username
});

const validateCredentials = (username, password) => {
  if (!username || !password) {
    return "Username and password are required.";
  }

  if (username.trim().length < 3) {
    return "Username must be at least 3 characters.";
  }

  if (password.length < 6) {
    return "Password must be at least 6 characters.";
  }

  return "";
};

export const signup = async (request, response) => {
  const { username = "", password = "" } = request.body;
  const validationMessage = validateCredentials(username, password);

  if (validationMessage) {
    return response.status(400).json({ message: validationMessage });
  }

  const normalizedUsername = username.trim().toLowerCase();
  const existingUser = await User.findOne({ username: normalizedUsername }).lean();

  if (existingUser) {
    return response.status(409).json({ message: "Username is already in use." });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  let user;

  try {
    user = await User.create({
      username: normalizedUsername,
      passwordHash
    });
  } catch (error) {
    if (error.code === 11000) {
      return response.status(409).json({ message: "Username is already in use." });
    }

    throw error;
  }

  response.status(201).json({
    token: createToken(user),
    user: sanitizeUser(user)
  });
};

export const login = async (request, response) => {
  const { username = "", password = "" } = request.body;

  if (!username || !password) {
    return response.status(400).json({ message: "Username and password are required." });
  }

  const normalizedUsername = username.trim().toLowerCase();
  const user = await User.findOne({ username: normalizedUsername });

  if (!user) {
    return response.status(401).json({ message: "Invalid credentials." });
  }

  const isValid = await bcrypt.compare(password, user.passwordHash);

  if (!isValid) {
    return response.status(401).json({ message: "Invalid credentials." });
  }

  response.json({
    token: createToken(user),
    user: sanitizeUser(user)
  });
};

export const getCurrentUser = async (request, response) => {
  response.json({
    user: request.user
  });
};

export const logout = async (_request, response) => {
  response.json({
    message: "Logged out successfully."
  });
};

export const getDemoCredentials = async (_request, response) => {
  response.json({
    username: (process.env.DEMO_USERNAME || DEFAULT_DEMO_USERNAME).trim().toLowerCase(),
    password: process.env.DEMO_PASSWORD || DEFAULT_DEMO_PASSWORD
  });
};
