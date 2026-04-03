import bcrypt from "bcryptjs";
import { DEFAULT_DEMO_PASSWORD, DEFAULT_DEMO_USERNAME } from "../config/constants.js";
import User from "../models/User.js";

const seedDemoUser = async () => {
  const username = (process.env.DEMO_USERNAME || DEFAULT_DEMO_USERNAME).trim().toLowerCase();
  const password = process.env.DEMO_PASSWORD || DEFAULT_DEMO_PASSWORD;

  if (!username || !password) {
    return;
  }

  const existingUser = await User.findOne({ username }).lean();

  if (existingUser) {
    return;
  }

  const passwordHash = await bcrypt.hash(password, 10);
  await User.create({
    username,
    passwordHash
  });

  console.log(`Seeded demo account: ${username}`);
};

export default seedDemoUser;

