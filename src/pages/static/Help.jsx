import { useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronDown, FiPackage, FiCreditCard, FiTruck, FiRotateCcw, FiUser, FiShoppingBag, FiSearch, FiMessageSquare } from "react-icons/fi";
import { useConfigQuery } from "../../api/auth.js";
import { Button, Input } from "../../components/ui/index.jsx";
import Seo from "../../lib/seo.jsx";
import { money } from "../../lib/format.js";

const L = ({ to, children }) => (
  <Link to={to} className="font-medium text-green-700 underline">
    {children}
  </Link>
);

function groups({ free, fee, cod }) {
  return [
    {
      id: "orders",
      title: "Orders",
      icon: FiPackage,
      faqs: [
        { q: "How do I track my order?", a: <>Go to <L to="/account/orders">My orders</L> and open the order. Once shipped, you'll see the courier name, tracking number and the latest status for each package.</> },
        { q: "Can I cancel my order?", a: <>Yes. You can cancel any item free of charge until it has been shipped, from <L to="/account/orders">My orders</L>. Prepaid amounts are refunded automatically to the original payment method.</> },
        { q: "Why did my order arrive in multiple packages?", a: "Items from different sellers, or from different warehouses, are shipped separately. Each package can be tracked on its own." },
        { q: "Can I change my delivery address after ordering?", a: "Address changes aren't possible once an order is placed, to protect against fraud. You can cancel before shipping and place a new order with the correct address." },
        { q: "Where can I download my invoice?", a: <>Open the order in <L to="/account/orders">My orders</L> and choose “Download invoice”. Invoices are GST-compliant and issued by the seller.</> },
      ],
    },
    {
      id: "payments",
      title: "Payments",
      icon: FiCreditCard,
      faqs: [
        { q: "What payment methods are accepted?", a: "UPI, credit and debit cards (Visa, Mastercard, RuPay), netbanking, popular wallets, your ShopSphere wallet balance, and cash on delivery on eligible orders." },
        { q: "Is it safe to pay on ShopSphere?", a: "Yes. Payments are processed by RBI-authorised payment gateways over encrypted connections. We never see or store your card number, CVV or UPI PIN." },
        { q: "Money was debited but my order failed. What now?", a: "Don't worry — if the payment didn't complete, the amount is automatically reversed by your bank, usually within 5–7 business days. If it doesn't arrive, contact us with the transaction reference." },
        { q: "Is there a fee for cash on delivery?", a: `A handling fee of ${cod} applies to COD orders. It's shown at checkout before you place the order.` },
        { q: "How do coupons work?", a: "Enter the coupon code at checkout. Each coupon has its own minimum order value, validity and usage limit, and only one coupon can be applied per order." },
      ],
    },
    {
      id: "shipping",
      title: "Shipping & delivery",
      icon: FiTruck,
      faqs: [
        { q: "How much does delivery cost?", a: `Delivery is free on orders of ${free} or more. A fee of ${fee} applies to smaller orders.` },
        { q: "How long will delivery take?", a: <>Usually 2–4 business days in metro cities and 4–7 days elsewhere; remote areas can take up to 10 days. Enter your pincode on any product page for an exact estimate. See our <L to="/shipping-policy">Shipping Policy</L>.</> },
        { q: "Do you deliver to my pincode?", a: "Use the pincode checker on the product page — it shows whether we deliver to you, the expected date and whether cash on delivery is available." },
        { q: "Do you ship outside India?", a: "Not at the moment. We currently deliver only within India." },
      ],
    },
    {
      id: "returns",
      title: "Returns & refunds",
      icon: FiRotateCcw,
      faqs: [
        { q: "How do I return a product?", a: <>Open the order in <L to="/account/orders">My orders</L>, select the item and choose “Return”. A courier will pick it up from your address. Track the request in <L to="/account/returns">My returns</L>.</> },
        { q: "What is the return window?", a: "Most products can be returned within 7 days of delivery. The exact window, or whether an item is non-returnable, is shown on each product page." },
        { q: "When will I get my refund?", a: "Prepaid orders are refunded to the original payment method within 5–7 business days after the return passes quality check. Refunds to your ShopSphere wallet are instant." },
        { q: "Which items can't be returned?", a: <>Innerwear, opened beauty and personal care products, groceries and perishables, and personalised items, unless they arrive damaged or defective. See the <L to="/returns-policy">Returns Policy</L>.</> },
      ],
    },
    {
      id: "account",
      title: "Account & security",
      icon: FiUser,
      faqs: [
        { q: "I forgot my password. How do I reset it?", a: <>Use <L to="/forgot-password">Forgot password</L> on the sign-in page. We'll email you a secure link to set a new password.</> },
        { q: "How do I enable two-step verification?", a: <>Go to <L to="/account/security">Security</L> in your account to turn on two-step verification and see devices where you're signed in.</> },
        { q: "How do I update my email, phone or addresses?", a: <>Edit your details in <L to="/account">My account</L> and manage saved addresses in <L to="/account/addresses">Addresses</L>.</> },
        { q: "How can I delete my account or download my data?", a: <>You can request access to, correction or erasure of your personal data under the DPDP Act, 2023 by <L to="/contact">contacting us</L>. See our <L to="/privacy">Privacy Policy</L>.</> },
      ],
    },
    {
      id: "selling",
      title: "Selling on ShopSphere",
      icon: FiShoppingBag,
      faqs: [
        { q: "How do I become a seller?", a: <>Apply from <L to="/sell">Sell on ShopSphere</L>. You'll need a PAN, GSTIN (for most categories), a bank account and a pickup address. Applications are usually reviewed within 2 business days.</> },
        { q: "When do sellers get paid?", a: "Payouts for delivered orders are settled to your verified bank account on a regular cycle after the return window closes, minus the published commission and fees." },
        { q: "Who handles shipping?", a: "Our logistics partners pick up orders from your address. You pack the order and print the shipping label from the seller dashboard." },
        { q: "Can I upload products in bulk?", a: "Yes. The seller dashboard supports CSV import for adding many products at once, and an AI listing assistant can help draft titles and descriptions." },
      ],
    },
  ];
}

const text = (node) => (typeof node === "string" ? node : "");

export default function Help() {
  const { data: config } = useConfigQuery();
  const [query, setQuery] = useState("");
  const all = groups({ free: money(config?.freeShippingThreshold ?? 49900), fee: money(config?.shippingFee ?? 4900), cod: money(config?.codFee ?? 2900) });
  const term = query.trim().toLowerCase();
  const shown = term ? all.map((g) => ({ ...g, faqs: g.faqs.filter((f) => f.q.toLowerCase().includes(term) || text(f.a).toLowerCase().includes(term)) })).filter((g) => g.faqs.length) : all;

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <Seo title="Help centre" description="Answers to common questions about orders, payments, delivery, returns, your account and selling on ShopSphere." canonical="/help" />
      <div className="rounded-2xl bg-green-700 px-5 py-8 text-center text-white sm:px-10 sm:py-12">
        <h1 className="text-2xl font-bold sm:text-3xl">How can we help?</h1>
        <p className="mt-1 text-sm text-green-100">Find quick answers to the most common questions.</p>
        <div className="relative mx-auto mt-5 max-w-lg">
          <label htmlFor="help-q" className="sr-only">Search help articles</label>
          <FiSearch className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" aria-hidden />
          <Input id="help-q" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder="e.g. refund, cancel, COD" className="h-11 pl-9 text-gray-900" />
        </div>
      </div>

      <nav aria-label="Help topics" className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        {all.map(({ id, title, icon: Icon }) => (
          <a key={id} href={`#${id}`} className="flex flex-col items-center gap-2 rounded-xl border border-gray-200 bg-white p-4 text-center text-sm font-medium text-gray-800 hover:border-green-600 hover:text-green-700">
            <Icon className="h-6 w-6 text-green-600" aria-hidden />
            {title}
          </a>
        ))}
      </nav>

      <div className="mt-8 space-y-8" aria-live="polite">
        {shown.length === 0 && <p className="rounded-xl border border-dashed border-gray-300 bg-white p-8 text-center text-sm text-gray-600">No answers match “{query}”. Try another word, or contact us below.</p>}
        {shown.map((g) => (
          <section key={g.id} id={g.id} aria-labelledby={`${g.id}-h`} className="scroll-mt-32">
            <h2 id={`${g.id}-h`} className="mb-3 flex items-center gap-2 text-lg font-bold text-gray-900">
              <g.icon className="text-green-600" aria-hidden /> {g.title}
            </h2>
            <div className="divide-y divide-gray-100 overflow-hidden rounded-xl border border-gray-200 bg-white">
              {g.faqs.map((f) => (
                <details key={f.q} className="group" open={Boolean(term) || undefined}>
                  <summary className="flex cursor-pointer list-none items-center justify-between gap-4 px-4 py-3.5 text-sm font-medium text-gray-900 hover:bg-gray-50 [&::-webkit-details-marker]:hidden">
                    {f.q}
                    <FiChevronDown className="shrink-0 text-gray-500 transition group-open:rotate-180" aria-hidden />
                  </summary>
                  <div className="px-4 pb-4 text-sm leading-6 text-gray-700">{f.a}</div>
                </details>
              ))}
            </div>
          </section>
        ))}
      </div>

      <div className="mt-10 flex flex-col items-center gap-3 rounded-xl border border-gray-200 bg-white p-6 text-center sm:flex-row sm:justify-between sm:text-left">
        <div className="flex items-center gap-3">
          <FiMessageSquare className="h-8 w-8 shrink-0 text-green-600" aria-hidden />
          <div>
            <h2 className="font-semibold text-gray-900">Still need help?</h2>
            <p className="text-sm text-gray-600">Our support team usually replies within 24 hours.</p>
          </div>
        </div>
        <Button to="/contact">Contact support</Button>
      </div>
    </div>
  );
}
