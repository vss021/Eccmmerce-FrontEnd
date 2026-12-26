/** Shop, sign-in and /account pages. Public unless wrapped in <RequireAuth>. */
import StorefrontLayout from "../components/layout/StorefrontLayout.jsx";
import ErrorPage from "../pages/ErrorPage.jsx";
import { GuestOnly, RequireAuth } from "./guards.jsx";
import { lazyPage } from "./lazyPage.jsx";

const Home = lazyPage(() => import("../pages/Home.jsx"));
const ProductList = lazyPage(() => import("../pages/ProductList.jsx"));
const ProductDetail = lazyPage(() => import("../pages/ProductDetail.jsx"));
const Store = lazyPage(() => import("../pages/Store.jsx"));
const Cart = lazyPage(() => import("../pages/Cart.jsx"));
const Checkout = lazyPage(() => import("../pages/Checkout.jsx"));
const OrderSuccess = lazyPage(() => import("../pages/OrderSuccess.jsx"));
const NotFound = lazyPage(() => import("../pages/NotFound.jsx"));
const Forbidden = lazyPage(() => import("../pages/Forbidden.jsx"));
const SignIn = lazyPage(() => import("../pages/auth/SignIn.jsx"));
const SignUp = lazyPage(() => import("../pages/auth/SignUp.jsx"));
const VerifyEmail = lazyPage(() => import("../pages/auth/VerifyEmail.jsx"));
const ForgotPassword = lazyPage(() => import("../pages/auth/ForgotPassword.jsx"));
const ResetPassword = lazyPage(() => import("../pages/auth/ResetPassword.jsx"));
const AccountLayout = lazyPage(() => import("../pages/account/AccountLayout.jsx"));
const Profile = lazyPage(() => import("../pages/account/Profile.jsx"));
const Orders = lazyPage(() => import("../pages/account/Orders.jsx"));
const OrderDetail = lazyPage(() => import("../pages/account/OrderDetail.jsx"));
const Addresses = lazyPage(() => import("../pages/account/Addresses.jsx"));
const Wishlist = lazyPage(() => import("../pages/account/Wishlist.jsx"));
const Wallet = lazyPage(() => import("../pages/account/Wallet.jsx"));
const Returns = lazyPage(() => import("../pages/account/Returns.jsx"));
const Notifications = lazyPage(() => import("../pages/account/Notifications.jsx"));
const Security = lazyPage(() => import("../pages/account/Security.jsx"));
const Support = lazyPage(() => import("../pages/account/Support.jsx"));
const About = lazyPage(() => import("../pages/static/About.jsx"));
const Contact = lazyPage(() => import("../pages/static/Contact.jsx"));
const Help = lazyPage(() => import("../pages/static/Help.jsx"));
const Privacy = lazyPage(() => import("../pages/static/Privacy.jsx"));
const Terms = lazyPage(() => import("../pages/static/Terms.jsx"));
const ShippingPolicy = lazyPage(() => import("../pages/static/ShippingPolicy.jsx"));
const ReturnsPolicy = lazyPage(() => import("../pages/static/ReturnsPolicy.jsx"));
const SellerApply = lazyPage(() => import("../pages/seller/Apply.jsx"));

export const storefrontRoutes = {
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
};
