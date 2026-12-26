/**
 * Online payment flow shared by Checkout, OrderSuccess and OrderDetail ("Retry payment").
 *
 *   const { pay, busy, modal } = usePayment({ onSuccess, onFailure });
 *   await pay(orderId);   // initiates the gateway order and opens Razorpay or the dev mock gateway
 *   return <>{...}{modal}</>;
 *
 * Defaults: success -> /order-success/:id, failure/dismiss -> /account/orders/:id.
 */
import { useCallback, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FiAlertTriangle, FiCreditCard } from "react-icons/fi";
import { Button, Modal } from "../../components/ui/index.jsx";
import { useInitiatePaymentMutation, useMockCompleteMutation, usePaymentFailedMutation, useVerifyPaymentMutation } from "../../api/shop.js";
import { errMsg } from "../../api/base.js";
import { money } from "../../lib/format.js";

const RAZORPAY_SRC = "https://checkout.razorpay.com/v1/checkout.js";
let razorpayPromise = null;

/** Loads Razorpay Checkout once per page load. */
export function loadRazorpay() {
  if (typeof window !== "undefined" && window.Razorpay) return Promise.resolve();
  razorpayPromise ??= new Promise((resolve, reject) => {
    const s = document.createElement("script");
    s.src = RAZORPAY_SRC;
    s.async = true;
    s.onload = () => (window.Razorpay ? resolve() : reject(new Error("Payment gateway failed to initialise")));
    s.onerror = () => {
      razorpayPromise = null;
      s.remove();
      reject(new Error("Couldn't load the payment gateway. Check your connection and try again."));
    };
    document.body.appendChild(s);
  });
  return razorpayPromise;
}

export function usePayment({ onSuccess, onFailure } = {}) {
  const navigate = useNavigate();
  const [initiate] = useInitiatePaymentMutation();
  const [verify] = useVerifyPaymentMutation();
  const [reportFailed] = usePaymentFailedMutation();
  const [mockComplete] = useMockCompleteMutation();
  const [busy, setBusy] = useState(false);
  const [mock, setMock] = useState(null); // { orderId, session }
  const [mockBusy, setMockBusy] = useState(null); // "success" | "failure" | null
  const inFlight = useRef(false);

  const succeed = useCallback(
    (orderId, order) => {
      inFlight.current = false;
      setBusy(false);
      setMock(null);
      toast.success("Payment successful. Your order is confirmed!");
      if (onSuccess) onSuccess(orderId, order);
      else navigate(`/order-success/${orderId}`, { replace: true });
    },
    [navigate, onSuccess]
  );

  const fail = useCallback(
    async (orderId, reason, { report = true, message } = {}) => {
      if (report) await reportFailed({ orderId, reason }).unwrap().catch(() => {});
      inFlight.current = false;
      setBusy(false);
      setMock(null);
      toast.error(message || "Payment was not completed. You can retry from your order page.");
      if (onFailure) onFailure(orderId);
      else navigate(`/account/orders/${orderId}`, { replace: true });
    },
    [navigate, onFailure, reportFailed]
  );

  const verifyAndFinish = useCallback(
    async (orderId, payload) => {
      try {
        const order = await verify({ orderId, ...payload }).unwrap();
        succeed(orderId, order);
      } catch (e) {
        // Server already marks the payment failed when the signature is bad.
        await fail(orderId, "Verification failed", { report: false, message: errMsg(e, "We couldn't verify your payment.") });
      }
    },
    [verify, succeed, fail]
  );

  const pay = useCallback(
    async (orderId) => {
      if (inFlight.current) return;
      inFlight.current = true;
      setBusy(true);
      let session;
      try {
        session = await initiate(orderId).unwrap();
      } catch (e) {
        await fail(orderId, "Initiate failed", { report: false, message: errMsg(e, "Couldn't start the payment.") });
        return;
      }

      if (session.provider === "mock") {
        setMock({ orderId, session });
        return;
      }

      if (session.provider === "razorpay") {
        try {
          await loadRazorpay();
        } catch (e) {
          await fail(orderId, "Gateway script failed to load", { message: e.message });
          return;
        }
        let lastError = "";
        const rzp = new window.Razorpay({
          key: session.key,
          order_id: session.providerOrderId,
          amount: session.amount,
          currency: session.currency,
          name: session.name,
          description: session.orderNumber ? `Order ${session.orderNumber}` : undefined,
          prefill: session.prefill,
          theme: { color: "#16a34a" },
          handler: (r) =>
            verifyAndFinish(orderId, {
              providerOrderId: r.razorpay_order_id,
              providerPaymentId: r.razorpay_payment_id,
              signature: r.razorpay_signature,
            }),
          modal: {
            confirm_close: true,
            ondismiss: () => fail(orderId, lastError || "Checkout closed by customer"),
          },
        });
        rzp.on?.("payment.failed", (r) => {
          lastError = r?.error?.description || "Payment failed";
        });
        rzp.open();
        return;
      }

      await fail(orderId, "Unsupported provider", { report: false, message: "This payment method isn't available right now." });
    },
    [initiate, fail, verifyAndFinish]
  );

  const mockOutcome = async (outcome) => {
    if (!mock || mockBusy) return;
    setMockBusy(outcome);
    try {
      const r = await mockComplete({ orderId: mock.orderId, outcome }).unwrap();
      if (outcome === "failure" || r.status !== "success") {
        await fail(mock.orderId, "Simulated failure", { report: false, message: "Payment failed (simulated). You can retry from your order page." });
      } else {
        await verifyAndFinish(mock.orderId, { providerOrderId: r.providerOrderId, providerPaymentId: r.providerPaymentId, signature: r.signature });
      }
    } catch (e) {
      await fail(mock.orderId, "Mock gateway error", { message: errMsg(e) });
    } finally {
      setMockBusy(null);
    }
  };

  const dismissMock = () => {
    if (!mock || mockBusy) return;
    fail(mock.orderId, "Checkout closed by customer");
  };

  const modal = (
    <Modal open={Boolean(mock)} onClose={dismissMock} title="Test payment gateway (development)" size="sm">
      {mock && (
        <div className="space-y-4">
          <div className="flex items-start gap-3 rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
            <FiAlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <p>No real money moves. This simulates the payment gateway so the full order flow can be tested locally.</p>
          </div>
          <dl className="space-y-1 text-sm">
            {mock.session.orderNumber && (
              <div className="flex justify-between">
                <dt className="text-gray-500">Order</dt>
                <dd className="font-medium text-gray-900">{mock.session.orderNumber}</dd>
              </div>
            )}
            <div className="flex justify-between">
              <dt className="text-gray-500">Amount</dt>
              <dd className="text-lg font-bold text-gray-900">{money(mock.session.amount)}</dd>
            </div>
          </dl>
          <div className="flex flex-col gap-2 sm:flex-row-reverse">
            <Button className="flex-1" onClick={() => mockOutcome("success")} loading={mockBusy === "success"} disabled={Boolean(mockBusy)}>
              <FiCreditCard aria-hidden /> Pay successfully
            </Button>
            <Button className="flex-1" variant="outline" onClick={() => mockOutcome("failure")} loading={mockBusy === "failure"} disabled={Boolean(mockBusy)}>
              Simulate failure
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );

  return { pay, busy: busy || Boolean(mockBusy), modal };
}
