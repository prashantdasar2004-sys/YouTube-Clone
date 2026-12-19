const test = require("node:test");
const assert = require("node:assert/strict");
const http = require("node:http");
const { PassThrough } = require("node:stream");

process.env.JWT_SECRET = process.env.JWT_SECRET || "test-jwt-secret";

const app = require("../src/app");

/**
 * Invoke Express directly in-memory without binding a TCP socket,
 * so tests run reliably in restricted or offline CI sandboxes.
 */
const invokeApp = (expressApp, { method = "GET", url = "/", headers = {} } = {}) =>
  new Promise((resolve, reject) => {
    const socket = new PassThrough();
    socket.remoteAddress = "127.0.0.1";

    const req = new http.IncomingMessage(socket);
    req.method = method;
    req.url = url;
    req.headers = { host: "localhost:5000", ...headers };

    const res = new http.ServerResponse(req);
    const chunks = [];
    const origWrite = res.write.bind(res);
    const origEnd = res.end.bind(res);

    res.write = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      return origWrite(chunk, encoding, cb);
    };

    res.end = (chunk, encoding, cb) => {
      if (chunk) chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk, encoding));
      const result = origEnd(chunk, encoding, cb);
      const text = Buffer.concat(chunks).toString("utf8");
      resolve({ status: res.statusCode, text, headers: res.getHeaders() });
      return result;
    };

    res.assignSocket(socket);
    res.on("error", reject);
    expressApp(req, res);
    req.push(null);
  });

test("GET / returns API health status", async () => {
  const res = await invokeApp(app, { method: "GET", url: "/" });
  assert.equal(res.status, 200);
  assert.match(res.text, /YouTube Clone API is running/i);
});

test("Unknown route returns structured 404 JSON", async () => {
  const res = await invokeApp(app, { method: "GET", url: "/api/non-existent-endpoint" });
  assert.equal(res.status, 404);
  const data = JSON.parse(res.text);
  assert.equal(data.success, false);
  assert.equal(data.message, "Route not found");
});

test("Strict CORS allows production & localhost and blocks untrusted vercel subdomains", () => {
  assert.equal(app.isAllowedOrigin("https://youtube-clone-theta-plum-59.vercel.app"), true);
  assert.equal(app.isAllowedOrigin("http://localhost:5173"), true);
  assert.equal(
    app.isAllowedOrigin("https://youtube-clone-git-main-prashantdasar2004-sys.vercel.app"),
    true
  );
  assert.equal(app.isAllowedOrigin("https://untrusted-app.vercel.app"), false);
  assert.equal(app.isAllowedOrigin("https://evil.example.com"), false);
});

test("Protected routes reject unauthenticated requests with 401", async () => {
  const protectedEndpoints = [
    ["GET", "/api/notifications"],
    ["GET", "/api/playlist/my"],
    ["GET", "/api/history"],
    ["DELETE", "/api/history"],
    ["GET", "/api/video/upload-signature"],
    ["POST", "/api/video/register"],
    ["PUT", "/api/comment/like/660000000000000000000001"],
  ];

  for (const [method, url] of protectedEndpoints) {
    const res = await invokeApp(app, { method, url });
    assert.equal(res.status, 401, `${method} ${url} should require auth`);
    const body = JSON.parse(res.text);
    assert.equal(body.success, false);
  }
});

test("Protected route rejects invalid JWT token with 401", async () => {
  const res = await invokeApp(app, {
    method: "GET",
    url: "/api/notifications",
    headers: { authorization: "Bearer invalid.jwt.token" },
  });
  assert.equal(res.status, 401);
  const body = JSON.parse(res.text);
  assert.equal(body.message, "Not authorized, token failed");
});
