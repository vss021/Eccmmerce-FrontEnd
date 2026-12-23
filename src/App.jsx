import { lazy, Suspense } from "react";
import { createBrowserRouter, RouterProvider } from "react-router-dom";
import StorefrontLayout from "./components/layout/StorefrontLayout.jsx";
import { RequireAuth, RequireRole, GuestOnly } from "./routes/guards.jsx";
import { PageLoader } from "./components/ui/index.jsx";
import ErrorPage from "./pages/ErrorPage.jsx";

/** Lazy page component, created once at module load so it is never re-created on render. */
const lz = (factory) => {
  const C = lazy(factory);
  const Page = (props) => (
    <Suspense fallback={<PageLoader />}>
      <C {...props} />
    </Suspense>
  );
  return Page;
};

// ---- storefront ----
const Home = lz(() => import("./pages/Home.jsx"));
const ProductList = lz(() => import("./pages/ProductList.jsx"));
const ProductDetail = lz(() => import("./pages/ProductDetail.jsx"));
const Store = lz(() => import("./pages/Store.jsx"));
const Cart = lz(() => import("./pages/Cart.jsx"));
const Checkout = lz(() => import("./pages/Checkout.jsx"));
const OrderSuccess = lz(() => import("./pages/OrderSuccess.jsx"));
const NotFound = lz(() => import("./pages/NotFound.jsx"));
const Forbidden = lz(() => import("./pages/Forbidden.jsx"));
// ---- auth ----
const SignIn = lz(() => import("./pages/auth/SignIn.jsx"));
const SignUp = lz(() => import("./pages/auth/SignUp.jsx"));
const VerifyEmail = lz(() => import("./pages/auth/VerifyEmail.jsx"));
const ForgotPassword = lz(() => import("./pages/auth/ForgotPassword.jsx"));
const ResetPassword = lz(() => import("./pages/auth/ResetPassword.jsx"));
// ---- account ----
const AccountLayout = lz(() => import("./pages/account/AccountLayout.jsx"));
const Profile = lz(() => import("./pages/account/Profile.jsx"));
const Orders = lz(() => import("./pages/account/Orders.jsx"));
const OrderDetail = lz(() => import("./pages/account/OrderDetail.jsx"));
const Addresses = lz(() => import("./pages/account/Addresses.jsx"));
const Wishlist = lz(() => import("./pages/account/Wishlist.jsx"));
const Wallet = lz(() => import("./pages/account/Wallet.jsx"));
const Returns = lz(() => import("./pages/account/Returns.jsx"));
const Notifications = lz(() => import("./pages/account/Notifications.jsx"));
const Security = lz(() => import("./pages/account/Security.jsx"));
const Support = lz(() => import("./pages/account/Support.jsx"));
// ---- static ----
const About = lz(() => import("./pages/static/About.jsx"));
const Contact = lz(() => import("./pages/static/Contact.jsx"));
const Help = lz(() => import("./pages/static/Help.jsx"));
const Privacy = lz(() => import("./pages/static/Privacy.jsx"));
const Terms = lz(() => import("./pages/static/Terms.jsx"));
const ShippingPolicy = lz(() => import("./pages/static/ShippingPolicy.jsx"));
const ReturnsPolicy = lz(() => import("./pages/static/ReturnsPolicy.jsx"));
// ---- seller ----
const DashboardLayout = (area) => lz(() => import("./components/layout/DashboardLayout.jsx").then((m) => ({ default: () => <m.default area={area} /> })));
const SellerApply = lz(() => import("./pages/seller/Apply.jsx"));
const SellerDashboard = lz(() => import("./pages/seller/Dashboard.jsx"));
const SellerProducts = lz(() => import("./pages/seller/Products.jsx"));
const SellerProductForm = lz(() => import("./pages/seller/ProductForm.jsx"));
const SellerImport = lz(() => import("./pages/seller/Import.jsx"));
const SellerOrders = lz(() => import("./pages/seller/Orders.jsx"));
const SellerOrderDetail = lz(() => import("./pages/seller/OrderDetail.jsx"));
const SellerReturns = lz(() => import("./pages/seller/Returns.jsx"));
const SellerEarnings = lz(() => import("./pages/seller/Earnings.jsx"));
const SellerReviews = lz(() => import("./pages/seller/Reviews.jsx"));
const SellerSettings = lz(() => import("./pages/seller/Settings.jsx"));
// ---- admin ----
const AdminDashboard = lz(() => import("./pages/admin/Dashboard.jsx"));
const AdminUsers = lz(() => import("./pages/admin/Users.jsx"));
const AdminUserDetail = lz(() => import("./pages/admin/UserDetail.jsx"));
const AdminSellers = lz(() => import("./pages/admin/Sellers.jsx"));
const AdminProducts = lz(() => import("./pages/admin/Products.jsx"));
const AdminOrders = lz(() => import("./pages/admin/Orders.jsx"));
const AdminOrderDetail = lz(() => import("./pages/admin/OrderDetail.jsx"));
const AdminCategories = lz(() => import("./pages/admin/Categories.jsx"));
const AdminCoupons = lz(() => import("./pages/admin/Coupons.jsx"));
const AdminBanners = lz(() => import("./pages/admin/Banners.jsx"));
const AdminReviews = lz(() => import("./pages/admin/Reviews.jsx"));
const AdminReturns = lz(() => import("./pages/admin/Returns.jsx"));
const AdminPayouts = lz(() => import("./pages/admin/Payouts.jsx"));
const AdminTickets = lz(() => import("./pages/admin/Tickets.jsx"));
const AdminReports = lz(() => import("./pages/admin/Reports.jsx"));
const AdminAudit = lz(() => import("./pages/admin/Audit.jsx"));
const AdminSubscribers = lz(() => import("./pages/admin/Subscribers.jsx"));

const SellerShell = DashboardLayout("seller");
const AdminShell = DashboardLayout("admin");

export const routes = [
  {
    element: <StorefrontLayout />,
    errorElement: <ErrorPage />,
    children: [
      { index: true, element: <Home /> },
      { path: "search", element: <ProductList /> },
      { path: "deals", element: <ProductList /> },
      { path: "category/:slug", element: <ProductList /> },
      { path: "product/:slug", element: <ProductDetail /> },
      { path: "store/:slug", element: <Store /> },
      { path: "cart", element: <Cart /> },
      { path: "checkout", element: <RequireAuth><Checkout /></RequireAuth> },
      { path: "order-success/:id", element: <RequireAuth><OrderSuccess /></RequireAuth> },
      { path: "sign-in", element: <GuestOnly><SignIn /></GuestOnly> },
      { path: "sign-up", element: <GuestOnly><SignUp /></GuestOnly> },
      { path: "verify-email", element: <VerifyEmail /> },
      { path: "forgot-password", element: <ForgotPassword /> },
      { path: "reset-password/:token", element: <ResetPassword /> },
      {
        path: "account",
        element: <RequireAuth><AccountLayout /></RequireAuth>,
        children: [
          { index: true, element: <Profile /> },
          { path: "orders", element: <Orders /> },
          { path: "orders/:id", element: <OrderDetail /> },
          { path: "addresses", element: <Addresses /> },
          { path: "wishlist", element: <Wishlist /> },
          { path: "wallet", element: <Wallet /> },
          { path: "returns", element: <Returns /> },
          { path: "notifications", element: <Notifications /> },
          { path: "security", element: <Security /> },
          { path: "support", element: <Support /> },
        ],
      },
      { path: "sell", element: <SellerApply /> },
      { path: "about", element: <About /> },
      { path: "contact", element: <Contact /> },
      { path: "help", element: <Help /> },
      { path: "privacy", element: <Privacy /> },
      { path: "terms", element: <Terms /> },
      { path: "shipping-policy", element: <ShippingPolicy /> },
      { path: "returns-policy", element: <ReturnsPolicy /> },
      { path: "forbidden", element: <Forbidden /> },
      { path: "*", element: <NotFound /> },
    ],
  },
  {
    path: "seller",
    errorElement: <ErrorPage />,
    element: <RequireRole roles={["seller"]}><SellerShell /></RequireRole>,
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
  },
  {
    path: "admin",
    errorElement: <ErrorPage />,
    element: <RequireRole roles={["admin"]}><AdminShell /></RequireRole>,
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
  },
];

const router = createBrowserRouter(routes);

export default function App() {
  return <RouterProvider router={router} />;
}

