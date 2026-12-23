import { NavLink, Outlet } from "react-router-dom";
import { FiBell, FiCreditCard, FiHeart, FiHelpCircle, FiMapPin, FiPackage, FiRotateCcw, FiShield, FiUser } from "react-icons/fi";
import { useAuth } from "../../features/hooks.js";
import { useNotificationsQuery } from "../../api/shop.js";
import { cn } from "../../lib/format.js";

const NAV = [
  { to: "/account", label: "Profile", icon: FiUser, end: true },
  { to: "/account/orders", label: "Orders", icon: FiPackage },
  { to: "/account/addresses", label: "Addresses", icon: FiMapPin },
  { to: "/account/wishlist", label: "Wishlist", icon: FiHeart },
  { to: "/account/wallet", label: "Wallet", icon: FiCreditCard },
  { to: "/account/returns", label: "Returns", icon: FiRotateCcw },
  { to: "/account/notifications", label: "Notifications", icon: FiBell, badge: "unread" },
  { to: "/account/support", label: "Support", icon: FiHelpCircle },
  { to: "/account/security", label: "Security", icon: FiShield },
];

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 17 ? "Good afternoon" : "Good evening";
}

export default function AccountLayout() {
  const { user } = useAuth();
  const { data: notif } = useNotificationsQuery(undefined, { skip: !user });
  const unread = notif?.unread || 0;
  const first = user?.fullName?.split(" ")[0] || "there";
  const initials = (user?.fullName || user?.email || "?")
    .split(/\s+/)
    .map((s) => s[0])
    .slice(0, 2)
    .join("")
    .toUpperCase();

  return (
    <div className="mx-auto max-w-7xl px-4 py-6 sm:py-8">
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <aside className="lg:sticky lg:top-36 lg:self-start">
          <div className="flex items-center gap-3 rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
            {user?.avatar?.url ? (
              <img src={user.avatar.url} alt="" className="h-12 w-12 shrink-0 rounded-full object-cover" />
            ) : (
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-green-100 text-base font-bold text-green-800" aria-hidden>
                {initials}
              </span>
            )}
            <div className="min-w-0">
              <p className="text-xs text-gray-500">{greeting()},</p>
              <p className="truncate text-base font-semibold text-gray-900">{first}</p>
              <p className="truncate text-xs text-gray-500">{user?.email}</p>
            </div>
          </div>

          <nav aria-label="Account" className="mt-4">
            {/* Mobile: horizontal scrollable tabs. Desktop: vertical list. */}
            <ul className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:rounded-xl lg:border lg:border-gray-200 lg:bg-white lg:p-2 lg:shadow-sm">
              {NAV.map(({ to, label, icon: Icon, end, badge }) => (
                <li key={to} className="shrink-0">
                  <NavLink
                    to={to}
                    end={end}
                    className={({ isActive }) =>
                      cn(
                        "flex items-center gap-2 whitespace-nowrap rounded-full border px-3 py-1.5 text-sm font-medium transition lg:rounded-lg lg:border-0 lg:px-3 lg:py-2.5",
                        isActive
                          ? "border-green-600 bg-green-600 text-white lg:bg-green-50 lg:text-green-800"
                          : "border-gray-200 bg-white text-gray-700 hover:bg-gray-50 lg:bg-transparent"
                      )
                    }
                  >
                    <Icon className="h-4 w-4 shrink-0" aria-hidden />
                    <span className="flex-1">{label}</span>
                    {badge === "unread" && unread > 0 && (
                      <span className="rounded-full bg-red-500 px-1.5 text-[10px] font-bold text-white" aria-label={`${unread} unread`}>
                        {unread > 99 ? "99+" : unread}
                      </span>
                    )}
                  </NavLink>
                </li>
              ))}
            </ul>
          </nav>
        </aside>

        <section className="min-w-0">
          <Outlet />
        </section>
      </div>
    </div>
  );
}
