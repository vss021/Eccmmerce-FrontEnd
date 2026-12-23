import { Link } from "react-router-dom";
import { useConfigQuery } from "../../api/auth.js";
import Seo from "../../lib/seo.jsx";
import { money } from "../../lib/format.js";

const UPDATED = "15 December 2026";

export default function ShippingPolicy() {
  const { data: config } = useConfigQuery();
  const free = money(config?.freeShippingThreshold ?? 49900);
  const fee = money(config?.shippingFee ?? 4900);
  const cod = money(config?.codFee ?? 2900);
  const codMax = money(config?.codMaxOrder ?? 1000000);

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Seo title="Shipping Policy" description={`Delivery timelines, charges and cash on delivery at ShopSphere. Free delivery on orders over ${free}.`} canonical="/shipping-policy" />
      <article className="prose-page rounded-xl border border-gray-200 bg-white p-5 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900">Shipping Policy</h1>
        <p className="mt-1 text-xs text-gray-500">Last updated: {UPDATED}</p>

        <p className="mt-4">
          ShopSphere delivers to serviceable pincodes across India through trusted courier partners. This policy explains delivery charges, timelines and
          what to expect after you place an order.
        </p>

        <h2>1. Delivery charges</h2>
        <ul>
          <li><strong>Free delivery</strong> on orders with a value of {free} or more.</li>
          <li>A delivery fee of <strong>{fee}</strong> applies to orders below {free}.</li>
          <li>A cash on delivery (COD) handling fee of <strong>{cod}</strong> applies to COD orders.</li>
          <li>All applicable charges are shown clearly at checkout before you confirm your order.</li>
        </ul>

        <h2>2. Delivery timelines</h2>
        <p>Enter your pincode on any product page to see the estimated delivery date. Typical timelines after dispatch are:</p>
        <ul>
          <li><strong>Metro cities:</strong> 2–4 business days.</li>
          <li><strong>Other cities and towns:</strong> 4–7 business days.</li>
          <li><strong>Remote areas</strong> (including parts of the North-East, Jammu &amp; Kashmir, Ladakh and island territories): 7–10 business days.</li>
        </ul>
        <p>
          Sellers usually dispatch orders within 1–2 business days. Timelines may be longer during sales, festivals, public holidays, extreme weather or other events
          beyond our control. Business days exclude Sundays and national holidays.
        </p>

        <h2>3. Cash on delivery</h2>
        <ul>
          <li>COD is available on most pincodes for orders up to {codMax}. Availability is shown when you check your pincode and at checkout.</li>
          <li>Please keep the exact amount ready. Our delivery partners may also accept UPI at the doorstep where available.</li>
          <li>Repeatedly refusing COD deliveries may lead to COD being disabled on your account.</li>
        </ul>

        <h2>4. Multi-seller orders</h2>
        <p>
          Items from different sellers are packed and shipped separately and may arrive on different days. You can track each package independently from{" "}
          <Link to="/account/orders" className="text-green-700 underline">My orders</Link>.
        </p>

        <h2>5. Tracking your order</h2>
        <p>
          Once your order is shipped we send you the courier name and tracking number by email and notification. You can view the latest status at any time from{" "}
          <Link to="/account/orders" className="text-green-700 underline">My orders</Link>.
        </p>

        <h2>6. Delivery attempts</h2>
        <p>
          Our courier partners make up to three delivery attempts. If delivery fails because the address is incorrect, the recipient is unavailable or the package is
          refused, the order is returned to the seller and any prepaid amount is refunded to the original payment method, less non-refundable delivery charges where applicable.
        </p>

        <h2>7. Damaged or tampered packages</h2>
        <p>
          Please do not accept a package that looks damaged or tampered with. If you notice damage after opening, raise a return request within the return window with
          photos, and we will arrange a replacement or refund as per our <Link to="/returns-policy" className="text-green-700 underline">Returns &amp; Refunds Policy</Link>.
        </p>

        <h2>8. International shipping</h2>
        <p>We currently deliver only within India.</p>

        <h2>9. Need help?</h2>
        <p>
          Visit our <Link to="/help" className="text-green-700 underline">Help centre</Link> or <Link to="/contact" className="text-green-700 underline">contact us</Link> with your order number and we'll be happy to help.
        </p>
      </article>
    </div>
  );
}
