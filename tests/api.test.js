// tests/api.test.js
const request = require("supertest");
const path = require("path");
const app = require("../src/app");
const { DataRecord, syncModels } = require("../models");

// ===== Mock authentication middleware =====
jest.mock("../src/middleware/auth", () => ({
  isAuthenticated: (req, res, next) => {
    req.user = { id: 1, email: "test@example.com" }; // fake logged-in user
    next();
  },
}));

// ===== Mock AWS S3 service =====
jest.mock("../src/services/s3Service", () => ({
  uploadBuffer: jest.fn(async () => "https://mock-s3-url.com/file.csv"),
}));

// ===== Set environment for in-memory caching =====
process.env.USE_REDIS = "false";

beforeAll(async () => {
  await syncModels();
});

afterAll(async () => {
  // Clean up database after tests
  await DataRecord.destroy({ where: {} });
});

describe("API Routes", () => {
  describe("POST /api/upload", () => {
    it("should upload CSV and return S3 URL", async () => {
      const res = await request(app)
        .post("/api/upload")
        .attach("file", path.join(__dirname, "sample.csv"));

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty("s3Url");
      expect(res.body.s3Url).toBe("https://mock-s3-url.com/file.csv");
    });

    it("should return 400 for non-CSV file", async () => {
      const res = await request(app)
        .post("/api/upload")
        .attach("file", path.join(__dirname, "not-a-csv.txt"));

      expect(res.statusCode).toBe(400);
      expect(res.body.message).toBe("Only CSV files allowed");
    });
  });

  describe("GET /api/data", () => {
    it("should return paginated CSV data", async () => {
      const res = await request(app).get("/api/data?page=1&limit=10");

      expect(res.statusCode).toBe(200);
      expect(res.body).toHaveProperty("page", 1);
      expect(res.body).toHaveProperty("limit", 10);
      expect(res.body).toHaveProperty("total");
      expect(res.body).toHaveProperty("data");
      expect(Array.isArray(res.body.data)).toBe(true);
    });

    it("should serve cached response on second call", async () => {
      const firstCall = await request(app).get("/api/data?page=1&limit=10");
      const secondCall = await request(app).get("/api/data?page=1&limit=10");

      expect(secondCall.statusCode).toBe(200);
      expect(secondCall.body).toEqual(firstCall.body); // cached response should match
    });
  });
});
