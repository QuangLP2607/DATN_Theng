import { randomUUID, createHash } from "node:crypto";
import bcrypt from "bcrypt";

import { prisma } from "../../config/prisma";
import { AppError } from "../../core/error";
import { handlePrismaError } from "../../core/prisma-error";

import { generateTokens } from "../../services/jwt";
import { sendActivationEmail } from "../../services/email";

import {
  generateActivationToken,
  verifyActivationToken,
  hashActivationToken,
  getActivationTokenExpiry,
} from "./activation-token";

import type { SignUpDto } from "./dto/signUp";
import type { SignInDto } from "./dto/signIn";
import type { ActivateAccountDto } from "./dto/activateAccount";
import type { ResendActivationDto } from "./dto/resendActivation";

const SALT_ROUNDS = 12;

/*
 * -------------------- SIGN UP --------------------
 */

export const signUp = async (data: SignUpDto) => {
  const temporaryPassword = await bcrypt.hash(randomUUID(), SALT_ROUNDS);

  const user = await prisma.user
    .create({
      data: {
        email: data.email,
        name: data.name,
        role: data.role,
        status: "INACTIVE",
        passwordHash: temporaryPassword,
        emailVerifiedAt: null,
        activationTokenHash: null,
        activationTokenExpiresAt: null,
      },
      select: {
        id: true,
        email: true,
        name: true,
        role: true,
        status: true,
        createdAt: true,
      },
    })
    .catch((error: unknown) =>
      handlePrismaError(error, {
        uniqueFieldMessages: {
          email: "Email đã được sử dụng.",
        },
        uniqueConflictMessage: "Email đã được sử dụng.",
      }),
    );

  const token = generateActivationToken(user.id);
  const tokenHash = hashActivationToken(token);
  const expiresAt = getActivationTokenExpiry();

  try {
    await prisma.user.update({
      where: {
        id: user.id,
      },
      data: {
        activationTokenHash: tokenHash,
        activationTokenExpiresAt: expiresAt,
      },
    });

    await sendActivationEmail({
      email: user.email,
      name: user.name,
      token,
    });
  } catch (error) {
    await prisma.user
      .deleteMany({
        where: {
          id: user.id,
          status: "INACTIVE",
          emailVerifiedAt: null,
        },
      })
      .catch(() => {});

    throw error;
  }

  return user;
};

/*
 * -------------------- ACTIVATE ACCOUNT --------------------
 */

export const activateAccount = async (data: ActivateAccountDto) => {
  // Verify JWT signature, token type and expiration.
  const decoded = verifyActivationToken(data.token);

  if (!decoded) {
    throw AppError.unauthorized(
      "Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.",
    );
  }

  const tokenHash = hashActivationToken(data.token);
  const now = new Date();

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);

  const result = await prisma.user.updateMany({
    where: {
      id: decoded.id,
      activationTokenHash: tokenHash,
      activationTokenExpiresAt: {
        gt: now,
      },
      emailVerifiedAt: null,
      status: "INACTIVE",
    },
    data: {
      passwordHash,
      emailVerifiedAt: now,
      activationTokenHash: null,
      activationTokenExpiresAt: null,
      status: "ACTIVE",
    },
  });

  if (result.count !== 1) {
    throw AppError.unauthorized(
      "Liên kết kích hoạt không hợp lệ hoặc đã hết hạn.",
    );
  }

  return {
    message: "Kích hoạt tài khoản thành công.",
  };
};

/*
 * -------------------- RESEND ACTIVATION EMAIL --------------------
 */

export const resendActivation = async (data: ResendActivationDto) => {
  const genericResponse = {
    message:
      "Nếu tài khoản cần kích hoạt, email kích hoạt sẽ được gửi đến địa chỉ email của bạn.",
  };

  const user = await prisma.user.findFirst({
    where: {
      email: data.email,
      emailVerifiedAt: null,
      status: "INACTIVE",
    },
    select: {
      id: true,
      email: true,
      name: true,
    },
  });

  if (!user) {
    return genericResponse;
  }

  const token = generateActivationToken(user.id);
  const tokenHash = hashActivationToken(token);
  const expiresAt = getActivationTokenExpiry();

  const result = await prisma.user.updateMany({
    where: {
      id: user.id,
      emailVerifiedAt: null,
      status: "INACTIVE",
    },
    data: {
      activationTokenHash: tokenHash,
      activationTokenExpiresAt: expiresAt,
    },
  });

  if (result.count !== 1) {
    return genericResponse;
  }

  try {
    await sendActivationEmail({
      email: user.email,
      name: user.name,
      token,
    });
  } catch (error) {
    await prisma.user.updateMany({
      where: {
        id: user.id,
        activationTokenHash: tokenHash,
      },
      data: {
        activationTokenHash: null,
        activationTokenExpiresAt: null,
      },
    });

    throw error;
  }

  return genericResponse;
};

/*
 * -------------------- SIGN IN --------------------
 */

export const signIn = async (data: SignInDto) => {
  const user = await prisma.user.findUnique({
    where: {
      email: data.email,
    },
    select: {
      id: true,
      email: true,
      name: true,
      avatarKey: true,
      role: true,
      status: true,
      passwordHash: true,
      emailVerifiedAt: true,
    },
  });

  if (!user) {
    throw AppError.unauthorized("Email hoặc mật khẩu không chính xác.");
  }

  const isPasswordValid = await bcrypt.compare(
    data.password,
    user.passwordHash,
  );

  if (!isPasswordValid) {
    throw AppError.unauthorized("Email hoặc mật khẩu không chính xác.");
  }

  if (user.role !== data.role) {
    throw AppError.unauthorized("Email hoặc mật khẩu không chính xác.");
  }

  if (!user.emailVerifiedAt) {
    throw AppError.unauthorized(
      "Tài khoản chưa được kích hoạt. Vui lòng kiểm tra email của bạn.",
    );
  }

  if (user.status !== "ACTIVE") {
    throw AppError.unauthorized(
      "Tài khoản của bạn hiện không hoạt động. Vui lòng liên hệ quản trị viên.",
    );
  }

  const { accessToken, refreshToken } = generateTokens({
    id: user.id,
    role: user.role,
  });

  return {
    accessToken,
    refreshToken,
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
      avatarKey: user.avatarKey,
      role: user.role,
      status: user.status,
    },
  };
};
