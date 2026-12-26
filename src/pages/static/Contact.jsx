import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiMail, FiPhone, FiClock, FiCheckCircle, FiHelpCircle, FiPackage } from "react-icons/fi";
import { useContactSupportMutation } from "../../api/catalog.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import { useAuth } from "../../features/hooks.js";
import { Button, Card, Field, Input, Select, Textarea } from "../../components/ui/index.jsx";
import Seo from "../../lib/seo.jsx";

const TOPICS = ["Order status / delivery", "Return or refund", "Payment issue", "Product question", "Account & sign-in", "Selling on ShopSphere", "Something else"];

const schema = z.object({
  name: z.string().trim().min(2, "Please enter your name").max(100, "Name is too long"),
  email: z.string().trim().email("Enter a valid email address"),
  topic: z.string().min(1, "Choose a topic"),
  subject: z.string().trim().min(3, "Subject must be at least 3 characters").max(150, "Subject is too long"),
  message: z.string().trim().min(10, "Please describe your issue in at least 10 characters").max(5000, "Message is too long"),
  orderNumber: z.string().trim().max(40, "Order number is too long").optional(),
});

function ContactForm({ user, onSent }) {
  const [send, { isLoading }] = useContactSupportMutation();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { name: user?.fullName || "", email: user?.email || "", topic: "", subject: "", message: "", orderNumber: "" },
  });
  const messageLen = useWatch({ control, name: "message" })?.length || 0;

  const submit = handleSubmit(async ({ topic, subject, orderNumber, ...rest }) => {
    try {
      const res = await send({ ...rest, subject: `[${topic}] ${subject}`.slice(0, 200), orderNumber: orderNumber || undefined }).unwrap();
      onSent({ ticketId: res?.data?.ticketId, message: res?.message, email: rest.email });
      toast.success("Message sent — we'll be in touch soon");
    } catch (e) {
      const fe = fieldErrors(e);
      Object.entries(fe).forEach(([k, msg]) => k in schema.shape && setError(k, { message: msg }));
      toast.error(errMsg(e));
    }
  });

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Your name" required error={errors.name?.message}>
          {(a) => <Input autoComplete="name" {...a} {...register("name")} />}
        </Field>
        <Field label="Email" required error={errors.email?.message}>
          {(a) => <Input type="email" autoComplete="email" {...a} {...register("email")} />}
        </Field>
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field label="Topic" required error={errors.topic?.message}>
          {(a) => (
            <Select {...a} {...register("topic")}>
              <option value="">Choose a topic</option>
              {TOPICS.map((t) => <option key={t} value={t}>{t}</option>)}
            </Select>
          )}
        </Field>
        <Field label="Order number" hint={user ? "Optional — helps us find your order faster" : "Optional"} error={errors.orderNumber?.message}>
          {(a) => <Input placeholder="e.g. OD261223A1B2C3D4" {...a} {...register("orderNumber")} />}
        </Field>
      </div>
      <Field label="Subject" required error={errors.subject?.message}>
        {(a) => <Input {...a} {...register("subject")} />}
      </Field>
      <Field label="Message" required error={errors.message?.message} hint={`${messageLen}/5000`}>
        {(a) => <Textarea rows={6} placeholder="Tell us what happened and how we can help" {...a} {...register("message")} />}
      </Field>
      <p className="text-xs text-gray-500">
        Please don't include card numbers, CVV, OTPs or passwords. We'll never ask for them. See our <Link to="/privacy" className="text-green-700 underline">Privacy Policy</Link>.
      </p>
      <Button type="submit" size="lg" loading={isLoading} className="w-full sm:w-auto">Send message</Button>
    </form>
  );
}

export default function Contact() {
  const { user, ready } = useAuth();
  const [sent, setSent] = useState(null);

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:py-12">
      <Seo title="Contact us" description="Get help with orders, returns, payments or selling on ShopSphere. Our support team replies within 24 hours." canonical="/contact" />
      <h1 className="text-2xl font-bold text-gray-900 sm:text-3xl">Contact us</h1>
      <p className="mt-1 text-sm text-gray-600">We're here to help. Most questions are answered within 24 hours.</p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[1fr_20rem]">
        <Card className="sm:p-6">
          {sent ? (
            <div className="flex flex-col items-center py-8 text-center" role="status">
              <FiCheckCircle className="h-12 w-12 text-green-600" aria-hidden />
              <h2 className="mt-3 text-xl font-semibold text-gray-900">We've received your message</h2>
              <p className="mt-1 max-w-md text-sm text-gray-600">{sent.message || "Our support team will reply within 24 hours."} We'll write to you at <strong>{sent.email}</strong>.</p>
              {sent.ticketId && (
                <p className="mt-3 rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                  Ticket reference: <span className="font-mono font-semibold">{String(sent.ticketId).slice(-8).toUpperCase()}</span>
                </p>
              )}
              <div className="mt-6 flex flex-wrap justify-center gap-2">
                {user && <Button to="/account/support" variant="outline">View my tickets</Button>}
                <Button to="/">Continue shopping</Button>
              </div>
            </div>
          ) : ready ? (
            <ContactForm key={user?._id || "guest"} user={user} onSent={setSent} />
          ) : (
            <div className="h-96 animate-pulse rounded-lg bg-gray-100" aria-busy="true" />
          )}
        </Card>

        <aside className="space-y-4">
          <Card>
            <h2 className="font-semibold text-gray-900">Other ways to reach us</h2>
            <ul className="mt-3 space-y-3 text-sm text-gray-700">
              <li className="flex items-start gap-3"><FiMail className="mt-0.5 shrink-0 text-green-600" aria-hidden /> <span>support@shopsphere.example</span></li>
              <li className="flex items-start gap-3"><FiPhone className="mt-0.5 shrink-0 text-green-600" aria-hidden /> <span>1800-000-0000 (toll free)</span></li>
              <li className="flex items-start gap-3"><FiClock className="mt-0.5 shrink-0 text-green-600" aria-hidden /> <span>9am – 9pm, all days</span></li>
            </ul>
          </Card>
          <Card>
            <h2 className="font-semibold text-gray-900">Quick help</h2>
            <ul className="mt-3 space-y-2 text-sm">
              <li><Link to="/account/orders" className="inline-flex items-center gap-2 text-green-700 hover:underline"><FiPackage aria-hidden /> Track or cancel an order</Link></li>
              <li><Link to="/returns-policy" className="inline-flex items-center gap-2 text-green-700 hover:underline"><FiPackage aria-hidden /> Returns &amp; refunds</Link></li>
              <li><Link to="/help" className="inline-flex items-center gap-2 text-green-700 hover:underline"><FiHelpCircle aria-hidden /> Browse FAQs</Link></li>
            </ul>
          </Card>
          <Card>
            <h2 className="font-semibold text-gray-900">Grievance Officer</h2>
            <p className="mt-2 text-sm text-gray-600">
              Not satisfied with a resolution? Write to grievance@shopsphere.example. We acknowledge complaints within 48 hours and resolve them within one month.
            </p>
          </Card>
        </aside>
      </div>
    </div>
  );
}
