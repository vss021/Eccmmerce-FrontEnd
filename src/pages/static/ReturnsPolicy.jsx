import { Link } from "react-router-dom";
import Seo from "../../lib/seo.jsx";

const UPDATED = "15 December 2026";

export default function ReturnsPolicy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Seo title="Returns & Refunds Policy" description="How to return a product on ShopSphere, eligible items, return windows and refund timelines." canonical="/returns-policy" />
      <article className="prose-page rounded-xl border border-gray-200 bg-white p-5 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900">Returns &amp; Refunds Policy</h1>
        <p className="mt-1 text-xs text-gray-500">Last updated: {UPDATED}</p>

        <p className="mt-4">
          We want you to love what you buy. If something isn't right, most products on ShopSphere can be returned within the return window shown on the product page.
          This policy applies to all sellers on the marketplace.
        </p>

        <h2>1. Return window</h2>
        <ul>
          <li>Most products can be returned within <strong>7 days of delivery</strong>. Some categories have a different window, which is always shown on the product page under the price.</li>
          <li>The return window is counted from the delivery date shown in your order details.</li>
        </ul>

        <h2>2. Conditions for a return</h2>
        <ul>
          <li>The product must be unused, unwashed and in its original condition, with all tags, labels, accessories, manuals, freebies and original packaging.</li>
          <li>Electronics must not be physically damaged and must be returned with the same serial / IMEI number as delivered. Please remove any screen locks and personal accounts.</li>
          <li>Footwear should be tried indoors only and returned in the original shoe box.</li>
        </ul>

        <h2>3. Non-returnable items</h2>
        <p>For hygiene, safety or regulatory reasons the following are generally not returnable unless they arrive damaged, defective, expired or different from what you ordered:</p>
        <ul>
          <li>Innerwear, lingerie, socks and swimwear</li>
          <li>Beauty, personal care and grooming products once the seal is broken</li>
          <li>Groceries, food and beverages, and other perishable items</li>
          <li>Customised or personalised products</li>
          <li>Gift cards and digital products</li>
        </ul>
        <p>Whether an item is returnable is shown on its product page.</p>

        <h2>4. How to request a return</h2>
        <ul>
          <li>Go to <Link to="/account/orders" className="text-green-700 underline">My orders</Link> and open the order.</li>
          <li>Choose the item, select “Return”, pick a reason and add photos if the item is damaged or defective.</li>
          <li>Our courier partner will pick up the item from your address, usually within 2–3 business days. Pack it securely and keep it ready.</li>
          <li>If reverse pickup is not available at your pincode, we'll ask you to self-ship the item and reimburse reasonable shipping costs as store credit.</li>
        </ul>

        <h2>5. Quality check</h2>
        <p>
          Returned items go through a quality check at pickup or at the seller's warehouse. If the item does not meet the return conditions, the return may be rejected and
          the item shipped back to you. You will be informed of the reason.
        </p>

        <h2>6. Refunds</h2>
        <ul>
          <li><strong>Prepaid orders (UPI, cards, netbanking, wallets):</strong> refunded to the original payment method within 5–7 business days after the return passes the quality check. Your bank may take additional time to reflect it.</li>
          <li><strong>Cash on delivery orders:</strong> refunded to your <Link to="/account/wallet" className="text-green-700 underline">ShopSphere wallet</Link> instantly, or to your bank account via UPI on request.</li>
          <li><strong>Wallet refunds</strong> are instant and can be used on your next purchase.</li>
          <li>Delivery and COD fees are refunded when the return is due to a damaged, defective or wrong item.</li>
        </ul>

        <h2>7. Cancellations</h2>
        <p>
          You can cancel an order free of charge before it is shipped from <Link to="/account/orders" className="text-green-700 underline">My orders</Link>. Prepaid amounts
          for cancelled orders are refunded automatically to the original payment method.
        </p>

        <h2>8. Replacements and warranty</h2>
        <p>
          Where available, you may choose a replacement instead of a refund for damaged, defective or wrong items, subject to stock. Manufacturer warranty claims after the
          return window should be raised with the brand's authorised service centre using the invoice from your order page.
        </p>

        <h2>9. Need help?</h2>
        <p>
          If you have any trouble with a return or refund, <Link to="/contact" className="text-green-700 underline">contact our support team</Link> with your order number.
          Unresolved complaints can be escalated to our Grievance Officer at <strong>grievance@shopsphere.example</strong>.
        </p>
      </article>
    </div>
  );
}
