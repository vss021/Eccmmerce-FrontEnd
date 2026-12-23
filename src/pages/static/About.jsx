import { FiShield, FiTruck, FiUsers, FiHeart, FiShoppingBag, FiRotateCcw } from "react-icons/fi";
import { Button } from "../../components/ui/index.jsx";
import Seo from "../../lib/seo.jsx";

const VALUES = [
  { icon: FiUsers, title: "Verified sellers", text: "Every seller completes KYC and GST verification before listing a single product." },
  { icon: FiShield, title: "Safe payments", text: "UPI, cards, netbanking and cash on delivery through RBI-authorised payment partners." },
  { icon: FiTruck, title: "Reliable delivery", text: "Delivery estimates for your pincode before you buy, and tracking for every package." },
  { icon: FiRotateCcw, title: "Easy returns", text: "Doorstep pickup and quick refunds to your bank or instantly to your wallet." },
];

export default function About() {
  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:py-12">
      <Seo title="About us" description="ShopSphere is an Indian online marketplace connecting shoppers with verified independent sellers for fashion, electronics, home, beauty and groceries." canonical="/about" />

      <section className="rounded-2xl bg-gradient-to-br from-green-600 to-emerald-500 px-6 py-10 text-white sm:px-10 sm:py-14">
        <p className="text-sm font-semibold uppercase tracking-wide text-green-100">About ShopSphere</p>
        <h1 className="mt-2 max-w-2xl text-2xl font-bold leading-tight sm:text-4xl">A marketplace built for Indian shoppers and the sellers who serve them</h1>
        <p className="mt-4 max-w-2xl text-sm text-green-50 sm:text-base">
          We bring together thousands of products from independent businesses — from handloom weavers and home kitchens to electronics brands — and make them easy to
          discover, trust and buy, wherever you live.
        </p>
      </section>

      <section className="prose-page mt-10 grid gap-8 md:grid-cols-2">
        <div>
          <h2>Our story</h2>
          <p>
            ShopSphere started with a simple idea: small and mid-sized Indian businesses make wonderful products, but reaching customers online is hard and expensive.
            We built a marketplace that handles the difficult parts — payments, logistics, returns, invoicing and customer support — so sellers can focus on what they
            do best.
          </p>
          <p className="mt-3">
            For shoppers, that means more choice, honest prices and the confidence that comes from verified sellers, genuine reviews and a clear returns policy.
          </p>
        </div>
        <div>
          <h2>What we stand for</h2>
          <ul>
            <li>Transparent pricing — MRP, discount and all fees shown upfront, inclusive of GST.</li>
            <li>Genuine reviews — only verified buyers can review a product.</li>
            <li>Respect for your data — we follow the Digital Personal Data Protection Act, 2023 and never sell your personal data.</li>
            <li>Fair terms for sellers — timely payouts and clear, published commission rates.</li>
          </ul>
        </div>
      </section>

      <section aria-labelledby="about-why" className="mt-12">
        <h2 id="about-why" className="mb-4 text-xl font-bold text-gray-900">Why shop with us</h2>
        <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {VALUES.map(({ icon: Icon, title, text }) => (
            <li key={title} className="rounded-xl border border-gray-200 bg-white p-5">
              <span className="flex h-10 w-10 items-center justify-center rounded-full bg-green-50 text-green-700"><Icon className="h-5 w-5" aria-hidden /></span>
              <h3 className="mt-3 font-semibold text-gray-900">{title}</h3>
              <p className="mt-1 text-sm text-gray-600">{text}</p>
            </li>
          ))}
        </ul>
      </section>

      <section className="mt-12 grid gap-4 sm:grid-cols-2">
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <FiShoppingBag className="h-6 w-6 text-green-600" aria-hidden />
          <h2 className="mt-2 text-lg font-semibold text-gray-900">Start shopping</h2>
          <p className="mt-1 text-sm text-gray-600">Explore today's best deals across fashion, electronics, home and more.</p>
          <Button to="/deals" className="mt-4">See today's deals</Button>
        </div>
        <div className="rounded-xl border border-gray-200 bg-white p-6">
          <FiHeart className="h-6 w-6 text-green-600" aria-hidden />
          <h2 className="mt-2 text-lg font-semibold text-gray-900">Sell on ShopSphere</h2>
          <p className="mt-1 text-sm text-gray-600">Reach customers across India with simple onboarding, fast payouts and seller tools.</p>
          <Button to="/sell" variant="outline" className="mt-4">Become a seller</Button>
        </div>
      </section>
    </div>
  );
}
