import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiCreditCard } from "react-icons/fi";
import { useAdminCreatePayoutMutation, useAdminPayoutsQuery, useAdminPendingPayoutsQuery } from "../../api/admin.js";
import { Button, ErrorState, Field, Input, Modal, PageHeader, Skeleton, StatusBadge, Table, Textarea } from "../../components/ui/index.jsx";
import { act, applyServerErrors, DetailList } from "../../components/layout/DashboardLayout.jsx";
import { StatGrid, StatTile, num } from "../../components/charts/index.jsx";
import { cn, dateTime, money } from "../../lib/format.js";

const schema = z.object({
  reference: z.string().trim().min(3, "Enter the bank / UTR reference (min 3 characters)").max(100, "Keep it under 100 characters"),
  note: z.string().trim().max(300, "Keep it under 300 characters").optional(),
});

function PayoutModal({ row, onClose }) {
  const [create, { isLoading }] = useAdminCreatePayoutMutation();
  const {
    register,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { reference: "", note: "" } });
  const bank = row.store?.bank || {};
  const onSubmit = handleSubmit(async (v) => {
    try {
      const res = await create({ sellerId: row.seller, reference: v.reference, note: v.note || undefined }).unwrap();
      act(Promise.resolve(res), `Payout of ${money(res.data?.amount ?? row.amount)} recorded`);
      onClose();
    } catch (err) {
      applyServerErrors(err, setError, { known: (n) => n === "reference" || n === "note" });
    }
  });
  return (
    <Modal
      open
      title={`Record payout — ${row.store?.storeName || "Seller"}`}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="payout-form" loading={isLoading}>
            Record {money(row.amount)} payout
          </Button>
        </>
      }
    >
      <form id="payout-form" onSubmit={onSubmit} noValidate className="space-y-4">
        <div className="rounded-xl bg-gray-50 p-4">
          <p className="text-sm text-gray-500">Amount to settle</p>
          <p className="text-2xl font-semibold text-gray-900">{money(row.amount)}</p>
          <p className="text-xs text-gray-500">{num(row.entries)} ledger entries</p>
        </div>
        <DetailList
          items={[
            ["Account holder", bank.accountHolder || "—"],
            ["Bank", bank.bankName || "—"],
            ["IFSC", bank.ifsc || "—"],
            ["Account", bank.accountLast4 ? `•••• ${bank.accountLast4}` : "—"],
          ]}
        />
        <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-sm text-amber-900">
          Transfer the money first, then record it here. This settles <strong>all</strong> of this seller's currently available balance and marks those ledger entries as paid.
        </p>
        <Field label="Transfer reference (UTR)" required error={errors.reference?.message}>
          {(a) => <Input {...a} autoComplete="off" autoFocus {...register("reference")} />}
        </Field>
        <Field label="Note" error={errors.note?.message}>
          {(a) => <Textarea {...a} rows={2} {...register("note")} />}
        </Field>
      </form>
    </Modal>
  );
}

export default function Payouts() {
  const pending = useAdminPendingPayoutsQuery();
  const history = useAdminPayoutsQuery();
  const [paying, setPaying] = useState(null);

  const rows = pending.data || [];
  const totalPending = rows.reduce((s, r) => s + (r.amount || 0), 0);
  const paidHistory = history.data || [];
  const totalPaid = paidHistory.reduce((s, p) => s + (p.status === "paid" ? p.amount || 0 : 0), 0);

  const pendingCols = [
    {
      key: "store",
      header: "Seller",
      render: (r) => <span className="font-medium text-gray-900">{r.store?.storeName || "Unknown store"}</span>,
    },
    {
      key: "bank",
      header: "Bank account",
      render: (r) => {
        const b = r.store?.bank;
        if (!b?.accountLast4) return <span className="text-xs text-amber-700">No bank details on file</span>;
        return (
          <div className="whitespace-nowrap text-xs">
            <p className="text-sm text-gray-900">{b.accountHolder}</p>
            <p className="text-gray-500">
              {[b.bankName, b.ifsc].filter(Boolean).join(" · ")} · •••• {b.accountLast4}
            </p>
          </div>
        );
      },
    },
    { key: "entries", header: "Entries", className: "text-right", render: (r) => <span className="tabular-nums">{num(r.entries)}</span> },
    { key: "amount", header: "Available", className: "text-right", render: (r) => <span className="font-semibold tabular-nums text-gray-900">{money(r.amount)}</span> },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right",
      render: (r) => (
        <Button size="sm" onClick={() => setPaying(r)}>
          Record payout
        </Button>
      ),
    },
  ];

  const historyCols = [
    { key: "date", header: "Date", render: (p) => <span className="whitespace-nowrap">{dateTime(p.paidAt || p.createdAt)}</span> },
    {
      key: "seller",
      header: "Seller",
      render: (p) => (
        <div className="text-xs">
          <p className="text-sm text-gray-900">{p.seller?.fullName || "—"}</p>
          <p className="text-gray-500">{p.seller?.email}</p>
        </div>
      ),
    },
    { key: "amount", header: "Amount", className: "text-right", render: (p) => <span className="font-medium tabular-nums">{money(p.amount)}</span> },
    { key: "reference", header: "Reference", render: (p) => <span className="font-mono text-xs">{p.reference || "—"}</span> },
    { key: "entryCount", header: "Entries", className: "text-right", render: (p) => <span className="tabular-nums">{p.entryCount ?? "—"}</span> },
    { key: "status", header: "Status", render: (p) => <StatusBadge status={p.status} /> },
    { key: "note", header: "Note", render: (p) => <span className="text-xs text-gray-600">{p.note || "—"}</span> },
  ];

  return (
    <div className="space-y-8">
      <PageHeader title="Payouts" description="Settle sellers' available balances and keep a record of every transfer." />
      <StatGrid className="lg:grid-cols-3">
        <StatTile label="Available to pay out" value={money(totalPending)} icon={FiCreditCard} loading={pending.isLoading} hint={`${rows.length} seller${rows.length === 1 ? "" : "s"}`} />
        <StatTile label="Paid out (last 300 payouts)" value={money(totalPaid)} loading={history.isLoading} />
        <StatTile label="Payouts recorded" value={num(paidHistory.length)} loading={history.isLoading} className="col-span-2 lg:col-span-1" />
      </StatGrid>

      <section aria-labelledby="pending-h">
        <h2 id="pending-h" className="mb-3 text-lg font-semibold text-gray-900">
          Pending balances
        </h2>
        {pending.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : pending.isError ? (
          <ErrorState error={pending.error} onRetry={pending.refetch} />
        ) : (
          <div className={cn("transition-opacity", pending.isFetching && "opacity-70")}>
            <Table columns={pendingCols} rows={rows} rowKey="seller" empty="No seller has an available balance right now" />
          </div>
        )}
        <p className="mt-2 text-xs text-gray-500">Sales become available after the return window closes. Only available balances are shown.</p>
      </section>

      <section aria-labelledby="history-h">
        <h2 id="history-h" className="mb-3 text-lg font-semibold text-gray-900">
          Payout history
        </h2>
        {history.isLoading ? (
          <Skeleton className="h-40 w-full" />
        ) : history.isError ? (
          <ErrorState error={history.error} onRetry={history.refetch} />
        ) : (
          <Table columns={historyCols} rows={paidHistory} empty="No payouts recorded yet" />
        )}
      </section>

      {paying && <PayoutModal row={paying} onClose={() => setPaying(null)} />}
    </div>
  );
}
