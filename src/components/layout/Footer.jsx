import { useState } from "react";
import { Link } from "react-router-dom";
import { useTranslation } from "react-i18next";
import { toast } from "react-toastify";
import { FiMail, FiPhone, FiMapPin } from "react-icons/fi";
import { useSubscribeMutation, useCategoriesQuery } from "../../api/catalog.js";
import { errMsg } from "../../api/base.js";
import { Button, Input } from "../ui/index.jsx";
import { Logo } from "./Header.jsx";
import { cn } from "../../lib/format.js";

export default function Footer() {
  const { t, i18n } = useTranslation();
  const [email, setEmail] = useState("");
  const [subscribe, { isLoading }] = useSubscribeMutation();
  const { data: cats = [] } = useCategoriesQuery();

  const onSubscribe = async (e) => {
    e.preventDefault();
    try {
      await subscribe({ email, source: "footer" }).unwrap();
      toast.success("You're subscribed! Watch your inbox for deals.");
      setEmail("");
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const col = "space-y-2 text-sm text-gray-600";
  const head = "mb-3 text-sm font-semibold text-gray-900";
  return (
    <footer className="mt-16 border-t border-gray-200 bg-gray-50">
      <div className="bg-green-700 text-white">
        <div className="mx-auto flex max-w-7xl flex-col items-start gap-4 px-4 py-8 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-xl font-bold">{t("newsletter_title")}</h2>
            <p className="text-sm text-green-100">Exclusive offers, new arrivals and price drops. No spam.</p>
          </div>
          <form onSubmit={onSubscribe} className="flex w-full max-w-md gap-2">
            <label htmlFor="nl-email" className="sr-only">Email address</label>
            <Input id="nl-email" type="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" className="text-gray-900" />
            <Button type="submit" variant="secondary" loading={isLoading}>{t("subscribe")}</Button>
          </form>
        </div>
      </div>
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-10 sm:grid-cols-2 lg:grid-cols-5">
        <div className="space-y-3 lg:col-span-2">
          <Logo />
          <p className="max-w-sm text-sm text-gray-600">India's marketplace for fashion, electronics, home and everyday essentials from verified sellers.</p>
          <ul className={col}>
            <li className="flex items-center gap-2"><FiMapPin /> Jaipur, Rajasthan, India</li>
            <li className="flex items-center gap-2"><FiPhone /> 1800-000-0000 (9am–9pm)</li>
            <li className="flex items-center gap-2"><FiMail /> support@shopsphere.example</li>
          </ul>
        </div>
        <div>
          <h3 className={head}>Shop</h3>
          <ul className={col}>
            {cats.slice(0, 6).map((c) => (
              <li key={c._id}><Link to={`/category/${c.slug}`} className="hover:text-green-700">{c.name}</Link></li>
            ))}
          </ul>
        </div>
        <div>
          <h3 className={head}>Help</h3>
          <ul className={col}>
            <li><Link to="/account/orders" className="hover:text-green-700">Track your order</Link></li>
            <li><Link to="/help" className="hover:text-green-700">FAQs</Link></li>
            <li><Link to="/shipping-policy" className="hover:text-green-700">Shipping</Link></li>
            <li><Link to="/returns-policy" className="hover:text-green-700">Returns & refunds</Link></li>
            <li><Link to="/contact" className="hover:text-green-700">Contact us</Link></li>
          </ul>
        </div>
        <div>
          <h3 className={head}>Company</h3>
          <ul className={col}>
            <li><Link to="/about" className="hover:text-green-700">About us</Link></li>
            <li><Link to="/sell" className="hover:text-green-700">Sell on ShopSphere</Link></li>
            <li><Link to="/privacy" className="hover:text-green-700">Privacy policy</Link></li>
            <li><Link to="/terms" className="hover:text-green-700">Terms of use</Link></li>
          </ul>
        </div>
      </div>
      <div className="border-t border-gray-200">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-4 text-xs text-gray-500 sm:flex-row">
          <p>© {new Date().getFullYear()} ShopSphere. All rights reserved.</p>
          <div className="flex items-center gap-2">
            <span>{t("language")}:</span>
            {["en", "hi"].map((l) => (
              <button key={l} type="button" onClick={() => i18n.changeLanguage(l)} className={cn("rounded px-2 py-0.5", i18n.language === l ? "bg-green-600 text-white" : "bg-gray-200")}>
                {l === "en" ? "English" : "हिन्दी"}
              </button>
            ))}
            <span className="ml-3">Secure payments · UPI · Cards · Netbanking · COD</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
