/*
 * Seller hub / admin console shell + small helpers shared by the dashboard pages
 * (useConfirm, act, applyServerErrors, useParamState, useDebouncedValue, SearchInput, DetailList, SellerStatusNotice).
 */
import { useCallback, useEffect, useId, useMemo, useRef, useState } from "react";
import { Link, NavLink, Outlet, useLocation, useNavigate, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import {
  FiAlertTriangle,
  FiBarChart2,
  FiBox,
  FiChevronDown,
  FiClock,
  FiCreditCard,
  FiDollarSign,
  FiExternalLink,
  FiFileText,
  FiGrid,
  FiHome,
  FiImage,
  FiLayers,
  FiLogOut,
  FiMail,
  FiMenu,
  FiMessageSquare,
  FiPackage,
  FiPlusCircle,
  FiRotateCcw,
  FiSearch,
  FiSettings,
  FiShield,
  FiShoppingBag,
  FiStar,
  FiTag,
  FiTruck,
  FiUpload,
  FiUser,
  FiUsers,
  FiXCircle,
} from "react-icons/fi";
import { useLogoutMutation } from "../../api/auth.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import { useSellerAnalyticsQuery, useSellerProfileQuery } from "../../api/seller.js";
import { useAdminStatsQuery } from "../../api/admin.js";
import { useAuth } from "../../features/hooks.js";
import Seo from "../../lib/seo.jsx";
import { cn, date } from "../../lib/format.js";
import { Button, Drawer, ErrorState, Field, Modal, PageLoader, Textarea, Input } from "../ui/index.jsx";
import { Logo } from "./Header.jsx";

// =====================================================================================
// Shared helpers for dashboard pages
// =====================================================================================

/** Runs a mutation promise (.unwrap()), toasts success/error. Returns the result, or null on failure. */
export async function act(promise, success) {
  try {
    const res = await promise;
    const msg = typeof success === "function" ? success(res) : success || res?.message;
    if (msg) toast.success(msg);
    return res ?? true;
  } catch (e) {
    toast.error(errMsg(e));
    return null;
  }
}

/**
 * Maps a 422 `details[]` onto react-hook-form fields (paths like "pickupAddress.postalCode" / "variants.0.price").
 * `rename` maps server paths to form paths when they differ. Toasts the top-level message. Returns true if any field matched.
 */
export function applyServerErrors(err, setError, { rename = {}, known } = {}) {
  const fe = fieldErrors(err);
  let matched = false;
  for (const [path, message] of Object.entries(fe)) {
    const name = rename[path] ?? path;
    if (!name || (known && !known(name))) continue;
    setError(name, { type: "server", message: message || "Invalid value" });
    matched = true;
  }
  toast.error(matched ? "Please fix the highlighted fields" : errMsg(err));
  return matched;
}

export function useDebouncedValue(value, ms = 300) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

/**
 * URL-backed filter state (shareable, survives reload / back button).
 * const [status, setStatus] = useParamState("status", "pending"); setting a value resets `page` unless key === "page".
 */
export function useParamState(key, fallback = "") {
  const [params, setParams] = useSearchParams();
  const raw = params.get(key);
  const value = raw == null ? fallback : typeof fallback === "number" ? Number(raw) || fallback : raw;
  const set = useCallback(
    (next) => {
      setParams(
        (prev) => {
          const p = new URLSearchParams(prev);
          if (next === "" || next == null || next === fallback) p.delete(key);
          else p.set(key, String(next));
          if (key !== "page") p.delete("page");
          return p;
        },
        { replace: true }
      );
    },
    [key, fallback, setParams]
  );
  return [value, set];
}

/**
 * Search box with its own local text that commits (debounced) to onChange.
 * Re-syncs when `value` changes from outside (back button, "clear filters"). Extra props (id, aria-*) go to the input.
 */
export function SearchInput({ value, onChange, placeholder = "Search…", label = "Search", className, ...rest }) {
  const [q, setQ] = useState(value || "");
  const [seen, setSeen] = useState(value || "");
  if ((value || "") !== seen) {
    // external change: adopt it (derived-state pattern, no effect needed)
    setSeen(value || "");
    if ((value || "") !== q.trim()) setQ(value || "");
  }
  const debounced = useDebouncedValue(q.trim(), 350);
  const latest = useRef({ value, onChange });
  latest.current = { value, onChange };
  useEffect(() => {
    if (debounced !== (latest.current.value || "")) latest.current.onChange(debounced);
  }, [debounced]);
  return (
    <div className={cn("relative", className)}>
      <FiSearch className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-gray-400" aria-hidden />
      <Input type="search" aria-label={rest["aria-labelledby"] || rest.id ? undefined : label} placeholder={placeholder} {...rest} value={q} onChange={(e) => setQ(e.target.value)} className="pl-9" />
    </div>
  );
}

/** Two-column label/value list. items: [[label, value], ...] (falsy values are skipped). */
export function DetailList({ items, className }) {
  return (
    <dl className={cn("grid grid-cols-1 gap-x-6 gap-y-3 text-sm sm:grid-cols-2", className)}>
      {items
        .filter(Boolean)
        .filter(([, v]) => v !== undefined && v !== null && v !== "")
        .map(([k, v]) => (
          <div key={k} className="min-w-0">
            <dt className="text-xs font-medium uppercase tracking-wide text-gray-500">{k}</dt>
            <dd className="mt-0.5 break-words text-gray-900">{v}</dd>
          </div>
        ))}
    </dl>
  );
}

// ---------------------------------------------------------------- confirm / prompt dialog
function ConfirmDialog({ state, onClose }) {
  const input = state.input;
  const schema = useMemo(() => {
    let s = z.string().trim().max(input?.maxLength ?? 500, `Keep it under ${input?.maxLength ?? 500} characters`);
    if (input?.required) s = s.min(input.minLength ?? 3, `Enter at least ${input.minLength ?? 3} characters`);
    return z.object({ value: s });
  }, [input]);
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { value: input?.defaultValue ?? "" } });
  const submit = handleSubmit(({ value }) => onClose(input ? { value } : true));
  // When stacked on another Modal, Escape must close only this dialog: catch it in the capture phase
  // before the underlying Modal's document listener sees it.
  useEffect(() => {
    const onKey = (e) => {
      if (e.key !== "Escape") return;
      e.stopPropagation();
      onClose(false);
    };
    document.addEventListener("keydown", onKey, true);
    return () => document.removeEventListener("keydown", onKey, true);
  }, [onClose]);
  const formId = useId();
  return (
    <Modal
      open
      title={state.title || "Are you sure?"}
      size="sm"
      onClose={() => onClose(false)}
      footer={
        <>
          <Button variant="outline" onClick={() => onClose(false)}>
            {state.cancelLabel || "Cancel"}
          </Button>
          <Button type="submit" form={formId} variant={state.tone || "danger"}>
            {state.confirmLabel || "Confirm"}
          </Button>
        </>
      }
    >
      <form id={formId} onSubmit={submit} className="space-y-3" noValidate>
        {state.message && <div className="text-sm text-gray-600">{state.message}</div>}
        {input && (
          <Field label={input.label || "Reason"} required={input.required} error={errors.value?.message} hint={input.hint}>
            {(a) => (input.multiline === false ? <Input {...a} autoFocus placeholder={input.placeholder} {...register("value")} /> : <Textarea {...a} rows={3} autoFocus placeholder={input.placeholder} {...register("value")} />)}
          </Field>
        )}
      </form>
    </Modal>
  );
}

/**
 * Promise-based confirm / prompt. Render `dialog` once in the page.
 * const [confirm, dialog] = useConfirm();
 * if (!(await confirm({ title, message, confirmLabel, tone: "danger"|"primary"|"warning" }))) return;
 * const r = await confirm({ title, input: { label: "Reason", required: true, minLength: 3 } }); if (!r) return; r.value
 */
export function useConfirm() {
  const [state, setState] = useState(null);
  const confirm = useCallback((opts) => new Promise((resolve) => setState({ ...opts, resolve, key: Date.now() })), []);
  const close = useCallback((v) => {
    setState((s) => {
      s?.resolve(v);
      return null;
    });
  }, []);
  const dialog = state ? <ConfirmDialog key={state.key} state={state} onClose={close} /> : null;
  return [confirm, dialog];
}

// =====================================================================================
// Navigation
// =====================================================================================
const SELLER_NAV = [
  { group: null, items: [{ to: "/seller", label: "Dashboard", icon: FiHome, end: true }] },
  {
    group: "Catalog",
    items: [
      { to: "/seller/products", label: "Products", icon: FiBox, end: true, match: /^\/seller\/products\/(?!new|import)[^/]+$/ },
      { to: "/seller/products/new", label: "Add product", icon: FiPlusCircle },
      { to: "/seller/products/import", label: "Bulk import", icon: FiUpload },
    ],
  },
  {
    group: "Sales",
    items: [
      { to: "/seller/orders", label: "Orders", icon: FiShoppingBag, badge: "pendingFulfilment" },
      { to: "/seller/returns", label: "Returns", icon: FiRotateCcw },
      { to: "/seller/reviews", label: "Reviews & Q&A", icon: FiStar },
    ],
  },
  { group: "Money", items: [{ to: "/seller/earnings", label: "Earnings", icon: FiDollarSign }] },
  { group: "Store", items: [{ to: "/seller/settings", label: "Store settings", icon: FiSettings }] },
];

const ADMIN_NAV = [
  { group: null, items: [{ to: "/admin", label: "Dashboard", icon: FiGrid, end: true }] },
  {
    group: "Commerce",
    items: [
      { to: "/admin/orders", label: "Orders", icon: FiShoppingBag, badge: "toFulfil" },
      { to: "/admin/returns", label: "Returns", icon: FiRotateCcw, badge: "openReturns" },
      { to: "/admin/payouts", label: "Payouts", icon: FiCreditCard },
    ],
  },
  {
    group: "Catalog",
    items: [
      { to: "/admin/products", label: "Products", icon: FiBox, badge: "pendingProducts" },
      { to: "/admin/categories", label: "Categories", icon: FiLayers },
      { to: "/admin/reviews", label: "Reviews", icon: FiStar },
    ],
  },
  {
    group: "People",
    items: [
      { to: "/admin/users", label: "Users", icon: FiUsers },
      { to: "/admin/sellers", label: "Sellers", icon: FiTruck, badge: "pendingSellers" },
      { to: "/admin/tickets", label: "Support tickets", icon: FiMessageSquare, badge: "openTickets" },
    ],
  },
  {
    group: "Marketing",
    items: [
      { to: "/admin/coupons", label: "Coupons", icon: FiTag },
      { to: "/admin/banners", label: "Banners", icon: FiImage },
      { to: "/admin/subscribers", label: "Subscribers", icon: FiMail },
    ],
  },
  {
    group: "Insights",
    items: [
      { to: "/admin/reports", label: "Reports", icon: FiBarChart2 },
      { to: "/admin/audit", label: "Audit log", icon: FiFileText },
    ],
  },
];

/** Page context for the top bar: the deepest nav item whose path prefixes the URL. */
function currentPage(nav, pathname) {
  const all = nav.flatMap((g) => g.items);
  let best = null;
  for (const it of all) {
    const hit = it.match?.test(pathname) || pathname === it.to || (!it.end && pathname.startsWith(`${it.to}/`));
    if (hit && (!best || it.to.length > best.to.length)) best = it;
  }
  if (!best) best = all.find((it) => pathname.startsWith(`${it.to}/`)) || all[0];
  const detail = pathname !== best.to && !best.match?.test(pathname) && pathname.split("/").length > best.to.split("/").length;
  return { ...best, detail };
}

function NavList({ nav, badges, onNavigate, disabled }) {
  const { pathname } = useLocation();
  return (
    <nav aria-label="Dashboard" className="space-y-5 px-3 py-4">
      {nav.map((g, gi) => (
        <div key={g.group || gi}>
          {g.group && <p className="mb-1 px-3 text-[11px] font-semibold uppercase tracking-wider text-gray-400">{g.group}</p>}
          <ul className="space-y-0.5">
            {g.items.map((it) => {
              const Icon = it.icon;
              const count = it.badge ? badges?.[it.badge] : 0;
              const forceActive = it.match?.test(pathname);
              if (disabled && it.to !== nav[0].items[0].to)
                return (
                  <li key={it.to}>
                    <span className="flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-gray-400" aria-disabled="true">
                      <Icon className="h-4 w-4" aria-hidden /> {it.label}
                    </span>
                  </li>
                );
              return (
                <li key={it.to}>
                  <NavLink
                    to={it.to}
                    end={it.end}
                    onClick={onNavigate}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                        isActive || forceActive ? "bg-green-50 text-green-800" : "text-gray-700 hover:bg-gray-100 hover:text-gray-900"
                      )
                    }
                    aria-current={forceActive ? "page" : undefined}
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="flex-1 truncate">{it.label}</span>
                    {count > 0 && (
                      <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-800" aria-label={`${count} need attention`}>
                        {count > 99 ? "99+" : count}
                      </span>
                    )}
                  </NavLink>
                </li>
              );
            })}
          </ul>
        </div>
      ))}
    </nav>
  );
}

function UserMenu({ user, area }) {
  const [open, setOpen] = useState(false);
  const [logout, { isLoading }] = useLogoutMutation();
  const navigate = useNavigate();
  const box = useRef(null);
  const menuId = useId();
  useEffect(() => {
    if (!open) return;
    const onDown = (e) => !box.current?.contains(e.target) && setOpen(false);
    const onKey = (e) => {
      if (e.key === "Escape") {
        setOpen(false);
        box.current?.querySelector("button")?.focus();
      }
    };
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);
  const initials = (user.fullName || user.email || "?")
    .split(/[\s@]+/)
    .slice(0, 2)
    .map((s) => s[0]?.toUpperCase())
    .join("");
  const signOut = async () => {
    await logout();
    toast.success("Signed out");
    navigate("/", { replace: true });
  };
  const item = "flex w-full items-center gap-2 px-4 py-2 text-left text-sm text-gray-700 hover:bg-gray-50 focus:bg-gray-50 focus:outline-none";
  return (
    <div ref={box} className="relative">
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={menuId}
        className="flex items-center gap-2 rounded-full p-1 pr-2 hover:bg-gray-100"
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-green-600 text-xs font-semibold text-white" aria-hidden>
          {initials}
        </span>
        <span className="hidden max-w-[10rem] truncate text-sm font-medium text-gray-800 sm:block">{user.fullName || user.email}</span>
        <FiChevronDown className="h-4 w-4 text-gray-500" aria-hidden />
        <span className="sr-only">Account menu</span>
      </button>
      {open && (
        <div id={menuId} role="menu" className="absolute right-0 z-50 mt-2 w-60 overflow-hidden rounded-xl border border-gray-200 bg-white py-1 shadow-lg">
          <div className="border-b border-gray-100 px-4 py-2">
            <p className="truncate text-sm font-semibold text-gray-900">{user.fullName || "Account"}</p>
            <p className="truncate text-xs text-gray-500">{user.email}</p>
          </div>
          <Link role="menuitem" to="/account" className={item} onClick={() => setOpen(false)}>
            <FiUser className="h-4 w-4" aria-hidden /> My account
          </Link>
          {user.role === "admin" && area === "seller" && (
            <Link role="menuitem" to="/admin" className={item} onClick={() => setOpen(false)}>
              <FiShield className="h-4 w-4" aria-hidden /> Admin console
            </Link>
          )}
          {user.role === "admin" && area === "admin" && (
            <Link role="menuitem" to="/seller" className={item} onClick={() => setOpen(false)}>
              <FiPackage className="h-4 w-4" aria-hidden /> Seller hub
            </Link>
          )}
          <Link role="menuitem" to="/" className={item} onClick={() => setOpen(false)}>
            <FiExternalLink className="h-4 w-4" aria-hidden /> View store
          </Link>
          <button role="menuitem" type="button" className={cn(item, "border-t border-gray-100 text-red-600")} onClick={signOut} disabled={isLoading}>
            <FiLogOut className="h-4 w-4" aria-hidden /> {isLoading ? "Signing out…" : "Sign out"}
          </button>
        </div>
      )}
    </div>
  );
}

// =====================================================================================
// Seller account status (not approved)
// =====================================================================================
/** Explains a seller application's state. Used by the shell (gate) and /sell. */
export function SellerStatusNotice({ profile, compact }) {
  const s = profile?.kycStatus;
  const cfg = {
    pending: {
      icon: FiClock,
      tone: "border-amber-200 bg-amber-50 text-amber-900",
      title: "Your application is under review",
      body: `We received your application for “${profile?.storeName}”${profile?.updatedAt ? ` on ${date(profile.updatedAt)}` : ""}. Reviews usually take up to 48 hours — we'll email you as soon as there's a decision. Seller tools unlock once you're approved.`,
    },
    rejected: {
      icon: FiXCircle,
      tone: "border-red-200 bg-red-50 text-red-900",
      title: "Your application needs changes",
      body: "Your seller application was not approved. Review the notes below, update your details and re-apply.",
      action: { to: "/sell", label: "Update and re-apply" },
    },
    suspended: {
      icon: FiAlertTriangle,
      tone: "border-red-200 bg-red-50 text-red-900",
      title: "Your seller account is suspended",
      body: "Your listings are hidden from the store and seller tools are disabled. Contact support if you believe this is a mistake.",
      action: { to: "/contact", label: "Contact support" },
    },
    none: {
      icon: FiPackage,
      tone: "border-gray-200 bg-white text-gray-900",
      title: "You haven't set up a store yet",
      body: "Apply to sell on ShopSphere to unlock the seller hub.",
      action: { to: "/sell", label: "Apply to sell" },
    },
  }[s || "none"];
  if (!cfg) return null;
  const Icon = cfg.icon;
  return (
    <div role="status" className={cn("rounded-xl border p-5", cfg.tone, !compact && "sm:p-6")}>
      <div className="flex gap-3">
        <Icon className="mt-0.5 h-5 w-5 shrink-0" aria-hidden />
        <div className="min-w-0 space-y-2">
          <h2 className="font-semibold">{cfg.title}</h2>
          <p className="text-sm opacity-90">{cfg.body}</p>
          {profile?.kycNotes && (
            <p className="rounded-lg bg-white/70 px-3 py-2 text-sm">
              <span className="font-medium">Notes from our team:</span> {profile.kycNotes}
            </p>
          )}
          {cfg.action && (
            <div className="pt-1">
              <Button size="sm" variant="secondary" to={cfg.action.to}>
                {cfg.action.label}
              </Button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

// =====================================================================================
// Shell
// =====================================================================================
export default function DashboardLayout({ area = "seller" }) {
  const { user } = useAuth();
  const { pathname } = useLocation();
  const [menuOpen, setMenuOpen] = useState(false);
  const isAdminArea = area === "admin";
  const gateSeller = !isAdminArea && user?.role !== "admin";

  const profileQ = useSellerProfileQuery(undefined, { skip: isAdminArea || !user });
  const approved = !gateSeller || profileQ.data?.kycStatus === "approved";
  const sellerStats = useSellerAnalyticsQuery(7, { skip: isAdminArea || !approved || !user });
  const adminStats = useAdminStatsQuery(30, { skip: !isAdminArea || user?.role !== "admin" });
  const badges = isAdminArea ? adminStats.data?.queues : { pendingFulfilment: sellerStats.data?.pendingFulfilment };

  const nav = isAdminArea ? ADMIN_NAV : SELLER_NAV;
  const page = currentPage(nav, pathname);
  const areaName = isAdminArea ? "Admin console" : "Seller hub";
  const storeLink = !isAdminArea && profileQ.data?.slug && approved ? `/store/${profileQ.data.slug}` : "/";

  // close the mobile drawer on navigation
  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  let content = <Outlet />;
  if (gateSeller && profileQ.isLoading) content = <PageLoader />;
  else if (gateSeller && profileQ.isError) content = <ErrorState error={profileQ.error} onRetry={profileQ.refetch} />;
  else if (!approved) content = <SellerStatusNotice profile={profileQ.data} />;

  return (
    <div className="min-h-screen bg-gray-50">
      <Seo title={`${page.label} · ${areaName}`} noindex />
      <a href="#dash-main" className="sr-only focus:not-sr-only focus:fixed focus:left-2 focus:top-2 focus:z-[80] focus:rounded focus:bg-white focus:px-3 focus:py-2 focus:shadow">
        Skip to content
      </a>

      {/* desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 flex-col border-r border-gray-200 bg-white lg:flex">
        <div className="flex h-16 items-center gap-2 border-b border-gray-100 px-5">
          <Logo />
          <span className={cn("rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wide", isAdminArea ? "bg-gray-900 text-white" : "bg-green-100 text-green-800")}>
            {isAdminArea ? "Admin" : "Seller"}
          </span>
        </div>
        <div className="flex-1 overflow-y-auto">
          <NavList nav={nav} badges={badges} disabled={!approved} />
        </div>
        {!isAdminArea && profileQ.data?.storeName && (
          <div className="border-t border-gray-100 px-5 py-3 text-xs text-gray-500">
            Signed in as store <span className="font-medium text-gray-800">{profileQ.data.storeName}</span>
          </div>
        )}
      </aside>

      {/* mobile drawer */}
      <Drawer open={menuOpen} onClose={() => setMenuOpen(false)} title={areaName}>
        <NavList nav={nav} badges={badges} disabled={!approved} onNavigate={() => setMenuOpen(false)} />
      </Drawer>

      <div className="lg:pl-64">
        <header className="sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-gray-200 bg-white/95 px-4 backdrop-blur sm:px-6">
          <button type="button" className="-ml-1 rounded-lg p-2 text-gray-600 hover:bg-gray-100 lg:hidden" onClick={() => setMenuOpen(true)} aria-label="Open navigation" aria-expanded={menuOpen}>
            <FiMenu className="h-5 w-5" />
          </button>
          <nav aria-label="Breadcrumb" className="min-w-0 flex-1">
            <ol className="flex items-center gap-1.5 truncate text-sm">
              <li className="hidden text-gray-500 sm:block">{areaName}</li>
              <li className="hidden text-gray-300 sm:block" aria-hidden>
                /
              </li>
              <li className={cn("truncate font-semibold text-gray-900", page.detail && "font-medium")}>
                {page.detail ? (
                  <Link to={page.to} className="text-gray-600 hover:text-gray-900">
                    {page.label}
                  </Link>
                ) : (
                  <span aria-current="page">{page.label}</span>
                )}
              </li>
              {page.detail && (
                <>
                  <li className="text-gray-300" aria-hidden>
                    /
                  </li>
                  <li className="truncate font-semibold text-gray-900" aria-current="page">
                    Details
                  </li>
                </>
              )}
            </ol>
          </nav>
          <Link to={storeLink} className="hidden items-center gap-1.5 rounded-lg px-3 py-2 text-sm font-medium text-gray-700 hover:bg-gray-100 sm:inline-flex">
            <FiExternalLink className="h-4 w-4" aria-hidden /> {storeLink === "/" ? "View store" : "View my store"}
          </Link>
          {user && <UserMenu user={user} area={area} />}
        </header>

        <main id="dash-main" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 lg:py-8">
          {content}
        </main>
      </div>
    </div>
  );
}
