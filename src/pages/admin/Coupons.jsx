import { useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiEdit2, FiPlus, FiTrash2 } from "react-icons/fi";
import {
  useAdminCategoriesQuery,
  useAdminCouponsQuery,
  useAdminCreateCouponMutation,
  useAdminDeleteCouponMutation,
  useAdminUpdateCouponMutation,
} from "../../api/admin.js";
import { Badge, Button, Checkbox, ErrorState, Field, IconButton, Input, Modal, PageHeader, Select, Skeleton, Table, Textarea } from "../../components/ui/index.jsx";
import { act, applyServerErrors, useConfirm } from "../../components/layout/DashboardLayout.jsx";
import { cn, dateTime, money, toPaise, toRupees } from "../../lib/format.js";

/** ISO/Date -> "YYYY-MM-DDTHH:mm" in local time (for <input type="datetime-local">). */
const toLocalInput = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};
const fromLocalInput = (s) => (s ? new Date(s).toISOString() : undefined);

const optNum = (schema) => z.preprocess((v) => (v === "" || v == null || Number.isNaN(v) ? undefined : Number(v)), schema.optional());

const schema = z
  .object({
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .pipe(z.string().regex(/^[A-Z0-9_-]{3,30}$/, "3–30 letters, digits, - or _")),
    description: z.string().trim().max(200, "Keep it under 200 characters").optional(),
    type: z.enum(["percent", "flat"]),
    value: z.coerce.number({ message: "Enter a value" }).positive("Must be more than 0"),
    maxDiscount: optNum(z.number().min(0, "Can't be negative")),
    minOrderValue: optNum(z.number().min(0, "Can't be negative")),
    startsAt: z.string().optional(),
    expiresAt: z.string().optional(),
    usageLimit: optNum(z.number().int("Whole number").min(1, "At least 1")),
    perUserLimit: optNum(z.number().int("Whole number").min(0, "Can't be negative")),
    firstOrderOnly: z.boolean(),
    categories: z.array(z.string()),
    isActive: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.type === "percent" && (!Number.isInteger(v.value) || v.value < 1 || v.value > 100)) {
      ctx.addIssue({ code: "custom", path: ["value"], message: "Percent must be a whole number from 1 to 100" });
    }
    if (v.startsAt && v.expiresAt && new Date(v.expiresAt) <= new Date(v.startsAt)) {
      ctx.addIssue({ code: "custom", path: ["expiresAt"], message: "Expiry must be after the start" });
    }
  });

const emptyForm = {
  code: "",
  description: "",
  type: "percent",
  value: "",
  maxDiscount: "",
  minOrderValue: "",
  startsAt: "",
  expiresAt: "",
  usageLimit: "",
  perUserLimit: "1",
  firstOrderOnly: false,
  categories: [],
  isActive: true,
};

const toForm = (c) => ({
  code: c.code,
  description: c.description || "",
  type: c.type,
  value: c.type === "flat" ? String(toRupees(c.value)) : String(c.value),
  maxDiscount: c.maxDiscount != null ? String(toRupees(c.maxDiscount)) : "",
  minOrderValue: c.minOrderValue ? String(toRupees(c.minOrderValue)) : "",
  startsAt: toLocalInput(c.startsAt),
  expiresAt: toLocalInput(c.expiresAt),
  usageLimit: c.usageLimit != null ? String(c.usageLimit) : "",
  perUserLimit: c.perUserLimit != null ? String(c.perUserLimit) : "",
  firstOrderOnly: Boolean(c.firstOrderOnly),
  categories: (c.categories || []).map(String),
  isActive: c.isActive !== false,
});

const toBody = (v) => ({
  code: v.code,
  description: v.description || undefined,
  type: v.type,
  value: v.type === "flat" ? toPaise(v.value) : Math.round(v.value),
  maxDiscount: v.type === "percent" && v.maxDiscount != null ? toPaise(v.maxDiscount) : undefined,
  minOrderValue: v.minOrderValue != null ? toPaise(v.minOrderValue) : 0,
  startsAt: fromLocalInput(v.startsAt),
  expiresAt: fromLocalInput(v.expiresAt),
  usageLimit: v.usageLimit,
  perUserLimit: v.perUserLimit,
  firstOrderOnly: v.firstOrderOnly,
  categories: v.categories,
  isActive: v.isActive,
});

function couponState(c, now) {
  if (!c.isActive) return { label: "Inactive", tone: "gray" };
  if (c.expiresAt && new Date(c.expiresAt).getTime() < now) return { label: "Expired", tone: "red" };
  if (c.startsAt && new Date(c.startsAt).getTime() > now) return { label: "Scheduled", tone: "blue" };
  if (c.usageLimit && c.usedCount >= c.usageLimit) return { label: "Used up", tone: "amber" };
  return { label: "Active", tone: "green" };
}

function CategoryPicker({ value, onChange, categories }) {
  const [q, setQ] = useState("");
  const list = categories.filter((c) => c.name.toLowerCase().includes(q.trim().toLowerCase()));
  const toggle = (id) => onChange(value.includes(id) ? value.filter((x) => x !== id) : [...value, id]);
  return (
    <div className="rounded-lg border border-gray-300">
      <div className="flex items-center gap-2 border-b border-gray-200 p-2">
        <Input placeholder="Filter categories…" aria-label="Filter categories" value={q} onChange={(e) => setQ(e.target.value)} className="h-8" />
        {value.length > 0 && (
          <Button size="sm" variant="ghost" onClick={() => onChange([])}>
            Clear
          </Button>
        )}
      </div>
      <div className="max-h-40 space-y-1 overflow-y-auto p-2" role="group" aria-label="Categories">
        {list.length ? (
          list.map((c) => <Checkbox key={c._id} label={`${c.name}${c.isActive === false ? " (inactive)" : ""}`} checked={value.includes(String(c._id))} onChange={() => toggle(String(c._id))} className="flex" />)
        ) : (
          <p className="px-1 text-xs text-gray-500">No categories match.</p>
        )}
      </div>
      <p className="border-t border-gray-200 px-3 py-1.5 text-xs text-gray-500">{value.length ? `${value.length} selected` : "No categories selected — applies to every product"}</p>
    </div>
  );
}

function CouponModal({ coupon, onClose, categories }) {
  const [create, cState] = useAdminCreateCouponMutation();
  const [update, uState] = useAdminUpdateCouponMutation();
  const busy = cState.isLoading || uState.isLoading;
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: coupon ? toForm(coupon) : emptyForm });
  const type = useWatch({ control, name: "type" });
  const cats = useWatch({ control, name: "categories" });

  const onSubmit = handleSubmit(async (v) => {
    const body = toBody(v);
    try {
      const res = coupon ? await update({ id: coupon._id, ...body }).unwrap() : await create(body).unwrap();
      act(Promise.resolve(res), coupon ? "Coupon updated" : "Coupon created");
      onClose();
    } catch (err) {
      applyServerErrors(err, setError, { known: (n) => n in emptyForm });
    }
  });

  return (
    <Modal
      open
      size="lg"
      title={coupon ? `Edit coupon ${coupon.code}` : "New coupon"}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="coupon-form" loading={busy}>
            {coupon ? "Save changes" : "Create coupon"}
          </Button>
        </>
      }
    >
      <form id="coupon-form" onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <Field label="Code" required error={errors.code?.message} hint="Shoppers type this at checkout">
          {(a) => <Input {...a} autoComplete="off" className="font-mono uppercase" {...register("code")} />}
        </Field>
        <Field label="Type" required error={errors.type?.message}>
          {(a) => (
            <Select {...a} {...register("type")}>
              <option value="percent">Percent off</option>
              <option value="flat">Flat amount off</option>
            </Select>
          )}
        </Field>
        <Field label="Description" error={errors.description?.message} className="sm:col-span-2">
          {(a) => <Textarea {...a} rows={2} placeholder="e.g. 10% off your first order" {...register("description")} />}
        </Field>
        <Field label={type === "percent" ? "Discount (%)" : "Discount (₹)"} required error={errors.value?.message}>
          {(a) => <Input {...a} type="number" inputMode="decimal" min={type === "percent" ? 1 : 0} max={type === "percent" ? 100 : undefined} step={type === "percent" ? 1 : 0.01} {...register("value")} />}
        </Field>
        {type === "percent" ? (
          <Field label="Max discount (₹)" error={errors.maxDiscount?.message} hint="Optional cap on the discount">
            {(a) => <Input {...a} type="number" inputMode="decimal" min={0} step={0.01} {...register("maxDiscount")} />}
          </Field>
        ) : (
          <div className="hidden sm:block" />
        )}
        <Field label="Minimum order (₹)" error={errors.minOrderValue?.message}>
          {(a) => <Input {...a} type="number" inputMode="decimal" min={0} step={0.01} placeholder="0" {...register("minOrderValue")} />}
        </Field>
        <div className="hidden sm:block" />
        <Field label="Starts" error={errors.startsAt?.message} hint="Leave empty to start now">
          {(a) => <Input {...a} type="datetime-local" {...register("startsAt")} />}
        </Field>
        <Field label="Expires" error={errors.expiresAt?.message} hint="Leave empty for no expiry">
          {(a) => <Input {...a} type="datetime-local" {...register("expiresAt")} />}
        </Field>
        <Field label="Total usage limit" error={errors.usageLimit?.message} hint="Empty = unlimited">
          {(a) => <Input {...a} type="number" inputMode="numeric" min={1} step={1} {...register("usageLimit")} />}
        </Field>
        <Field label="Uses per customer" error={errors.perUserLimit?.message} hint="0 = unlimited">
          {(a) => <Input {...a} type="number" inputMode="numeric" min={0} step={1} {...register("perUserLimit")} />}
        </Field>
        <div className="space-y-1 sm:col-span-2">
          <p className="text-sm font-medium text-gray-700">Category scope</p>
          <CategoryPicker categories={categories} value={cats} onChange={(v) => setValue("categories", v, { shouldDirty: true })} />
          {errors.categories && <p className="text-xs text-red-600">{errors.categories.message}</p>}
        </div>
        <div className="flex flex-wrap gap-6 sm:col-span-2">
          <Checkbox label="First order only" {...register("firstOrderOnly")} />
          <Checkbox label="Active" {...register("isActive")} />
        </div>
      </form>
    </Modal>
  );
}

export default function Coupons() {
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminCouponsQuery();
  const { data: categories = [] } = useAdminCategoriesQuery();
  const [update] = useAdminUpdateCouponMutation();
  const [remove] = useAdminDeleteCouponMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState(null); // null | "new" | coupon
  const [busyId, setBusyId] = useState(null);
  const [now] = useState(() => Date.now());
  const catName = useMemo(() => new Map(categories.map((c) => [String(c._id), c.name])), [categories]);

  const toggleActive = async (c) => {
    setBusyId(c._id);
    await act(update({ id: c._id, isActive: !c.isActive }).unwrap(), c.isActive ? `${c.code} deactivated` : `${c.code} activated`);
    setBusyId(null);
  };
  const onDelete = async (c) => {
    const ok = await confirm({ title: `Delete coupon ${c.code}?`, message: "Shoppers will no longer be able to use this code. This can't be undone.", confirmLabel: "Delete" });
    if (!ok) return;
    setBusyId(c._id);
    await act(remove(c._id).unwrap(), "Coupon deleted");
    setBusyId(null);
  };

  const columns = [
    {
      key: "code",
      header: "Code",
      render: (c) => (
        <div className="min-w-[10rem]">
          <p className="font-mono font-semibold text-gray-900">{c.code}</p>
          {c.description && <p className="text-xs text-gray-500">{c.description}</p>}
          {c.firstOrderOnly && <Badge tone="indigo" className="mt-1">First order</Badge>}
        </div>
      ),
    },
    {
      key: "value",
      header: "Discount",
      render: (c) => (
        <div className="whitespace-nowrap">
          <p className="font-medium text-gray-900">{c.type === "percent" ? `${c.value}% off` : `${money(c.value)} off`}</p>
          {c.type === "percent" && c.maxDiscount ? <p className="text-xs text-gray-500">max {money(c.maxDiscount)}</p> : null}
        </div>
      ),
    },
    { key: "min", header: "Min order", render: (c) => <span className="whitespace-nowrap">{c.minOrderValue ? money(c.minOrderValue) : "—"}</span> },
    {
      key: "window",
      header: "Valid",
      render: (c) => (
        <div className="whitespace-nowrap text-xs">
          <p>From {c.startsAt ? dateTime(c.startsAt) : "now"}</p>
          <p className="text-gray-500">Until {c.expiresAt ? dateTime(c.expiresAt) : "no expiry"}</p>
        </div>
      ),
    },
    {
      key: "usage",
      header: "Usage",
      render: (c) => (
        <div className="whitespace-nowrap text-xs">
          <p className="text-sm tabular-nums text-gray-900">
            {c.usedCount || 0}
            {c.usageLimit ? ` / ${c.usageLimit}` : ""}
          </p>
          <p className="text-gray-500">{c.perUserLimit ? `${c.perUserLimit} per customer` : "No per-customer limit"}</p>
        </div>
      ),
    },
    {
      key: "scope",
      header: "Scope",
      render: (c) => <span className="text-xs">{c.categories?.length ? c.categories.map((id) => catName.get(String(id)) || "Unknown").join(", ") : "All products"}</span>,
    },
    {
      key: "status",
      header: "Status",
      render: (c) => {
        const s = couponState(c, now);
        return <Badge tone={s.tone}>{s.label}</Badge>;
      },
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      render: (c) => (
        <div className="flex items-center justify-end gap-1">
          <Button size="sm" variant="outline" onClick={() => toggleActive(c)} disabled={busyId === c._id}>
            {c.isActive ? "Deactivate" : "Activate"}
          </Button>
          <IconButton label={`Edit ${c.code}`} onClick={() => setEditing(c)}>
            <FiEdit2 className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Delete ${c.code}`} onClick={() => onDelete(c)} disabled={busyId === c._id} className="hover:text-red-600">
            <FiTrash2 className="h-4 w-4" />
          </IconButton>
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Coupons"
        description="Discount codes shoppers can apply at checkout."
        actions={
          <Button onClick={() => setEditing("new")}>
            <FiPlus className="h-4 w-4" aria-hidden /> New coupon
          </Button>
        }
      />
      {isLoading ? (
        <div className="space-y-2">
          {[0, 1, 2, 3].map((i) => (
            <Skeleton key={i} className="h-14 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-70")}>
          <Table columns={columns} rows={data} empty="No coupons yet — create your first one" />
        </div>
      )}
      {editing && <CouponModal coupon={editing === "new" ? null : editing} categories={categories} onClose={() => setEditing(null)} />}
      {dialog}
    </div>
  );
}
