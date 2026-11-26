import { createHash } from "node:crypto";
import jwt, { type SignOptions } from "jsonwebtoken";

const JWT_ACTIVATION_SECRET = process.env.JWT_ACTIVATION_SECRET;

const ACTIVATION_TOKEN_EXPIRES = "24h";
const ACTIVATION_TOKEN_TTL_MS = 24 * 60 * 60 * 1000;

if (!JWT_ACTIVATION_SECRET) {
  throw new Error("Missing JWT_ACTIVATION_SECRET in environment variables");
}

/*
 * -------------------- ACTIVATION TOKEN PAYLOAD --------------------
 */

export type ActivationTokenPayload = {
  id: string;
  type: "activation";
};

/*
 * -------------------- GENERATE TOKEN --------------------
 */

export const generateActivationToken = (userId: string): string => {
  const payload: ActivationTokenPayload = {
    id: userId,
    type: "activation",
  };

  const options: SignOptions = {
    expiresIn: ACTIVATION_TOKEN_EXPIRES,
  };

  return jwt.sign(payload, JWT_ACTIVATION_SECRET, options);
};

/*
 * -------------------- VERIFY TOKEN --------------------
 */

export const verifyActivationToken = (
  token: string,
): ActivationTokenPayload | null => {
  try {
    const decoded = jwt.verify(token, JWT_ACTIVATION_SECRET) as jwt.JwtPayload;

    if (!decoded.id || decoded.type !== "activation") {
      return null;
    }

    return {
      id: decoded.id,
      type: "activation",
    };
  } catch {
    return null;
  }
};

/*
 * -------------------- HASH TOKEN --------------------
 */

export const hashActivationToken = (token: string): string => {
  return createHash("sha256").update(token).digest("hex");
};

/*
 * -------------------- TOKEN EXPIRY --------------------
 */

export const getActivationTokenExpiry = (): Date => {
  return new Date(Date.now() + ACTIVATION_TOKEN_TTL_MS);
};
