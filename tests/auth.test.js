const request = require("supertest");
const app = require("../src/app");

describe("Auth routes", () => {
  it("GET /auth/google should redirect to google", async () => {
    const res = await request(app).get("/auth/google");
    expect(res.status).toBe(302);
    expect(res.headers.location).toContain("accounts.google.com");
  });
});
