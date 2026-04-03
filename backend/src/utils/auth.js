import jwt from "jsonwebtoken";

const getJwtSecret = () => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is missing from the environment");
  }

  return secret;
};

export const createToken = (user) =>
  jwt.sign({ sub: user._id.toString(), username: user.username }, getJwtSecret(), {
    expiresIn: "7d"
  });

export const verifyToken = (token) => jwt.verify(token, getJwtSecret());

