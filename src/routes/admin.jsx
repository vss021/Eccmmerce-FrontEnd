/** Admin console: role "admin" only. */
import ErrorPage from "../pages/ErrorPage.jsx";
import { RequireRole } from "./guards.jsx";
import { lazyPage } from "./lazyPage.jsx";
import { ROLES } from "./roles.js";

const DashboardLayout = lazyPage(() => import("../components/layout/DashboardLayout.jsx"));
const AdminDashboard = lazyPage(() => import("../pages/admin/Dashboard.jsx"));
const AdminUsers = lazyPage(() => import("../pages/admin/Users.jsx"));
const AdminUserDetail = lazyPage(() => import("../pages/admin/UserDetail.jsx"));
const AdminSellers = lazyPage(() => import("../pages/admin/Sellers.jsx"));
const AdminProducts = lazyPage(() => import("../pages/admin/Products.jsx"));
const AdminOrders = lazyPage(() => import("../pages/admin/Orders.jsx"));
const AdminOrderDetail = lazyPage(() => import("../pages/admin/OrderDetail.jsx"));
const AdminCategories = lazyPage(() => import("../pages/admin/Categories.jsx"));
const AdminCoupons = lazyPage(() => import("../pages/admin/Coupons.jsx"));
const AdminBanners = lazyPage(() => import("../pages/admin/Banners.jsx"));
const AdminReviews = lazyPage(() => import("../pages/admin/Reviews.jsx"));
const AdminReturns = lazyPage(() => import("../pages/admin/Returns.jsx"));
const AdminPayouts = lazyPage(() => import("../pages/admin/Payouts.jsx"));
const AdminTickets = lazyPage(() => import("../pages/admin/Tickets.jsx"));
const AdminReports = lazyPage(() => import("../pages/admin/Reports.jsx"));
const AdminAudit = lazyPage(() => import("../pages/admin/Audit.jsx"));
const AdminSubscribers = lazyPage(() => import("../pages/admin/Subscribers.jsx"));

export const adminRoutes = {
  path: "admin",
  errorElement: <ErrorPage />,
  element: <RequireRole role={ROLES.ADMIN}><DashboardLayout area="admin" /></RequireRole>,
  children: [
    { index: true, element: <AdminDashboard /> },
    { path: "users", element: <AdminUsers /> },
    { path: "users/:id", element: <AdminUserDetail /> },
    { path: "sellers", element: <AdminSellers /> },
    { path: "products", element: <AdminProducts /> },
    { path: "orders", element: <AdminOrders /> },
    { path: "orders/:id", element: <AdminOrderDetail /> },
    { path: "categories", element: <AdminCategories /> },
    { path: "coupons", element: <AdminCoupons /> },
    { path: "banners", element: <AdminBanners /> },
    { path: "reviews", element: <AdminReviews /> },
    { path: "returns", element: <AdminReturns /> },
    { path: "payouts", element: <AdminPayouts /> },
    { path: "tickets", element: <AdminTickets /> },
    { path: "reports", element: <AdminReports /> },
    { path: "audit", element: <AdminAudit /> },
    { path: "subscribers", element: <AdminSubscribers /> },
  ],
};
