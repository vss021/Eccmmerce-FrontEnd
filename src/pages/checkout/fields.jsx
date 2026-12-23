/**
 * Small form helpers used by my auth, checkout and account pages.
 * (Candidates for components/ui — kept here because that file is shared foundation.)
 */
import { useState } from "react";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { z } from "zod";
import { Input } from "../../components/ui/index.jsx";

/** Password input with a show/hide toggle. Accepts the Field render-prop a11y props + register(). */
export function PasswordInput({ ref, className, ...props }) {
  const [show, setShow] = useState(false);
  return (
    <div className="relative">
      <Input ref={ref} type={show ? "text" : "password"} className={`pr-10 ${className || ""}`} {...props} />
      <button
        type="button"
        onClick={() => setShow((s) => !s)}
        className="absolute inset-y-0 right-0 flex w-10 items-center justify-center rounded-r-lg text-gray-500 hover:text-gray-800 focus-visible:outline-2 focus-visible:outline-green-600"
        aria-label={show ? "Hide password" : "Show password"}
        aria-pressed={show}
      >
        {show ? <FiEyeOff className="h-4 w-4" /> : <FiEye className="h-4 w-4" />}
      </button>
    </div>
  );
}

/** Same rules as the API (back-end zPassword). */
export const passwordRule = z
  .string()
  .min(8, "Password must be at least 8 characters")
  .max(72, "Password must be at most 72 characters")
  .regex(/[A-Za-z]/, "Password must contain a letter")
  .regex(/\d/, "Password must contain a number");

export const emailRule = z.string().trim().min(1, "Enter your email address").max(254).email("Enter a valid email address");

/** Only allow same-origin relative redirects (blocks //evil.com and javascript: style values). */
export function safeNext(raw, fallback = "/") {
  if (!raw || typeof raw !== "string") return fallback;
  if (!raw.startsWith("/") || raw.startsWith("//") || raw.startsWith("/\\")) return fallback;
  return raw;
}

/** Visual password strength hint (0-4). */
export function passwordScore(pw = "") {
  let s = 0;
  if (pw.length >= 8) s++;
  if (pw.length >= 12) s++;
  if (/[A-Z]/.test(pw) && /[a-z]/.test(pw)) s++;
  if (/\d/.test(pw) && /[^A-Za-z0-9]/.test(pw)) s++;
  return s;
}

export function PasswordStrength({ value }) {
  if (!value) return null;
  const score = passwordScore(value);
  const labels = ["Weak", "Weak", "Fair", "Good", "Strong"];
  const colors = ["bg-red-500", "bg-red-500", "bg-amber-500", "bg-green-500", "bg-green-600"];
  return (
    <div className="flex items-center gap-2" aria-live="polite">
      <div className="flex flex-1 gap-1" aria-hidden>
        {[0, 1, 2, 3].map((i) => (
          <span key={i} className={`h-1 flex-1 rounded-full ${i < score ? colors[score] : "bg-gray-200"}`} />
        ))}
      </div>
      <span className="text-xs text-gray-500">{labels[score]}</span>
    </div>
  );
}

/** Inline alert box. */
export function Alert({ tone = "red", title, children, className = "" }) {
  const tones = {
    red: "border-red-200 bg-red-50 text-red-800",
    amber: "border-amber-200 bg-amber-50 text-amber-900",
    green: "border-green-200 bg-green-50 text-green-800",
    blue: "border-blue-200 bg-blue-50 text-blue-800",
  };
  return (
    <div role={tone === "red" ? "alert" : "status"} className={`rounded-lg border px-3 py-2.5 text-sm ${tones[tone]} ${className}`}>
      {title && <p className="font-semibold">{title}</p>}
      {children && <div className={title ? "mt-0.5" : ""}>{children}</div>}
    </div>
  );
}
