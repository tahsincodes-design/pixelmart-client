import assert from "node:assert/strict";
import test from "node:test";
import {
  getAuthRedirectForRole,
  isRoleAuthorizedForPath,
} from "./redirect.ts";

test("dashboard routes follow the approved role permissions", () => {
  assert.equal(isRoleAuthorizedForPath("/dashboard/buyer", "buyer"), true);
  assert.equal(isRoleAuthorizedForPath("/dashboard/buyer", "seller"), false);
  assert.equal(isRoleAuthorizedForPath("/dashboard/buyer", "admin"), false);
  assert.equal(
    isRoleAuthorizedForPath("/dashboard/buyer/settings", "seller"),
    false,
  );
  assert.equal(isRoleAuthorizedForPath("/dashboard/seller", "seller"), true);
  assert.equal(isRoleAuthorizedForPath("/dashboard/seller", "buyer"), false);
  assert.equal(isRoleAuthorizedForPath("/dashboard/seller", "admin"), false);
  assert.equal(isRoleAuthorizedForPath("/dashboard/admin", "admin"), true);
  assert.equal(isRoleAuthorizedForPath("/dashboard/admin", "buyer"), false);
  assert.equal(isRoleAuthorizedForPath("/dashboard/admin", "seller"), false);
});

test("profile, cart and checkout apply their documented role permissions", () => {
  for (const role of ["buyer", "seller", "admin"]) {
    assert.equal(isRoleAuthorizedForPath("/profile", role), true);
  }
  assert.equal(isRoleAuthorizedForPath("/cart", "buyer"), true);
  assert.equal(isRoleAuthorizedForPath("/cart", "seller"), true);
  assert.equal(isRoleAuthorizedForPath("/cart", "admin"), false);
  assert.equal(isRoleAuthorizedForPath("/checkout", "buyer"), true);
  assert.equal(isRoleAuthorizedForPath("/checkout", "seller"), true);
  assert.equal(isRoleAuthorizedForPath("/checkout", "admin"), false);
  assert.equal(isRoleAuthorizedForPath("/orders", "buyer"), true);
  assert.equal(isRoleAuthorizedForPath("/orders/67a000000000000000000001", "seller"), true);
  assert.equal(isRoleAuthorizedForPath("/orders", "admin"), false);
});

test("login redirects unauthorized next paths to the role dashboard", () => {
  assert.equal(
    getAuthRedirectForRole("/dashboard/admin", "buyer"),
    "/dashboard/buyer",
  );
  assert.equal(
    getAuthRedirectForRole("/dashboard/seller", "seller"),
    "/dashboard/seller",
  );
  assert.equal(
    getAuthRedirectForRole("/dashboard/buyer", "seller"),
    "/dashboard/seller",
  );
  assert.equal(
    getAuthRedirectForRole("/checkout", "admin"),
    "/dashboard/admin",
  );
  assert.equal(
    getAuthRedirectForRole("/cart?buy=67a000000000000000000001", "buyer"),
    "/cart?buy=67a000000000000000000001",
  );
  assert.equal(
    getAuthRedirectForRole("/cart?buy=67a000000000000000000001", "admin"),
    "/dashboard/admin",
  );
});
