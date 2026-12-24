import assert from "node:assert/strict";
import test from "node:test";
import {
  API_BASE_PATH,
  AUTH_BASE_PATH,
  normalizeApiBasePath,
  normalizeSiteUrl,
  resolvePublicEnv,
} from "@/lib/env.ts";

test("defaults API requests to the same-origin versioned path", () => {
  assert.equal(normalizeApiBasePath(undefined), API_BASE_PATH);
  assert.equal(normalizeApiBasePath(""), API_BASE_PATH);
  assert.equal(normalizeApiBasePath("   "), API_BASE_PATH);
  assert.equal(normalizeApiBasePath("/"), API_BASE_PATH);
});

test("absolute legacy API URLs keep only their path for same-origin proxying", () => {
  assert.equal(
    normalizeApiBasePath("https://pixelmart-server.example/api/v1"),
    "/api/v1",
  );
  assert.equal(normalizeApiBasePath("https://api.example.com/"), "/api/v1");
  assert.equal(
    normalizeApiBasePath("http://localhost:4000/api/v1/"),
    "/api/v1",
  );
  assert.equal(
    normalizeApiBasePath("https://api.example.com/custom/v2?ignored=1#hash"),
    "/custom/v2",
  );
});

test("same-origin paths are normalized without accepting protocol-relative URLs", () => {
  assert.equal(normalizeApiBasePath("/api/v1/"), "/api/v1");
  assert.equal(normalizeApiBasePath("/proxy/api///"), "/proxy/api");
  assert.throws(() => normalizeApiBasePath("//evil.example/api/v1"), /protocol-relative/);
  assert.throws(() => normalizeApiBasePath("api/v1"), /absolute/);
});

test("rejects non-http schemes and embedded credentials", () => {
  assert.throws(() => normalizeApiBasePath("ftp://api.example.com/api/v1"), /http/);
  assert.throws(
    () => normalizeApiBasePath("https://user:pass@api.example.com/api/v1"),
    /credentials/,
  );
});

test("normalizes site origins and rejects paths, queries and credentials", () => {
  assert.equal(normalizeSiteUrl(undefined), undefined);
  assert.equal(normalizeSiteUrl(""), undefined);
  assert.equal(normalizeSiteUrl("https://pixelmart.example/"), "https://pixelmart.example");
  assert.equal(normalizeSiteUrl("http://localhost:3000"), "http://localhost:3000");
  assert.throws(() => normalizeSiteUrl("https://pixelmart.example/app"), /origin/);
  assert.throws(() => normalizeSiteUrl("https://pixelmart.example/?a=1"), /origin/);
  assert.throws(() => normalizeSiteUrl("https://user@pixelmart.example"), /origin/);
});

test("resolves the public environment with fixed same-origin auth", () => {
  const resolved = resolvePublicEnv({
    apiUrl: "https://pixelmart-server-eight.vercel.app/api/v1",
    siteUrl: "https://pixelmart-ashen.vercel.app",
    googleAuthEnabled: "true",
  });

  assert.deepEqual(resolved, {
    apiUrl: "/api/v1",
    siteUrl: "https://pixelmart-ashen.vercel.app",
    googleAuthEnabled: true,
    authUrl: AUTH_BASE_PATH,
  });
  assert.equal(API_BASE_PATH, "/api/v1");
  assert.equal(AUTH_BASE_PATH, "/api/auth");
});

test("validates the Google auth flag", () => {
  assert.equal(
    resolvePublicEnv({ apiUrl: undefined, siteUrl: undefined, googleAuthEnabled: undefined })
      .googleAuthEnabled,
    false,
  );
  assert.equal(
    resolvePublicEnv({ apiUrl: undefined, siteUrl: undefined, googleAuthEnabled: "false" })
      .googleAuthEnabled,
    false,
  );
  assert.throws(
    () =>
      resolvePublicEnv({
        apiUrl: undefined,
        siteUrl: undefined,
        googleAuthEnabled: "yes",
      }),
    /true or false/,
  );
});
