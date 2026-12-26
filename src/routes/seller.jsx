/** Seller hub: role "seller" (admins may enter too). */
import ErrorPage from "../pages/ErrorPage.jsx";
import { RequireRole } from "./guards.jsx";
import { lazyPage } from "./lazyPage.jsx";
import { ROLES } from "./roles.js";

const DashboardLayout = lazyPage(() => import("../components/layout/DashboardLayout.jsx"));
const SellerDashboard = lazyPage(() => import("../pages/seller/Dashboard.jsx"));
const SellerProducts = lazyPage(() => import("../pages/seller/Products.jsx"));
const SellerProductForm = lazyPage(() => import("../pages/seller/ProductForm.jsx"));
const SellerImport = lazyPage(() => import("../pages/seller/Import.jsx"));
const SellerOrders = lazyPage(() => import("../pages/seller/Orders.jsx"));
const SellerOrderDetail = lazyPage(() => import("../pages/seller/OrderDetail.jsx"));
const SellerReturns = lazyPage(() => import("../pages/seller/Returns.jsx"));
const SellerEarnings = lazyPage(() => import("../pages/seller/Earnings.jsx"));
const SellerReviews = lazyPage(() => import("../pages/seller/Reviews.jsx"));
const SellerSettings = lazyPage(() => import("../pages/seller/Settings.jsx"));

export const sellerRoutes = {
  path: "seller",
  errorElement: <ErrorPage />,
  element: <RequireRole role={ROLES.SELLER}><DashboardLayout area="seller" /></RequireRole>,
  children: [
    { index: true, element: <SellerDashboard /> },
    { path: "products", element: <SellerProducts /> },
    { path: "products/new", element: <SellerProductForm /> },
    { path: "products/import", element: <SellerImport /> },
    { path: "products/:id", element: <SellerProductForm /> },
    { path: "orders", element: <SellerOrders /> },
    { path: "orders/:id", element: <SellerOrderDetail /> },
    { path: "returns", element: <SellerReturns /> },
    { path: "earnings", element: <SellerEarnings /> },
    { path: "reviews", element: <SellerReviews /> },
    { path: "settings", element: <SellerSettings /> },
  ],
};
