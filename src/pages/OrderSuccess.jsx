import { useState } from "react";
import { useParams } from "react-router-dom";
import { toast } from "react-toastify";
import { FiAlertCircle, FiCheckCircle, FiDownload, FiPackage } from "react-icons/fi";
import { Button, Card, ErrorState, Img, PageLoader, StatusBadge } from "../components/ui/index.jsx";
import { useOrderQuery } from "../api/shop.js";
import { downloadFile } from "../api/base.js";
import { dateTime, money, titleCase, variantLabel } from "../lib/format.js";
import Seo from "../lib/seo.jsx";
import { AddressLines } from "./checkout/AddressForm.jsx";
import { PriceSummary } from "./checkout/CartParts.jsx";
import { usePayment } from "./checkout/payment.jsx";

const PAYMENT_LABEL = { online: "Paid online", cod: "Cash on delivery", wallet: "Wallet" };

export default function OrderSuccess() {
  const { id } = useParams();
  const { data: order, isLoading, isError, error, refetch } = useOrderQuery(id);
  const [downloading, setDownloading] = useState(false);
  const payment = usePayment({ onFailure: () => refetch() });

  if (isLoading) return <PageLoader label="Loading your order…" />;
  if (isError) {
    return (
      <div className="mx-auto max-w-3xl px-4 py-10">
        <ErrorState error={error} onRetry={refetch} title="We couldn't load this order" />
      </div>
    );
  }

  const awaitingPayment = ["pending_payment", "payment_failed"].includes(order.status) && order.payment?.method === "online";
  const items = order.items || [];

  const downloadInvoice = async () => {
    setDownloading(true);
    try {
      await downloadFile(`/orders/${order._id}/invoice`, `invoice-${order.invoiceNumber || order.orderNumber}.pdf`);
    } catch (e) {
      toast.error(e.message);
    } finally {
      setDownloading(false);
    }
  };

  return (
    <div className="mx-auto max-w-3xl px-4 py-8 sm:py-12">
      <Seo title={awaitingPayment ? "Complete your payment" : "Order confirmed"} noindex />

      <div className="text-center">
        {awaitingPayment ? (
          <FiAlertCircle className="mx-auto h-14 w-14 text-amber-500" aria-hidden />
        ) : (
          <FiCheckCircle className="mx-auto h-14 w-14 text-green-600" aria-hidden />
        )}
        <h1 className="mt-4 text-2xl font-bold text-gray-900 sm:text-3xl">{awaitingPayment ? "Your payment is pending" : "Thank you! Your order is confirmed"}</h1>
        <p className="mt-2 text-sm text-gray-600">
          Order <strong className="text-gray-900">{order.orderNumber}</strong> · placed {dateTime(order.createdAt)}
        </p>
        {!awaitingPayment && <p className="mt-1 text-sm text-gray-500">We&apos;ve emailed you the order details. You&apos;ll get updates as your items ship.</p>}
        {awaitingPayment && (
          <div className="mx-auto mt-4 max-w-md rounded-lg border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
            Complete the payment to confirm your order{order.expiresAt ? ` before ${dateTime(order.expiresAt)}` : ""}. Unpaid orders are cancelled automatically.
            <div className="mt-3">
              <Button onClick={() => payment.pay(order._id)} loading={payment.busy}>
                Pay {money(order.pricing.total - (order.payment.walletUsed || 0))}
              </Button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8 flex flex-col justify-center gap-2 sm:flex-row">
        <Button to={`/account/orders/${order._id}`} size="lg">
          <FiPackage aria-hidden /> Track order
        </Button>
        <Button to="/" variant="outline" size="lg">
          Continue shopping
        </Button>
        {order.invoiceNumber && (
          <Button variant="ghost" size="lg" onClick={downloadInvoice} loading={downloading}>
            <FiDownload aria-hidden /> Invoice
          </Button>
        )}
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Card>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">Delivering to</h2>
          <AddressLines address={order.shippingAddress} />
        </Card>
        <Card>
          <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">Payment</h2>
          <div className="flex items-center gap-2 text-sm">
            <span className="font-medium text-gray-900">{PAYMENT_LABEL[order.payment?.method] || titleCase(order.payment?.method || "")}</span>
            <StatusBadge status={order.payment?.status} />
          </div>
          {order.payment?.walletUsed > 0 && <p className="mt-1 text-sm text-gray-600">{money(order.payment.walletUsed)} paid from wallet</p>}
          <p className="mt-3 text-sm text-gray-600">
            Order total <strong className="text-gray-900">{money(order.pricing.total)}</strong>
          </p>
        </Card>
      </div>

      <Card className="mt-4">
        <h2 className="mb-2 text-sm font-semibold uppercase tracking-wide text-gray-500">
          {items.length} item{items.length === 1 ? "" : "s"}
        </h2>
        <ul className="divide-y divide-gray-100">
          {items.map((it) => (
            <li key={it._id} className="flex gap-3 py-3">
              <Img src={it.image} alt="" w={120} className="h-16 w-16 shrink-0 rounded-lg border border-gray-100 object-cover" />
              <div className="min-w-0 flex-1">
                <p className="line-clamp-2 text-sm font-medium text-gray-900">{it.name}</p>
                <p className="text-xs text-gray-500">{[variantLabel(it.attributes), `Qty ${it.qty}`].filter(Boolean).join(" · ")}</p>
              </div>
              <p className="shrink-0 text-sm font-semibold text-gray-900">{money(it.lineTotal)}</p>
            </li>
          ))}
        </ul>
        <div className="mt-3 border-t border-gray-100 pt-3">
          <PriceSummary pricing={order.pricing} couponCode={order.coupon?.code} walletUsed={order.payment?.walletUsed || 0} totalLabel="Order total" />
        </div>
      </Card>
      {payment.modal}
    </div>
  );
}
