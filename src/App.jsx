import { createBrowserRouter, RouterProvider } from "react-router-dom";
import { storefrontRoutes } from "./routes/storefront.jsx";
import { sellerRoutes } from "./routes/seller.jsx";
import { adminRoutes } from "./routes/admin.jsx";

const router = createBrowserRouter([storefrontRoutes, sellerRoutes, adminRoutes]);

export default function App() {
  return <RouterProvider router={router} />;
}
