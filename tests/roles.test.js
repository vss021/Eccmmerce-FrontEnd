import { describe, it, expect } from "vitest";
import { ROLES, afterSignIn, hasRole, homeFor, nextQuery, safeNext } from "../src/routes/roles.js";

const user = { role: "user" };
const seller = { role: "seller" };
const admin = { role: "admin" };

describe("roles", () => {
  it("sends each role to its own home", () => {
    expect([user, seller, admin].map(homeFor)).toEqual(["/", "/seller", "/admin"]);
  });
  it("lets admins into every area, sellers only into theirs, guests into none", () => {
    expect([user, seller, admin, null].map((u) => hasRole(u, ROLES.SELLER))).toEqual([false, true, true, false]);
    expect([user, seller, admin, null].map((u) => hasRole(u, ROLES.ADMIN))).toEqual([false, false, true, false]);
  });
  it("prefers ?next over the role home, unless it leaves the site", () => {
    expect(afterSignIn(seller, "/checkout")).toBe("/checkout");
    expect(afterSignIn(seller, null)).toBe("/seller");
    for (const bad of ["//evil.com", "/\\evil.com", "https://evil.com", "javascript:alert(1)"]) {
      expect(safeNext(bad)).toBe("/");
      expect(afterSignIn(admin, bad)).toBe("/admin");
      expect(nextQuery(bad)).toBe("");
    }
    expect(nextQuery("/a?b=1")).toBe("?next=%2Fa%3Fb%3D1");
  });
});
