import { Link } from "react-router-dom";
import Seo from "../../lib/seo.jsx";

const UPDATED = "15 December 2026";

export default function Privacy() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Seo title="Privacy Policy" description="How ShopSphere collects, uses, shares and protects your personal data, and your rights under the Digital Personal Data Protection Act, 2023." canonical="/privacy" />
      <article className="prose-page rounded-xl border border-gray-200 bg-white p-5 sm:p-8">
        <h1 className="text-2xl font-bold text-gray-900">Privacy Policy</h1>
        <p className="mt-1 text-xs text-gray-500">Last updated: {UPDATED}</p>

        <p className="mt-4">
          ShopSphere (“ShopSphere”, “we”, “us”) operates an online marketplace that connects buyers with independent sellers across India. This Privacy Policy explains how we
          collect, use, share, store and protect your personal data when you use our website, mobile site and related services (the “Platform”). We process personal data
          in accordance with the Digital Personal Data Protection Act, 2023 (“DPDP Act”), the Information Technology Act, 2000 and the rules made under them. By using the
          Platform, or by giving consent where we ask for it, you agree to the processing described here.
        </p>

        <h2>1. Who is responsible for your data</h2>
        <p>
          For data collected through the Platform, ShopSphere acts as the <strong>Data Fiduciary</strong>. When you buy from a seller, that seller also receives the details
          needed to fulfil your order (such as your name, delivery address and phone number) and is independently responsible for using them only for that purpose.
        </p>

        <h2>2. Personal data we collect</h2>
        <ul>
          <li><strong>Account data:</strong> name, email address, mobile number, password (stored only as a secure hash) and profile photo if you add one.</li>
          <li><strong>Order data:</strong> delivery and billing addresses, items purchased, order history, returns, refunds and invoices (including GSTIN if you provide one).</li>
          <li><strong>Payment data:</strong> payment method type and transaction references. Card numbers, UPI PINs and netbanking credentials are entered directly with our RBI-authorised payment partners; we never see or store them.</li>
          <li><strong>Seller data:</strong> for sellers, business details, PAN, GSTIN, bank account details (encrypted at rest) and KYC documents.</li>
          <li><strong>Content you share:</strong> reviews, ratings, questions, answers, photos and messages to customer support.</li>
          <li><strong>Device and usage data:</strong> IP address, browser type, pages viewed, search terms and approximate location derived from your pincode, collected through essential cookies and, only with your consent, analytics cookies.</li>
        </ul>

        <h2>3. Why we use your data</h2>
        <ul>
          <li>To create and secure your account, including sign-in, two-step verification and fraud prevention.</li>
          <li>To process orders, payments, deliveries, cancellations, returns and refunds, and to send order updates by email, SMS or notifications.</li>
          <li>To provide customer support and resolve disputes between buyers and sellers.</li>
          <li>To show relevant products, remember your cart and recently viewed items, and improve search and recommendations.</li>
          <li>To send promotional messages, only where you have opted in. You can unsubscribe at any time from the link in each message or from your account settings.</li>
          <li>To comply with legal obligations such as tax, accounting, consumer protection and lawful requests from authorities.</li>
        </ul>
        <p>
          We process personal data on the basis of your <strong>consent</strong> or for <strong>legitimate uses</strong> permitted under Section 7 of the DPDP Act, for example
          when you voluntarily provide data to place an order, or when processing is required to comply with law.
        </p>

        <h2>4. AI-assisted features</h2>
        <p>
          Some features, such as the shopping assistant and review summaries, use artificial intelligence services from third-party providers. Messages you type into the
          assistant are sent to that provider to generate a reply and are not used to train their models. Do not share passwords, card numbers or other sensitive details in
          chat. AI-generated content is labelled on the Platform and may occasionally be inaccurate.
        </p>

        <h2>5. Who we share data with</h2>
        <ul>
          <li><strong>Sellers</strong> you buy from, to pack, ship and support your order.</li>
          <li><strong>Logistics partners</strong> to deliver and pick up shipments.</li>
          <li><strong>Payment gateways and banks</strong> to process payments and refunds.</li>
          <li><strong>Service providers</strong> (Data Processors) for hosting, email and SMS delivery, image storage, analytics and customer support, who process data only on our instructions under written contracts.</li>
          <li><strong>Government and law enforcement</strong> authorities when required by law or to protect the rights, property or safety of our users and the public.</li>
        </ul>
        <p>We do not sell your personal data. Some service providers may store data outside India in countries not restricted by the Government of India, with appropriate safeguards.</p>

        <h2>6. Cookies</h2>
        <p>
          We use essential cookies to keep you signed in, protect against cross-site request forgery and keep your cart working. With your consent we also use analytics
          cookies to understand how the Platform is used. You can choose “Essential only” in the cookie banner or clear cookies in your browser at any time.
        </p>

        <h2>7. How long we keep data</h2>
        <p>
          We keep personal data only as long as necessary for the purposes above. Account data is retained while your account is active. Order and invoice records are
          retained for at least eight years as required by tax laws. When you delete your account we erase or anonymise your personal data unless we must retain it by law.
        </p>

        <h2>8. Security</h2>
        <p>
          We use reasonable security safeguards including encryption in transit (HTTPS), hashed passwords, encryption of sensitive fields such as bank details, access
          controls, audit logs and regular reviews. If a personal data breach occurs, we will notify affected users and the Data Protection Board of India as required by the DPDP Act.
        </p>

        <h2>9. Your rights as a Data Principal</h2>
        <p>Under the DPDP Act you have the right to:</p>
        <ul>
          <li>Obtain a summary of the personal data we process about you and the processing activities.</li>
          <li>Correct, complete or update inaccurate or incomplete data. Most details can be edited directly in <Link to="/account" className="text-green-700 underline">My account</Link>.</li>
          <li>Erase personal data that is no longer needed, subject to legal retention requirements.</li>
          <li>Withdraw consent at any time. Withdrawal does not affect processing done before it.</li>
          <li>Nominate another individual to exercise your rights in the event of death or incapacity.</li>
          <li>Have your grievances addressed by our Grievance Officer, and, if unresolved, complain to the Data Protection Board of India.</li>
        </ul>

        <h2>10. Children</h2>
        <p>
          The Platform is intended for users aged 18 and above. We do not knowingly process the personal data of children without verifiable consent of a parent or lawful
          guardian, and we do not track, behaviourally monitor or target advertising at children.
        </p>

        <h2>11. Grievance Officer</h2>
        <p>
          For questions, requests or complaints about this policy or your personal data, contact our Grievance Officer at <strong>grievance@shopsphere.example</strong> or
          through the <Link to="/contact" className="text-green-700 underline">contact form</Link>. We will acknowledge your request within 48 hours and aim to resolve it within 30 days.
        </p>

        <h2>12. Changes to this policy</h2>
        <p>
          We may update this policy from time to time. If changes are significant we will notify you by email or a notice on the Platform before they take effect. The
          “Last updated” date above shows when it was last revised.
        </p>
      </article>
    </div>
  );
}
