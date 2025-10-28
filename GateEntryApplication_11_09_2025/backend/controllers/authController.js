const { Op } = require("sequelize");
const asyncHandler = require("express-async-handler");
const jwt = require("jsonwebtoken");
const bcrypt = require("bcryptjs");
const crypto = require("crypto");
const { User } = require("../models");
const sendEmail = require("../utils/sendEmail");

const generateToken = (id) => {
  return jwt.sign({ id }, process.env.JWT_SECRET, {
    expiresIn: "1d",
  });
};

const sendTokenResponse = (user, res) => {
  const token = generateToken(user.id);
  res.cookie("token", token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "Lax",
    maxAge: 24 * 60 * 60 * 1000,
  });
};

// ✅ Register User
exports.registerUser = asyncHandler(async (req, res) => {
  try {
    const { username, email, password, role = "employee", gate } = req.body;
    console.log("Register Received:", { username, email, gate });

    if (
      username == null ||
      email == null ||
      password == null ||
      gate == null ||
      username === "" ||
      email === "" ||
      password === "" ||
      gate === ""
    ) {
      return res
        .status(400)
        .json({ message: "All fields are required including gate" });
    }

    const userExists = await User.findOne({ where: { email } });
    if (userExists) {
      return res.status(400).json({ message: "User already exists" });
    }

    const hashedPassword = await bcrypt.hash(password, 12);
    const user = await User.create({
      username,
      email,
      password: hashedPassword,
      role,
      gate,
    });

    sendTokenResponse(user, res);

    return res.status(201).json({
      success: true,
      message: "User registered successfully",
      data: {
        id: user.id,
        username: user.username,
        email: user.email,
        role: user.role,
        gate: user.gate,
      },
    });
  } catch (err) {
    console.error("Register Error:", err);
    res.status(500).json({ message: "Internal Server Error" });
  }
});

// ✅ Login User
exports.loginUser = asyncHandler(async (req, res) => {
  const { email, password, gate } = req.body;

  if (!email || !password || !gate) {
    return res
      .status(400)
      .json({ message: "Email, password, and gate are required" });
  }

  const user = await User.findOne({ where: { email } });
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Invalid email or password" });
  }

  const normalizedGate = gate.trim().toLowerCase();
  const userGate = user.gate.trim().toLowerCase();

  if (userGate !== normalizedGate) {
    return res.status(403).json({
      message: `Access denied: Gate '${gate}' does not match user's assigned gate.`,
    });
  }

  sendTokenResponse(user, res);

  res.status(200).json({
    message: "Login successful",
    user: {
      id: user.id,
      username: user.username,
      email: user.email,
      role: user.role,
      gate: user.gate,
    },
  });
});

//✅ Logout User
exports.logoutUser = asyncHandler(async (req, res) => {
  res.cookie("token", "", {
    httpOnly: true,
    expires: new Date(0),
  });
  res.status(200).json({ message: "Logged out successfully" });
});

// ✅ Get Current User
exports.getCurrentUser = asyncHandler(async (req, res) => {
  const user = await User.findByPk(req.user.id, {
    attributes: ["id", "username", "email", "role"],
  });
  res.status(200).json(user);
});

// // ✅ Forgot Password
exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ where: { email } });
  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenHash = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  user.resetToken = resetTokenHash;
  user.resetTokenExpire = Date.now() + 5 * 60 * 1000; // 5 minutes in ms
  await user.save();

  const resetUrl = `${process.env.CLIENT_URL}/reset-password/${resetToken}`;
  const message = `Reset your password here: ${resetUrl}`;

  try {
    await sendEmail({
      to: user.email,
      subject: "Password Reset",
      text: message,
    });
    res.status(200).json({ message: "Email sent" });
  } catch (err) {
    user.resetToken = null;
    user.resetTokenExpire = null;
    await user.save();
    res.status(500);
    throw new Error("Email could not be sent");
  }
});

exports.forgotPassword = asyncHandler(async (req, res) => {
  const { email } = req.body;
  const user = await User.findOne({ where: { email } });

  if (!user) {
    res.status(404);
    throw new Error("User not found");
  }

  const resetToken = crypto.randomBytes(32).toString("hex");
  const resetTokenHash = crypto
    .createHash("sha256")
    .update(resetToken)
    .digest("hex");

  user.resetToken = resetTokenHash;
  user.resetTokenExpire = Date.now() + 3 * 60 * 1000; // 5 minutes in ms

  // ✅ Explicitly save these fields
  await user.save({ fields: ["resetToken", "resetTokenExpire"] });

  const resetUrl = `${process.env.FRONTEND_URL}/reset-password/${resetToken}`;
  const message = `
    <p>Hello,</p>
    <p>You requested a password reset. Click the link below to reset your password:</p>
    <a href="${resetUrl}" target="_blank" style="color: blue;">Reset Password</a>
    <p>This link will expire in 3 minutes.</p>
  `;

  try {
    await sendEmail({
      to: user.email,
      subject: "Password Reset",
      text: `Reset your password: ${resetUrl}`,
      html: message,
    });

    res.status(200).json({ message: "Password reset link sent to email." });
  } catch (err) {
    // Revert saved token if email fails
    user.resetToken = null;
    user.resetTokenExpire = null;
    await user.save({ fields: ["resetToken", "resetTokenExpire"] });

    res.status(500);
    throw new Error("Email could not be sent");
  }
});

exports.resetPassword = asyncHandler(async (req, res) => {
  const { newPassword, confirmPassword } = req.body;

  if (!newPassword || !confirmPassword) {
    return res.status(400).json({ message: "All fields are required" });
  }

  if (newPassword !== confirmPassword) {
    return res.status(400).json({ message: "Passwords do not match" });
  }

  if (newPassword.length < 8) {
    return res
      .status(400)
      .json({ message: "Password must be at least 8 characters" });
  }

  const tokenHash = crypto
    .createHash("sha256")
    .update(req.params.token)
    .digest("hex");

  const user = await User.findOne({
    where: {
      resetToken: tokenHash,
      resetTokenExpire: {
        [Op.gt]: Date.now(), // Only accept if not expired
      },
    },
  });

  if (!user) {
    return res.status(400).json({
      message:
        "Reset link has expired or is invalid. Please request a new one.",
    });
  }

  const hashedPassword = await bcrypt.hash(newPassword, 12);
  user.password = hashedPassword;
  user.resetToken = null;
  user.resetTokenExpire = null;

  await user.save({ fields: ["password", "resetToken", "resetTokenExpire"] });

  res.status(200).json({ message: "Password reset successful" });
});

