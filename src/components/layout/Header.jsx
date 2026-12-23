import { useEffect, useRef, useState } from "react";
import { Link, NavLink, useNavigate, useLocation } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { FiSearch, FiHeart, FiShoppingCart, FiUser, FiMenu, FiChevronDown, FiPackage, FiLogOut, FiGrid, FiShield, FiBell } from "react-icons/fi";
import { useCategoriesQuery, useSuggestQuery } from "../../api/catalog.js";
import { useLogoutMutation } from "../../api/auth.js";
import { useNotificationsQuery } from "../../api/shop.js";
import { useAuth, useCartCount, useWishlist } from "../../features/hooks.js";
import { Drawer, Img } from "../ui/index.jsx";
import { cn, money } from "../../lib/format.js";

export function Logo({ className }) {
  return (
    <Link to="/" className={cn("flex items-center gap-2 font-bold text-gray-900", className)} aria-label="ShopSphere home">
      <img src="/favicon.svg" alt="" className="h-8 w-8" />
      <span className="text-lg tracking-tight">
        Shop<span className="text-green-600">Sphere</span>
      </span>
    </Link>
  );
}

function useDebounced(value, ms = 250) {
  const [v, setV] = useState(value);
  useEffect(() => {
    const t = setTimeout(() => setV(value), ms);
    return () => clearTimeout(t);
  }, [value, ms]);
  return v;
}

function SearchBox({ className }) {
  const { t } = useTranslation();
  const navigate = useNavigate();
  const location = useLocation();
  const [q, setQ] = useState(() => new URLSearchParams(location.search).get("q") || "");
  const [open, setOpen] = useState(false);
  const debounced = useDebounced(q.trim());
  const { data } = useSuggestQuery(debounced, { skip: debounced.length < 2 });
  const boxRef = useRef(null);

  useEffect(() => {
    const close = (e) => !boxRef.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  const submit = (e) => {
    e.preventDefault();
    if (!q.trim()) return;
    setOpen(false);
    navigate(`/search?q=${encodeURIComponent(q.trim())}`);
  };
  const hasSuggestions = data && (data.products.length || data.categories.length || data.brands.length);

  return (
    <div ref={boxRef} className={cn("relative", className)}>
      <form onSubmit={submit} role="search" className="flex overflow-hidden rounded-lg border border-gray-300 bg-white focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-600/20">
        <input
          type="search"
          value={q}
          onChange={(e) => {
            setQ(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder={t("search_placeholder")}
          aria-label="Search products"
          className="h-10 w-full px-3 text-sm outline-none"
        />
        <button type="submit" className="px-3 text-gray-600 hover:text-green-700" aria-label="Search">
          <FiSearch className="h-5 w-5" />
        </button>
      </form>
      {open && debounced.length >= 2 && hasSuggestions ? (
        <div className="absolute left-0 right-0 top-full z-50 mt-1 overflow-hidden rounded-lg border border-gray-200 bg-white shadow-lg">
          {data.categories.map((c) => (
            <Link key={c.slug} to={`/category/${c.slug}`} onClick={() => setOpen(false)} className="block px-3 py-2 text-sm hover:bg-gray-50">
              <span className="text-gray-500">in</span> <span className="font-medium">{c.name}</span>
            </Link>
          ))}
          {data.brands.map((b) => (
            <Link key={b} to={`/search?brand=${encodeURIComponent(b)}`} onClick={() => setOpen(false)} className="block px-3 py-2 text-sm hover:bg-gray-50">
              <span className="text-gray-500">brand</span> <span className="font-medium">{b}</span>
            </Link>
          ))}
          {data.products.map((p) => (
            <Link key={p.slug} to={`/product/${p.slug}`} onClick={() => setOpen(false)} className="flex items-center gap-3 px-3 py-2 text-sm hover:bg-gray-50">
              <Img src={p.image} alt="" w={80} className="h-9 w-9 rounded object-cover" />
              <span className="line-clamp-1 flex-1">{p.name}</span>
              <span className="text-gray-600">{money(p.price)}</span>
            </Link>
          ))}
        </div>
      ) : null}
    </div>
  );
}

function UserMenu() {
  const { t } = useTranslation();
  const { user, isSeller, isAdmin } = useAuth();
  const [logout] = useLogoutMutation();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const ref = useRef(null);
  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false);
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, []);

  if (!user) {
    return (
      <Link to="/sign-in" className="inline-flex h-10 items-center gap-2 rounded-lg bg-green-600 px-4 text-sm font-medium text-white hover:bg-green-700">
        <FiUser className="h-4 w-4" /> <span className="hidden sm:inline">{t("sign_in")}</span>
      </Link>
    );
  }
  const item = "flex items-center gap-2 px-4 py-2 text-sm text-gray-700 hover:bg-gray-50";
  return (
    <div ref={ref} className="relative">
      <button type="button" onClick={() => setOpen((o) => !o)} aria-expanded={open} aria-haspopup="menu" className="flex h-10 items-center gap-2 rounded-lg px-2 hover:bg-gray-100">
        {user.avatar?.url ? <img src={user.avatar.url} alt="" className="h-7 w-7 rounded-full object-cover" /> : <FiUser className="h-5 w-5" />}
        <span className="hidden max-w-24 truncate text-sm font-medium lg:inline">{user.fullName?.split(" ")[0] || "Account"}</span>
        <FiChevronDown className="h-4 w-4" />
      </button>
      {open && (
        <div role="menu" className="absolute right-0 top-full z-50 mt-1 w-56 overflow-hidden rounded-lg border border-gray-200 bg-white py-1 shadow-lg" onClick={() => setOpen(false)}>
          <Link role="menuitem" to="/account" className={item}><FiUser /> {t("account")}</Link>
          <Link role="menuitem" to="/account/orders" className={item}><FiPackage /> {t("orders")}</Link>
          <Link role="menuitem" to="/account/wishlist" className={item}><FiHeart /> {t("wishlist")}</Link>
          {isSeller ? (
            <Link role="menuitem" to="/seller" className={item}><FiGrid /> {t("seller_dashboard")}</Link>
          ) : (
            <Link role="menuitem" to="/sell" className={item}><FiGrid /> {t("become_seller")}</Link>
          )}
          {isAdmin && <Link role="menuitem" to="/admin" className={item}><FiShield /> {t("admin_panel")}</Link>}
          <button
            role="menuitem"
            type="button"
            className={cn(item, "w-full border-t border-gray-100")}
            onClick={async () => {
              await logout();
              navigate("/");
            }}
          >
            <FiLogOut /> {t("sign_out")}
          </button>
        </div>
      )}
    </div>
  );
}

function CategoryNav() {
  const { data: cats = [] } = useCategoriesQuery();
  const [open, setOpen] = useState(null);
  return (
    <nav aria-label="Categories" className="hidden border-t border-gray-100 bg-white lg:block">
      <ul className="mx-auto flex max-w-7xl items-center gap-1 px-4">
        {cats.map((c) => (
          <li key={c._id} className="relative" onMouseEnter={() => setOpen(c._id)} onMouseLeave={() => setOpen(null)}>
            <NavLink
              to={`/category/${c.slug}`}
              onFocus={() => setOpen(c._id)}
              className={({ isActive }) => cn("flex items-center gap-1 px-3 py-2.5 text-sm font-medium hover:text-green-700", isActive ? "text-green-700" : "text-gray-700")}
              aria-haspopup={c.children?.length ? "true" : undefined}
              aria-expanded={open === c._id}
            >
              {c.name} {c.children?.length > 0 && <FiChevronDown className="h-3.5 w-3.5" />}
            </NavLink>
            {open === c._id && c.children?.length > 0 && (
              <ul className="absolute left-0 top-full z-40 min-w-48 rounded-b-lg border border-gray-200 bg-white py-1 shadow-lg">
                {c.children.map((s) => (
                  <li key={s._id}>
                    <Link to={`/category/${s.slug}`} onClick={() => setOpen(null)} className="block px-4 py-2 text-sm text-gray-700 hover:bg-gray-50 hover:text-green-700">
                      {s.name}
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
        <li className="ml-auto">
          <Link to="/deals" className="px-3 py-2.5 text-sm font-semibold text-red-600">Today's deals</Link>
        </li>
      </ul>
    </nav>
  );
}

function MobileMenu({ open, onClose }) {
  const { t, i18n } = useTranslation();
  const { data: cats = [] } = useCategoriesQuery();
  const { user, isSeller, isAdmin } = useAuth();
  const link = "block px-4 py-2.5 text-sm text-gray-800 hover:bg-gray-50";
  return (
    <Drawer open={open} onClose={onClose} title="Menu">
      <div onClick={(e) => e.target.closest("a") && onClose()}>
        {!user && <Link to="/sign-in" className={cn(link, "font-semibold text-green-700")}>{t("sign_in")} / {t("sign_up")}</Link>}
        {user && (
          <>
            <Link to="/account" className={link}>{t("account")}</Link>
            <Link to="/account/orders" className={link}>{t("orders")}</Link>
          </>
        )}
        <Link to="/account/wishlist" className={link}>{t("wishlist")}</Link>
        {isSeller && <Link to="/seller" className={link}>{t("seller_dashboard")}</Link>}
        {isAdmin && <Link to="/admin" className={link}>{t("admin_panel")}</Link>}
        <p className="mt-2 border-t px-4 pb-1 pt-3 text-xs font-semibold uppercase text-gray-500">{t("all_categories")}</p>
        {cats.map((c) => (
          <details key={c._id} className="group">
            <summary className="flex cursor-pointer list-none items-center justify-between px-4 py-2.5 text-sm font-medium">
              {c.name} <FiChevronDown className="transition group-open:rotate-180" />
            </summary>
            <Link to={`/category/${c.slug}`} className={cn(link, "pl-8 text-gray-600")}>All {c.name}</Link>
            {c.children?.map((s) => (
              <Link key={s._id} to={`/category/${s.slug}`} className={cn(link, "pl-8 text-gray-600")}>{s.name}</Link>
            ))}
          </details>
        ))}
        <div className="mt-2 flex items-center gap-2 border-t px-4 py-3 text-sm">
          {t("language")}:
          {["en", "hi"].map((l) => (
            <button key={l} type="button" onClick={() => i18n.changeLanguage(l)} className={cn("rounded px-2 py-1", i18n.language === l ? "bg-green-600 text-white" : "bg-gray-100")}>
              {l === "en" ? "English" : "हिन्दी"}
            </button>
          ))}
        </div>
        {!isSeller && <Link to="/sell" className={link}>{t("become_seller")}</Link>}
        <Link to="/help" className={link}>{t("help")}</Link>
      </div>
    </Drawer>
  );
}

export default function Header() {
  const { t } = useTranslation();
  const [menu, setMenu] = useState(false);
  const { user } = useAuth();
  const count = useCartCount();
  const wish = useWishlist();
  const { data: notif } = useNotificationsQuery(undefined, { skip: !user, pollingInterval: 60_000 });

  return (
    <header className="sticky top-0 z-50 bg-white shadow-sm">
      <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded focus:bg-white focus:px-3 focus:py-2">
        Skip to content
      </a>
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3">
        <button type="button" className="rounded-lg p-2 hover:bg-gray-100 lg:hidden" onClick={() => setMenu(true)} aria-label="Open menu">
          <FiMenu className="h-5 w-5" />
        </button>
        <Logo />
        <SearchBox className="mx-auto hidden max-w-xl flex-1 md:block" />
        <div className="ml-auto flex items-center gap-1 sm:gap-2 md:ml-0">
          {user && (
            <Link to="/account/notifications" className="relative rounded-lg p-2 hover:bg-gray-100" aria-label={`Notifications${notif?.unread ? `, ${notif.unread} unread` : ""}`}>
              <FiBell className="h-5 w-5" />
              {notif?.unread > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-red-500 px-1 text-center text-[10px] font-bold text-white">{notif.unread}</span>}
            </Link>
          )}
          <Link to="/account/wishlist" className="relative hidden rounded-lg p-2 hover:bg-gray-100 sm:block" aria-label={t("wishlist")}>
            <FiHeart className="h-5 w-5" />
            {wish.count > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-green-600 px-1 text-center text-[10px] font-bold text-white">{wish.count}</span>}
          </Link>
          <Link to="/cart" className="relative flex items-center gap-1 rounded-lg p-2 hover:bg-gray-100" aria-label={`${t("cart")}, ${count} items`}>
            <FiShoppingCart className="h-5 w-5" />
            <span className="hidden text-sm font-medium lg:inline">{t("cart")}</span>
            {count > 0 && <span className="absolute -right-0.5 -top-0.5 min-w-4 rounded-full bg-green-600 px-1 text-center text-[10px] font-bold text-white">{count}</span>}
          </Link>
          <UserMenu />
        </div>
      </div>
      <div className="px-4 pb-3 md:hidden">
        <SearchBox />
      </div>
      <CategoryNav />
      <MobileMenu open={menu} onClose={() => setMenu(false)} />
    </header>
  );
}
