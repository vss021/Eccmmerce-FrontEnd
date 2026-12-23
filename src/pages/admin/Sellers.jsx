import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiCheck, FiPauseCircle, FiPlayCircle, FiX } from "react-icons/fi";
import { useAdminSellersQuery, useAdminUpdateSellerMutation } from "../../api/admin.js";
import { act, applyServerErrors, DetailList, useConfirm, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { Button, Checkbox, ErrorState, Field, Img, Input, Modal, PageHeader, Pagination, Skeleton, StatusBadge, Table, Tabs } from "../../components/ui/index.jsx";
import { cn, date } from "../../lib/format.js";

const STATUSES = [
  { value: "pending", label: "Pending" },
  { value: "approved", label: "Approved" },
  { value: "rejected", label: "Rejected" },
  { value: "suspended", label: "Suspended" },
];
const DEFAULT_COMMISSION = 10;

const settingsSchema = z.object({
  commissionRate: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 100), "Enter a percentage between 0 and 100"),
  autoApproveProducts: z.boolean(),
});

function SettingsForm({ seller }) {
  const [update, { isLoading }] = useAdminUpdateSellerMutation();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isDirty },
  } = useForm({
    resolver: zodResolver(settingsSchema),
    defaultValues: { commissionRate: seller.commissionRate != null ? String(seller.commissionRate) : "", autoApproveProducts: Boolean(seller.autoApproveProducts) },
  });
  const onSubmit = handleSubmit(async (v) => {
    try {
      await update({ id: seller._id, commissionRate: v.commissionRate === "" ? null : Number(v.commissionRate), autoApproveProducts: v.autoApproveProducts }).unwrap();
      reset(v);
      toast.success("Seller settings saved");
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });
  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <h3 className="text-sm font-semibold text-gray-900">Commercial settings</h3>
      <Field label="Commission rate (%)" error={errors.commissionRate?.message} hint={`Leave blank to use the category or platform default (${DEFAULT_COMMISSION}%).`}>
        {(a) => <Input {...a} inputMode="decimal" placeholder={`${DEFAULT_COMMISSION}`} className="max-w-[10rem]" {...register("commissionRate")} />}
      </Field>
      <div>
        <Checkbox label="Auto-approve products (skip the moderation queue)" {...register("autoApproveProducts")} />
        <p className="ml-6 mt-1 text-xs text-gray-500">Only for trusted sellers — their submitted products go live immediately.</p>
      </div>
      <Button type="submit" size="sm" loading={isLoading} disabled={!isDirty}>
        Save settings
      </Button>
    </form>
  );
}

function SellerModal({ seller, onClose }) {
  const [update, { isLoading }] = useAdminUpdateSellerMutation();
  const [confirm, dialog] = useConfirm();
  const s = seller;
  const addr = s.pickupAddress;

  const decide = async (decision) => {
    const cfg = {
      approve: { title: "Approve this seller?", message: `${s.storeName} will be able to list and sell products. The applicant is notified by email.`, confirmLabel: "Approve", tone: "primary", input: { label: "Notes for the seller (optional)", required: false } },
      reject: { title: "Reject this application?", message: "Tell the applicant what to fix — they can update their details and re-apply.", confirmLabel: "Reject", input: { label: "What needs to change", required: true, minLength: 5, maxLength: 500 } },
      suspend: { title: "Suspend this seller?", message: "All their published products will be unlisted immediately and they lose access to seller tools.", confirmLabel: "Suspend", input: { label: "Reason", required: true, minLength: 5, maxLength: 500 } },
      reinstate: { title: "Reinstate this seller?", message: "They regain access to seller tools. Previously unlisted products stay archived until they re-submit them.", confirmLabel: "Reinstate", tone: "primary", input: { label: "Notes (optional)", required: false } },
    }[decision];
    const r = await confirm(cfg);
    if (!r) return;
    const res = await act(update({ id: s._id, decision, ...(r.value && { notes: r.value }) }).unwrap(), { approve: "Seller approved", reject: "Application rejected", suspend: "Seller suspended", reinstate: "Seller reinstated" }[decision]);
    if (res) onClose();
  };

  return (
    <Modal
      open
      onClose={onClose}
      title={s.storeName}
      size="lg"
      footer={
        <div className="flex w-full flex-wrap justify-end gap-2">
          {["pending", "rejected"].includes(s.kycStatus) && (
            <Button onClick={() => decide("approve")} loading={isLoading}>
              <FiCheck aria-hidden /> Approve
            </Button>
          )}
          {s.kycStatus === "pending" && (
            <Button variant="danger" onClick={() => decide("reject")} disabled={isLoading}>
              <FiX aria-hidden /> Reject
            </Button>
          )}
          {s.kycStatus === "approved" && (
            <Button variant="danger" onClick={() => decide("suspend")} disabled={isLoading}>
              <FiPauseCircle aria-hidden /> Suspend
            </Button>
          )}
          {s.kycStatus === "suspended" && (
            <Button onClick={() => decide("reinstate")} loading={isLoading}>
              <FiPlayCircle aria-hidden /> Reinstate
            </Button>
          )}
          <Button variant="outline" onClick={onClose}>
            Close
          </Button>
        </div>
      }
    >
      <div className="space-y-6">
        <div className="flex items-start gap-4">
          {s.logo ? <Img src={s.logo} alt="" w={120} className="h-16 w-16 shrink-0 rounded-lg border object-cover" /> : <div className="flex h-16 w-16 shrink-0 items-center justify-center rounded-lg bg-gray-100 text-xl font-bold text-gray-400" aria-hidden>{s.storeName?.[0]}</div>}
          <div className="min-w-0 space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <StatusBadge status={s.kycStatus} />
              <span className="text-xs text-gray-500">Applied {date(s.createdAt)}</span>
              {s.approvedAt && <span className="text-xs text-gray-500">· Approved {date(s.approvedAt)}</span>}
            </div>
            {s.kycStatus === "approved" && (
              <Link to={`/store/${s.slug}`} target="_blank" rel="noreferrer" className="text-sm text-green-700 hover:underline">
                /store/{s.slug}
              </Link>
            )}
            {s.description && <p className="text-sm text-gray-600">{s.description}</p>}
          </div>
        </div>

        {s.kycNotes && (
          <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
            <span className="font-medium">Review notes:</span> {s.kycNotes}
          </p>
        )}

        <section>
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Applicant</h3>
          <DetailList
            items={[
              ["Name", s.user?.fullName],
              ["Account email", s.user?.email],
              ["Account phone", s.user?.phone],
              ["Account status", s.user?.status && <StatusBadge key="st" status={s.user.status} />],
              ["Support email", s.supportEmail],
              ["Support phone", s.supportPhone],
            ]}
          />
          {s.user?._id && (
            <Link to={`/admin/users/${s.user._id}`} className="mt-3 inline-block text-sm font-medium text-green-700 hover:underline">
              Open user account
            </Link>
          )}
        </section>

        <section>
          <h3 className="mb-3 text-sm font-semibold text-gray-900">Tax & bank</h3>
          <DetailList
            items={[
              ["GSTIN", s.gstin || "Not provided"],
              ["PAN", "On file (hidden)"],
              ["Account holder", s.bank?.accountHolder],
              ["Bank", s.bank?.bankName],
              ["IFSC", s.bank?.ifsc],
              ["Account number", s.bank?.accountLast4 ? `•••• ${s.bank.accountLast4}` : "Not provided"],
            ]}
          />
        </section>

        <section>
          <h3 className="mb-2 text-sm font-semibold text-gray-900">Pickup address</h3>
          {addr ? (
            <address className="text-sm not-italic text-gray-700">
              {addr.line1}
              {addr.line2 && <>, {addr.line2}</>}
              <br />
              {addr.city}, {addr.state} {addr.postalCode}
            </address>
          ) : (
            <p className="text-sm text-gray-500">Not provided</p>
          )}
        </section>

        <div className="border-t border-gray-100 pt-5">
          <SettingsForm key={`${s._id}-${s.commissionRate}-${s.autoApproveProducts}`} seller={s} />
        </div>
      </div>
      {dialog}
    </Modal>
  );
}

export default function AdminSellers() {
  const [status, setStatus] = useParamState("status", "pending");
  const [page, setPage] = useParamState("page", 1);
  const [openId, setOpenId] = useState(null);
  const { data, isLoading, isFetching, isError, error, refetch } = useAdminSellersQuery({ status, page, limit: 20 });
  const open = data?.items.find((s) => s._id === openId);

  const columns = [
    {
      key: "store",
      header: "Store",
      render: (s) => (
        <button type="button" onClick={(e) => { e.stopPropagation(); setOpenId(s._id); }} className="text-left">
          <span className="block font-medium text-gray-900 hover:text-green-700 hover:underline">{s.storeName}</span>
          <span className="block text-xs text-gray-500">{s.pickupAddress?.city ? `${s.pickupAddress.city}, ${s.pickupAddress.state}` : s.slug}</span>
        </button>
      ),
    },
    {
      key: "owner",
      header: "Owner",
      render: (s) => (
        <div>
          <p className="text-gray-900">{s.user?.fullName || "—"}</p>
          <p className="text-xs text-gray-500">{s.user?.email}</p>
        </div>
      ),
    },
    { key: "gstin", header: "GSTIN", className: "whitespace-nowrap font-mono text-xs", render: (s) => s.gstin || <span className="font-sans text-gray-400">—</span> },
    { key: "createdAt", header: "Applied", className: "whitespace-nowrap", render: (s) => date(s.createdAt) },
    { key: "commission", header: "Commission", render: (s) => (s.commissionRate != null ? `${s.commissionRate}%` : <span className="text-gray-500">Default</span>) },
    { key: "status", header: "Status", render: (s) => <StatusBadge status={s.kycStatus} /> },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Sellers" description="Review applications, manage seller accounts and commission." />
      <Tabs tabs={STATUSES} value={status} onChange={setStatus} />
      {isLoading ? (
        <Skeleton className="h-80" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className={cn("space-y-4 transition-opacity", isFetching && "opacity-60")}>
          <Table columns={columns} rows={data.items} empty={status === "pending" ? "No applications waiting for review" : `No ${status} sellers`} onRowClick={(s) => setOpenId(s._id)} />
          <Pagination page={data.meta.page} pages={data.meta.pages} onChange={setPage} />
        </div>
      )}
      {open && <SellerModal seller={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}
