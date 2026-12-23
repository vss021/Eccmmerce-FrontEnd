import { Suspense, useEffect, useState, lazy } from "react";
import { Outlet, useLocation } from "react-router-dom";
import Header from "./Header.jsx";
import Footer from "./Footer.jsx";
import { Button, PageLoader } from "../ui/index.jsx";
import { useConfigQuery } from "../../api/auth.js";

const AssistantWidget = lazy(() => import("../assistant/AssistantWidget.jsx"));

function CookieConsent() {
  const [show, setShow] = useState(() => {
    try {
      return !localStorage.getItem("ss_cookie_consent");
    } catch {
      return false;
    }
  });
  if (!show) return null;
  const decide = (v) => {
    try {
      localStorage.setItem("ss_cookie_consent", v);
    } catch {
      /* storage unavailable */
    }
    setShow(false);
  };
  return (
    <div role="dialog" aria-label="Cookie preferences" className="fixed inset-x-3 bottom-3 z-[60] mx-auto max-w-2xl rounded-xl border border-gray-200 bg-white p-4 shadow-xl sm:flex sm:items-center sm:gap-4">
      <p className="text-sm text-gray-700">
        We use essential cookies to keep you signed in and your cart working, and optional analytics cookies to improve the store.{" "}
        <a href="/privacy" className="text-green-700 underline">Learn more</a>
      </p>
      <div className="mt-3 flex shrink-0 gap-2 sm:mt-0">
        <Button size="sm" variant="outline" onClick={() => decide("essential")}>Essential only</Button>
        <Button size="sm" onClick={() => decide("all")}>Accept all</Button>
      </div>
    </div>
  );
}

function ScrollToTop() {
  const { pathname } = useLocation();
  useEffect(() => {
    window.scrollTo(0, 0); // braces matter: Chromium returns a Promise from scrollTo
  }, [pathname]);
  return null;
}

export default function StorefrontLayout() {
  const { data: config } = useConfigQuery();
  return (
    <div className="flex min-h-screen flex-col bg-gray-50">
      <ScrollToTop />
      <Header />
      <main id="main" className="flex-1">
        <Suspense fallback={<PageLoader />}>
          <Outlet />
        </Suspense>
      </main>
      <Footer />
      <CookieConsent />
      {config?.ai && (
        <Suspense fallback={null}>
          <AssistantWidget />
        </Suspense>
      )}
    </div>
  );
}
