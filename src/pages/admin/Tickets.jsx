import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { useAdminTicketsQuery, useAdminUpdateTicketMutation } from "../../api/admin.js";
import { Button, ErrorState, Field, Modal, PageHeader, Select, Skeleton, StatusBadge, Table, Tabs, Textarea } from "../../components/ui/index.jsx";
import { act, applyServerErrors, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { cn, dateTime, titleCase } from "../../lib/format.js";

const STATUSES = ["open", "pending", "resolved", "closed"];

function TicketModal({ ticket, onClose }) {
  const [update, { isLoading }] = useAdminUpdateTicketMutation();
  const schema = z
    .object({
      reply: z.string().trim().max(5000, "Keep it under 5,000 characters"),
      status: z.enum(["open", "pending", "resolved", "closed"]),
    })
    .refine((v) => v.reply.length > 0 || v.status !== ticket.status, { path: ["reply"], message: "Write a reply or change the status" });
  const {
    register,
    handleSubmit,
    reset,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { reply: "", status: ticket.status } });

  const onSubmit = handleSubmit(async (v) => {
    const body = { id: ticket._id, ...(v.reply && { reply: v.reply }), ...(v.status !== ticket.status && { status: v.status }) };
    try {
      const res = await update(body).unwrap();
      act(Promise.resolve(res), v.reply ? "Reply sent to the customer" : `Ticket marked ${titleCase(v.status).toLowerCase()}`);
      reset({ reply: "", status: res.data?.status || v.status });
    } catch (err) {
      applyServerErrors(err, setError, { known: (n) => n === "reply" || n === "status" });
    }
  });

  return (
    <Modal open size="lg" title={ticket.subject} onClose={onClose}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center gap-2 text-sm text-gray-600">
          <StatusBadge status={ticket.status} />
          <span>
            {ticket.name || "Customer"} · <a href={`mailto:${ticket.email}`} className="text-green-700 hover:underline">{ticket.email}</a>
          </span>
          <span className="text-gray-400">·</span>
          <span>{dateTime(ticket.createdAt)}</span>
          {ticket.order && (
            <Link to={`/admin/orders/${ticket.order}`} className="text-green-700 hover:underline">
              View related order
            </Link>
          )}
          {ticket.user && (
            <Link to={`/admin/users/${ticket.user}`} className="text-green-700 hover:underline">
              View customer
            </Link>
          )}
        </div>

        <ol className="max-h-[45vh] space-y-3 overflow-y-auto pr-1" aria-label="Conversation">
          <li className="mr-8 rounded-xl bg-gray-100 px-4 py-3">
            <p className="mb-1 text-xs font-medium text-gray-500">
              {ticket.name || ticket.email} · {dateTime(ticket.createdAt)}
            </p>
            <p className="whitespace-pre-line break-words text-sm text-gray-800">{ticket.message}</p>
          </li>
          {(ticket.replies || []).map((r, i) => (
            <li key={r._id || i} className={cn("rounded-xl px-4 py-3", r.staff ? "ml-8 bg-green-50" : "mr-8 bg-gray-100")}>
              <p className="mb-1 text-xs font-medium text-gray-500">
                {r.staff ? "Support team" : ticket.name || "Customer"} · {dateTime(r.at)}
              </p>
              <p className="whitespace-pre-line break-words text-sm text-gray-800">{r.text}</p>
            </li>
          ))}
        </ol>

        <form onSubmit={onSubmit} noValidate className="space-y-3 border-t border-gray-100 pt-4">
          <Field label="Reply" error={errors.reply?.message} hint="Emailed to the customer and shown in their account">
            {(a) => <Textarea {...a} rows={4} placeholder="Type your reply…" {...register("reply")} />}
          </Field>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
            <Field label="Status" className="sm:w-48">
              {(a) => (
                <Select {...a} {...register("status")}>
                  {STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {titleCase(s)}
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <div className="flex gap-2">
              <Button variant="outline" onClick={onClose}>
                Close
              </Button>
              <Button type="submit" loading={isLoading}>
                Save
              </Button>
            </div>
          </div>
        </form>
      </div>
    </Modal>
  );
}

export default function Tickets() {
  const [status, setStatus] = useParamState("status", "open");
  const { data = [], isLoading, isError, error, refetch, isFetching } = useAdminTicketsQuery(status === "all" ? {} : { status });
  const [openId, setOpenId] = useState(null);
  const open = data.find((t) => t._id === openId);

  const columns = [
    {
      key: "subject",
      header: "Subject",
      render: (t) => (
        <button type="button" onClick={() => setOpenId(t._id)} className="max-w-xs text-left font-medium text-gray-900 hover:text-green-700 hover:underline">
          {t.subject}
          <span className="block truncate text-xs font-normal text-gray-500">{t.message}</span>
        </button>
      ),
    },
    {
      key: "from",
      header: "From",
      render: (t) => (
        <div className="text-xs">
          <p className="text-sm text-gray-900">{t.name || "—"}</p>
          <p className="text-gray-500">{t.email}</p>
        </div>
      ),
    },
    { key: "createdAt", header: "Created", render: (t) => <span className="whitespace-nowrap">{dateTime(t.createdAt)}</span> },
    { key: "replies", header: "Replies", className: "text-right", render: (t) => <span className="tabular-nums">{t.replies?.length || 0}</span> },
    { key: "status", header: "Status", render: (t) => <StatusBadge status={t.status} /> },
  ];

  return (
    <div>
      <PageHeader title="Support tickets" description="Customer questions from the contact form and account support page." />
      <Tabs className="mb-4" value={status} onChange={setStatus} tabs={[...STATUSES.map((s) => ({ value: s, label: titleCase(s) })), { value: "all", label: "All" }]} />
      {isLoading ? (
        <Skeleton className="h-64 w-full" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-70")}>
          <Table columns={columns} rows={data} onRowClick={(t) => setOpenId(t._id)} empty={status === "open" ? "No open tickets — inbox zero!" : "No tickets here"} />
        </div>
      )}
      {open && <TicketModal key={open._id} ticket={open} onClose={() => setOpenId(null)} />}
    </div>
  );
}
