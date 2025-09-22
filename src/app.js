require("dotenv").config();
const express = require("express");
const session = require("express-session");
const passport = require("passport");
const { syncModels } = require("./models");
const authRoutes = require("./routes/auth");
const apiRoutes = require("./routes/api");
const swaggerUi = require("swagger-ui-express");
const swaggerSpec = require("./swagger");
const logger = require("./middleware/logger");
const errorHandler = require("./middleware/errorHandler");
const cookieParser = require("cookie-parser");
const cors = require("cors"); // <-- added

const app = express();

// ===== CORS =====
const allowedOrigins = [process.env.FRONTEND_URL || "http://localhost:3000"];
app.use(
  cors({
    origin: allowedOrigins,
    credentials: true, // allow cookies for sessions
  })
);

// ===== Logging =====
app.use(logger);

// ===== JSON & URL encoded =====
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cookieParser());

// ===== Redis + Session setup =====
let sessionStore;
if (process.env.USE_REDIS === "true") {
  const RedisStore = require("connect-redis").default;
  const { createClient } = require("redis");

  const redisClient = createClient({
    url: `redis://${process.env.REDIS_HOST}:${process.env.REDIS_PORT}`,
    legacyMode: true, // compatibility with connect-redis
  });

  redisClient.connect().catch(console.error);

  sessionStore = new RedisStore({ client: redisClient });
}

// ===== Express session =====
app.use(
  session({
    store: sessionStore, // undefined = default memory store if USE_REDIS=false
    secret: process.env.SESSION_SECRET || "secret",
    resave: false,
    saveUninitialized: false,
    cookie: { secure: false, httpOnly: true }, // secure:true in prod
  })
);

// ===== Passport =====
require("./config/passport"); // Google OAuth2 strategy
app.use(passport.initialize());
app.use(passport.session());

// ===== Routes =====
app.use("/auth", authRoutes);
app.use("/api", apiRoutes);
app.use("/api/docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

// ===== Error handler =====
app.use(errorHandler);

// ===== Start server =====
const PORT = process.env.PORT || 4000;
syncModels()
  .then(() => {
    console.log("DB synced");
    app.listen(PORT, () => console.log(`Server running on ${PORT}`));
  })
  .catch((err) => {
    console.error("Failed to sync DB", err);
    process.exit(1);
  });

module.exports = app;
