import assert from "node:assert/strict";
import test from "node:test";
import { resolveCanonicalRedirect } from "./canonical-host.ts";

test("redirects deployment aliases to the configured canonical origin", () => {
  assert.equal(
    resolveCanonicalRedirect(
      "https://pixelmart-ashen.vercel.app",
      "pixelmart-5tybjw3me-tahsin-codes-design.vercel.app",
      "/login",
      "?next=%2Fcart",
    ),
    "https://pixelmart-ashen.vercel.app/login?next=%2Fcart",
  );
});

test("does not redirect requests already on the canonical host", () => {
  assert.equal(
    resolveCanonicalRedirect(
      "https://pixelmart-ashen.vercel.app",
      "pixelmart-ashen.vercel.app",
      "/register",
      "",
    ),
    null,
  );
  assert.equal(
    resolveCanonicalRedirect(
      "https://pixelmart-ashen.vercel.app/",
      "PIXELMART-ASHEN.VERCEL.APP",
      "/",
      "",
    ),
    null,
  );
});

test("stays disabled when no canonical site origin is configured", () => {
  assert.equal(
    resolveCanonicalRedirect(undefined, "localhost:3000", "/login", ""),
    null,
  );
  assert.equal(
    resolveCanonicalRedirect("", "localhost:3000", "/login", ""),
    null,
  );
  assert.equal(
    resolveCanonicalRedirect("not-a-url", "localhost:3000", "/login", ""),
    null,
  );
});

test("keeps local development usable when the configured origin matches", () => {
  assert.equal(
    resolveCanonicalRedirect(
      "http://localhost:3000",
      "localhost:3000",
      "/login",
      "",
    ),
    null,
  );
  assert.equal(
    resolveCanonicalRedirect(
      "http://localhost:3000",
      "localhost:3001",
      "/login",
      "",
    ),
    "http://localhost:3000/login",
  );
});

test("always produces a same-origin path target", () => {
  assert.equal(
    resolveCanonicalRedirect(
      "https://pixelmart-ashen.vercel.app",
      "pixelmart-alias.vercel.app",
      "login",
      "next=/cart",
    ),
    "https://pixelmart-ashen.vercel.app/",
  );
  assert.equal(
    resolveCanonicalRedirect(
      "https://pixelmart-ashen.vercel.app",
      "pixelmart-alias.vercel.app",
      "//evil.example/phish",
      "",
    ),
    "https://pixelmart-ashen.vercel.app//evil.example/phish",
  );
});
