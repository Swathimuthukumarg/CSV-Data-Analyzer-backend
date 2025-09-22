const express = require("express");
const passport = require("passport");
const jwt = require("jsonwebtoken");
const { User } = require("../models");

const router = express.Router();

const JWT_SECRET = process.env.JWT_SECRET || "dev_jwt_secret";
const FRONTEND_URL = process.env.FRONTEND_URL || "http://localhost:3000";

/**
 * Start Google OAuth
 */
router.get(
  "/google",
  passport.authenticate("google", { scope: ["profile", "email"] })
);

/**
 * Callback
 * - Generate JWT
 * - Return HTML that sends token + user info back to frontend
 */
router.get(
  "/google/callback",
  passport.authenticate("google", {
    failureRedirect: "/auth/failure",
    session: true,
  }),
  (req, res) => {
    try {
      // Minimal user payload
      const userPayload = {
        id: req.user.id,
        name: req.user.name,
        email: req.user.email,
      };

      const token = jwt.sign(userPayload, JWT_SECRET, { expiresIn: "2h" });

      // HTML will notify frontend via postMessage
      const targetOrigin = FRONTEND_URL;
      const html = `
<!doctype html>
<html>
  <head><meta charset="utf-8"></head>
  <body>
    <script>
      (function() {
        const data = {
          type: 'oauth',
          token: ${JSON.stringify(token)},
          user: ${JSON.stringify(userPayload)}
        };
        if (window.opener) {
          window.opener.postMessage(data, ${JSON.stringify(targetOrigin)});
        }
        window.close();
      })();
    </script>
    <div>Authentication successful. You can close this window.</div>
  </body>
</html>
      `;
      res.send(html);
    } catch (err) {
      console.error("Callback error:", err);
      res.redirect("/auth/failure");
    }
  }
);

/**
 * Verify JWT helper
 */
const verifyJwt = (token) => {
  try {
    return jwt.verify(token, JWT_SECRET);
  } catch {
    return null;
  }
};

/**
 * GET /auth/me
 * - Returns user from session OR JWT
 */
router.get("/me", async (req, res) => {
  try {
    // 1) Passport session-based
    if (req.isAuthenticated && req.isAuthenticated()) {
      return res.json({ user: req.user });
    }

    // 2) JWT-based (Authorization header)
    const auth = req.headers.authorization;
    if (auth?.startsWith("Bearer ")) {
      const token = auth.slice(7);
      const payload = verifyJwt(token);
      if (payload) {
        const user = await User.findByPk(payload.id);
        return res.json({
          user: user
            ? { id: user.id, name: user.name, email: user.email }
            : payload,
        });
      }
    }

    return res.status(401).json({ message: "Not authenticated" });
  } catch (err) {
    console.error("Auth /me error:", err);
    return res.status(500).json({ message: "Server error" });
  }
});

/**
 * Logout
 */
router.get("/logout", (req, res) => {
  req.logout?.(() => {});
  req.session?.destroy(() => {});
  res.clearCookie("connect.sid");
  res.json({ message: "Logged out" });
});

/**
 * Failure
 */
router.get("/failure", (req, res) =>
  res.status(401).send("Authentication failed")
);

module.exports = router;
