import { describe, it, expect } from "vitest";
import { money, toPaise, discountPct, variantLabel, statusTone, imgUrl } from "../src/lib/format.js";
import reducer, { guestAdd, guestSetQty, guestRemove, guestClear, guestCartPayload } from "../src/features/guestCart.js";
import { errMsg, fieldErrors } from "../src/api/base.js";

describe("format", () => {
  it("formats paise as rupees", () => {
    expect(money(49900)).toBe("₹499");
    expect(money(12345)).toBe("₹123.45");
    expect(money(0)).toBe("₹0");
  });
  it("converts rupees input to integer paise without float drift", () => {
    expect(toPaise("19.99")).toBe(1999);
    expect(toPaise(0.1 + 0.2)).toBe(30);
  });
  it("computes discount percent", () => {
    expect(discountPct(50000, 80000)).toBe(38);
    expect(discountPct(80000, 80000)).toBe(0);
  });
  it("labels variants and maps statuses", () => {
    expect(variantLabel({ size: "M", color: "Black" })).toBe("M / Black");
    expect(statusTone("delivered")).toBe("green");
    expect(statusTone("unknown")).toBe("gray");
  });
  it("adds Cloudinary transformations only for Cloudinary URLs", () => {
    expect(imgUrl("https://res.cloudinary.com/x/image/upload/v1/a.jpg", 300)).toContain("/upload/f_auto,q_auto,w_300/");
    expect(imgUrl("https://example.com/a.jpg", 300)).toBe("https://example.com/a.jpg");
  });
});

describe("guest cart", () => {
  const line = { product: "p1", variant: "v1", qty: 2, snapshot: { name: "Tee", price: 49900 } };
  it("adds, merges, caps quantity at 10, updates and removes", () => {
    let s = reducer({ items: [] }, guestAdd(line));
    s = reducer(s, guestAdd({ ...line, qty: 9 }));
    expect(s.items).toHaveLength(1);
    expect(s.items[0].qty).toBe(10);
    s = reducer(s, guestSetQty({ product: "p1", variant: "v1", qty: 0 }));
    expect(s.items[0].qty).toBe(1);
    expect(guestCartPayload(s.items)).toEqual([{ product: "p1", variant: "v1", qty: 1 }]);
    s = reducer(s, guestRemove({ product: "p1", variant: "v1" }));
    expect(s.items).toHaveLength(0);
    s = reducer(reducer(s, guestAdd(line)), guestClear());
    expect(s.items).toEqual([]);
  });
});

describe("api error helpers", () => {
  it("prefers the server message and maps field errors", () => {
    const err = { status: 422, data: { error: { message: "Validation failed", details: [{ path: "email", message: "Invalid email" }] } } };
    expect(errMsg(err)).toBe("Validation failed");
    expect(fieldErrors(err)).toEqual({ email: "Invalid email" });
    expect(errMsg({ status: "FETCH_ERROR" })).toMatch(/connection/);
    expect(errMsg(null)).toBeNull();
  });
});
