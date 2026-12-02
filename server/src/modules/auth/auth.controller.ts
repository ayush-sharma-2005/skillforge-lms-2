import type { Response } from "express";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import crypto from "node:crypto";

import { User } from "./auth.model";

import type {
  RegisterInput,
  LoginInput,
  ForgotPasswordInput,
  ResetPasswordInput,
  VerifyEmailInput,
  ResendVerificationInput,
  OAuthInput,
} from "./auth.validation";

import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import type { AuthRequest } from "../../middlewares/auth.middleware";

const COOKIE_NAME = "sf_token";
const COOKIE_MAX_AGE = 7 * 24 * 60 * 60 * 1000;
const RESET_TOKEN_EXPIRY = 15 * 60 * 1000;

const getJwtSecret = (): string => {
  const secret = process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("JWT_SECRET is not configured");
  }

  return secret;
};

export const setAuthCookie = (res: Response, userId: string): void => {
  const token = jwt.sign(
    { sub: userId },
    getJwtSecret(),
    { expiresIn: "7d" }
  );

  res.cookie(COOKIE_NAME, token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });
};

// REGISTER
export const register = asyncHandler(async (req, res) => {
  const { name, email, password, role } = req.body as RegisterInput;

  const existingUser = await User.findOne({ email });

  if (existingUser) {
    throw new ApiError(409, "Email is already registered");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  // Generate email verification token (valid for 24 hours)
  const rawVerificationToken = crypto.randomBytes(32).toString("hex");
  const hashedVerificationToken = crypto
    .createHash("sha256")
    .update(rawVerificationToken)
    .digest("hex");
  const verificationExpiry = new Date(Date.now() + 24 * 60 * 60 * 1000);

  const user = await User.create({
    name,
    email,
    password: hashedPassword,
    role: role || "student",
    isEmailVerified: false,
    emailVerificationToken: hashedVerificationToken,
    emailVerificationExpires: verificationExpiry,
  });

  // Log verification link for development convenience
  console.log("\n==================================");
  console.log("SKILLFORGE EMAIL VERIFICATION LINK");
  console.log(`User: ${name} (${email})`);
  console.log(`Link: http://localhost:5173/verify-email?token=${rawVerificationToken}`);
  console.log("Expires in: 24 hours");
  console.log("==================================\n");

  setAuthCookie(res, user.id);

  res.status(201).json({
    success: true,
    message: "Registration successful",
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

// LOGIN
// LOGIN
export const login = asyncHandler(async (req, res) => {
  const { email, password } = req.body as LoginInput;

  const user = await User.findOne({ email }).select("+password");

  if (!user || !(await bcrypt.compare(password, user.password))) {
    throw new ApiError(401, "Invalid email or password");
  }

  // Check whether account is active
  if (!user.isActive) {
    throw new ApiError(
      403,
      "Your account has been deactivated. Please contact administrator."
    );
  }

  setAuthCookie(res, user.id);

  res.status(200).json({
    success: true,
    message: "Login successful",
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
      },
    },
  });
});

// LOGOUT
export const logout = asyncHandler(async (_req, res) => {
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  res.status(200).json({
    success: true,
    message: "Logout successful",
  });
});

// GET CURRENT USER
export const getCurrentUser = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;

  const user = await User.findById(authReq.userId).select(
    "name email role isEmailVerified createdAt"
  );

  if (!user) {
    throw new ApiError(404, "User not found");
  }

  res.status(200).json({
    success: true,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
        createdAt: user.get("createdAt"),
      },
    },
  });
});

// FORGOT PASSWORD
export const forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body as ForgotPasswordInput;

  const user = await User.findOne({ email });

  // Account existence is not disclosed in the API response.
  if (!user) {
    res.status(200).json({
      success: true,
      message:
        "If the account exists, password reset instructions will be sent.",
    });

    return;
  }

  // Generate a new random token.
  const resetToken = crypto.randomBytes(32).toString("hex");

  // Store only the SHA-256 hash in MongoDB.
  const hashedToken = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  user.set("passwordResetToken", hashedToken);
  user.set(
    "passwordResetExpires",
    new Date(Date.now() + RESET_TOKEN_EXPIRY)
  );

  await user.save({ validateBeforeSave: false });

  // Development only: show the raw token in the server terminal.
  if (process.env.NODE_ENV !== "production") {
    console.log("\n==================================");
    console.log("PASSWORD RESET TOKEN");
    console.log(`Email: ${email}`);
    console.log(`Token: ${resetToken}`);
    console.log("Expires in: 15 minutes");
    console.log("==================================\n");
  }

  res.status(200).json({
    success: true,
    message:
      "If the account exists, password reset instructions will be sent.",
  });
});

// RESET PASSWORD
export const resetPassword = asyncHandler(async (req, res) => {
  const { token, newPassword } = req.body as ResetPasswordInput;

  // Reject an empty token.
  const rawToken = token.trim();

  if (!rawToken) {
    throw new ApiError(400, "Reset token is required");
  }

  // Hash the raw token to match the hash stored in MongoDB.
  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const user = await User.findOne({
    passwordResetToken: hashedToken,
    passwordResetExpires: { $gt: new Date() },
  }).select("+passwordResetToken +passwordResetExpires +password");

  if (!user) {
    throw new ApiError(
      400,
      "Reset token is invalid or expired. Request a new token."
    );
  }

  // Update the password.
  user.password = await bcrypt.hash(newPassword, 12);

  // Invalidate the reset token after successful use.
  user.set("passwordResetToken", undefined);
  user.set("passwordResetExpires", undefined);

  await user.save();

  // Clear any existing authentication cookie.
  res.clearCookie(COOKIE_NAME, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
  });

  res.status(200).json({
    success: true,
    message: "Password reset successful. Please log in again.",
  });
});

// VERIFY EMAIL
export const verifyEmail = asyncHandler(async (req, res) => {
  const { token } = req.body as VerifyEmailInput;

  const rawToken = token.trim();
  if (!rawToken) {
    throw new ApiError(400, "Verification token is required");
  }

  const hashedToken = crypto
    .createHash("sha256")
    .update(rawToken)
    .digest("hex");

  const user = await User.findOne({
    emailVerificationToken: hashedToken,
    emailVerificationExpires: { $gt: new Date() },
  });

  if (!user) {
    throw new ApiError(
      400,
      "Verification link is invalid or has expired. Please request a new verification email."
    );
  }

  user.isEmailVerified = true;
  user.set("emailVerificationToken", undefined);
  user.set("emailVerificationExpires", undefined);
  await user.save();

  // Renew the authenticated cookie
  setAuthCookie(res, user.id);

  res.status(200).json({
    success: true,
    message: "Email verified successfully!",
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: true,
      },
    },
  });
});

// RESEND VERIFICATION EMAIL
export const resendVerification = asyncHandler(async (req, res) => {
  const authReq = req as AuthRequest;
  const input = req.body as ResendVerificationInput;

  // Locate user by authenticated user ID or provided email
  let user = null;
  if (authReq.userId) {
    user = await User.findById(authReq.userId);
  } else if (req.cookies?.sf_token) {
    try {
      const decoded = jwt.verify(req.cookies.sf_token, getJwtSecret()) as { sub?: string };
      if (decoded?.sub) {
        user = await User.findById(decoded.sub);
      }
    } catch {
      // Ignore invalid cookie
    }
  }

  if (!user && input.email) {
    user = await User.findOne({ email: input.email });
  }

  if (!user) {
    // Return standard success to avoid email probing
    res.status(200).json({
      success: true,
      message: "If an unverified account exists, a new verification link has been sent.",
    });
    return;
  }

  if (user.isEmailVerified) {
    res.status(200).json({
      success: true,
      message: "This email address is already verified.",
    });
    return;
  }

  // Generate new token valid for 24h
  const rawVerificationToken = crypto.randomBytes(32).toString("hex");
  const hashedVerificationToken = crypto
    .createHash("sha256")
    .update(rawVerificationToken)
    .digest("hex");

  user.set("emailVerificationToken", hashedVerificationToken);
  user.set("emailVerificationExpires", new Date(Date.now() + 24 * 60 * 60 * 1000));
  await user.save({ validateBeforeSave: false });

  console.log("\n==================================");
  console.log("RESENT EMAIL VERIFICATION LINK");
  console.log(`User: ${user.name} (${user.email})`);
  console.log(`Link: http://localhost:5173/verify-email?token=${rawVerificationToken}`);
  console.log("Expires in: 24 hours");
  console.log("==================================\n");

  res.status(200).json({
    success: true,
    message: "Verification email sent successfully.",
  });
});

// OAUTH SOCIAL LOGIN / SIGNUP (Google & GitHub)
export const oauthLogin = asyncHandler(async (req, res) => {
  const { provider, email, name, role } = req.body as OAuthInput;

  let user = await User.findOne({ email });

  if (!user) {
    // Generate secure random password for OAuth accounts
    const randomPassword = crypto.randomBytes(24).toString("hex");
    const hashedPassword = await bcrypt.hash(randomPassword, 12);

    user = await User.create({
      name,
      email,
      password: hashedPassword,
      role: role || "student",
      isEmailVerified: true, // Social accounts are email verified by Google/GitHub
      isActive: true,
    });
  } else {
    // Existing user: ensure email is marked verified through OAuth confirmation
    if (!user.isEmailVerified) {
      user.isEmailVerified = true;
      await user.save();
    }
  }

  setAuthCookie(res, user.id);

  res.status(200).json({
    success: true,
    message: `Signed in successfully via ${provider}`,
    data: {
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        isEmailVerified: user.isEmailVerified,
      },
    },
  });
});