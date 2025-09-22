// src/middleware/auth.js
const jwt = require("jsonwebtoken");
const { User } = require("../models");
const JWT_SECRET = process.env.JWT_SECRET || "dev_jwt_secret";

async function isAuthenticated(req, res, next) {
  try {
    // 1) Passport session
    if (req.isAuthenticated && req.isAuthenticated()) {
      return next();
    }
    console.log("Auth header:", req.headers.authorization);

    // 2) Bearer token
    const auth = req.headers.authorization;
    if (auth && auth.startsWith("Bearer ")) {
      const token = auth.slice(7);
      try {
        const payload = jwt.verify(token, JWT_SECRET);
        const user = await User.findByPk(payload.id);
        if (!user) return res.status(401).json({ message: "Invalid token" });
        req.user = user;
        return next();
      } catch (e) {
        return res.status(401).json({ message: "Invalid token" });
      }
    }

    return res.status(401).json({ message: "Not authenticated" });
  } catch (err) {
    next(err);
  }
}

module.exports = { isAuthenticated };
