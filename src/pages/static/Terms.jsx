import { Link } from "react-router-dom";
import Seo from "../../lib/seo.jsx";

const UPDATED = "15 December 2026";

export default function Terms() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Seo title="Terms of Use" description="The terms and conditions that govern your use of the ShopSphere marketplace as a buyer or seller." canonical="/terms" />
      <article className="prose-page rounded-xl border border-gray-200 bg-white p-5 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900">Terms of Use</h1>
        <p className="mt-1 text-xs text-gray-500">Last updated: {UPDATED}</p>

        <p className="mt-4">
          These Terms of Use (“Terms”) govern your access to and use of the ShopSphere website, mobile site and services (the “Platform”). Please read them carefully. By
          creating an account, browsing or placing an order you agree to these Terms, our <Link to="/privacy" className="text-green-700 underline">Privacy Policy</Link>,{" "}
          <Link to="/shipping-policy" className="text-green-700 underline">Shipping Policy</Link> and <Link to="/returns-policy" className="text-green-700 underline">Returns &amp; Refunds Policy</Link>.
          If you do not agree, please do not use the Platform.
        </p>

        <h2>1. About the marketplace</h2>
        <p>
          ShopSphere is an online marketplace operating as an “intermediary” under the Information Technology Act, 2000 and a “marketplace e-commerce entity” under the
          Consumer Protection (E-Commerce) Rules, 2020. Products are listed and sold by independent third-party sellers. The contract of sale is between you and the
          seller; ShopSphere facilitates the transaction, payment collection, delivery and customer support. Seller details are shown on every product page and invoice.
        </p>

        <h2>2. Eligibility and accounts</h2>
        <ul>
          <li>You must be at least 18 years old and capable of entering into a binding contract under the Indian Contract Act, 1872.</li>
          <li>You are responsible for keeping your password confidential and for all activity under your account. Tell us immediately if you suspect unauthorised use.</li>
          <li>The information you provide must be accurate and current. We may suspend accounts that provide false information or misuse the Platform.</li>
        </ul>

        <h2>3. Prices, offers and payments</h2>
        <ul>
          <li>All prices are in Indian Rupees (₹) and inclusive of applicable GST unless stated otherwise. Delivery and cash-on-delivery fees, if any, are shown at checkout before you pay.</li>
          <li>Prices and availability are set by sellers and can change without notice. If an item is listed at a clearly incorrect price due to a technical error, the seller or ShopSphere may cancel the order and issue a full refund.</li>
          <li>Coupons and offers are subject to their own terms, cannot be exchanged for cash and may be withdrawn at any time.</li>
          <li>Payments are processed by RBI-authorised payment aggregators. By paying you also agree to their terms. Cash on delivery is available on eligible orders and pincodes.</li>
        </ul>

        <h2>4. Orders and cancellations</h2>
        <p>
          An order is an offer to buy. It is accepted when the seller confirms and ships it. We or the seller may decline or cancel an order for reasons including stock
          unavailability, pricing errors, suspected fraud or delivery restrictions; any amount paid will be refunded. You can cancel an order from{" "}
          <Link to="/account/orders" className="text-green-700 underline">My orders</Link> free of charge until it has been shipped.
        </p>

        <h2>5. Delivery, returns and refunds</h2>
        <p>
          Delivery timelines are estimates. Returns and refunds are governed by our Returns &amp; Refunds Policy and the return window shown on each product page. Products
          marked non-returnable cannot be returned except when they are damaged, defective or different from what was ordered.
        </p>

        <h2>6. Reviews and user content</h2>
        <ul>
          <li>Reviews, ratings, questions, answers and photos must be honest, based on your own experience and must not be abusive, defamatory, obscene, misleading or infringe anyone's rights.</li>
          <li>Paid, incentivised or fake reviews are prohibited. We may remove content and suspend accounts that violate these rules.</li>
          <li>You grant ShopSphere a non-exclusive, royalty-free, worldwide licence to display and use content you submit on the Platform and in related marketing.</li>
        </ul>

        <h2>7. Prohibited use</h2>
        <p>You agree not to:</p>
        <ul>
          <li>Use the Platform for any unlawful purpose or to buy products for unlawful resale.</li>
          <li>Interfere with the Platform's security, scrape it with automated tools, or attempt to access data you are not authorised to access.</li>
          <li>Impersonate any person, or create multiple accounts to abuse offers, referrals or returns.</li>
          <li>Upload viruses or any content that is harmful, harassing, hateful or that violates the Information Technology (Intermediary Guidelines and Digital Media Ethics Code) Rules, 2021.</li>
        </ul>

        <h2>8. Sellers</h2>
        <p>
          Sellers must complete KYC verification, hold all licences required for the products they sell, comply with the Legal Metrology (Packaged Commodities) Rules,
          display accurate product information including country of origin, and honour orders, warranties and the returns policy. Additional seller terms apply and are
          accepted during seller registration.
        </p>

        <h2>9. AI features</h2>
        <p>
          Certain features use artificial intelligence to generate content such as review summaries and shopping assistant replies. AI output is provided for convenience,
          is labelled as such and may be inaccurate or incomplete. Always check the product page, price and policies before purchasing.
        </p>

        <h2>10. Intellectual property</h2>
        <p>
          The Platform, its design, logos and software are owned by or licensed to ShopSphere. Product images and descriptions belong to their respective sellers or brand
          owners. If you believe content on the Platform infringes your rights, write to us via the <Link to="/contact" className="text-green-700 underline">contact page</Link> with details.
        </p>

        <h2>11. Limitation of liability</h2>
        <p>
          To the maximum extent permitted by law, ShopSphere is not liable for indirect, incidental or consequential losses arising from your use of the Platform. Our total
          liability for any claim relating to an order is limited to the amount you paid for that order. Nothing in these Terms limits your rights under the Consumer
          Protection Act, 2019.
        </p>

        <h2>12. Governing law and disputes</h2>
        <p>
          These Terms are governed by the laws of India. Disputes will first be addressed through our grievance process. Unresolved disputes are subject to the jurisdiction
          of competent courts or consumer commissions in India.
        </p>

        <h2>13. Grievance redressal</h2>
        <p>
          In accordance with the Consumer Protection (E-Commerce) Rules, 2020 and the IT Rules, 2021, you may contact our Grievance Officer at{" "}
          <strong>grievance@shopsphere.example</strong>. Complaints are acknowledged within 48 hours and resolved within one month of receipt.
        </p>

        <h2>14. Changes</h2>
        <p>We may revise these Terms from time to time. Continued use of the Platform after changes take effect means you accept the revised Terms.</p>
      </article>
    </div>
  );
}
