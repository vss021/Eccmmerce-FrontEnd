import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { FiEdit2, FiExternalLink, FiPlus, FiTrash2 } from "react-icons/fi";
import { useAdminBannersQuery, useAdminCreateBannerMutation, useAdminDeleteBannerMutation, useAdminUpdateBannerMutation } from "../../api/admin.js";
import { Badge, Button, Checkbox, EmptyState, ErrorState, Field, IconButton, ImageInput, Img, Input, Modal, PageHeader, Select, Skeleton, Tabs } from "../../components/ui/index.jsx";
import { act, applyServerErrors, useConfirm, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { cn, dateTime } from "../../lib/format.js";

const PLACEMENTS = ["hero", "offer", "sidebar"];
const toLocalInput = (d) => {
  if (!d) return "";
  const dt = new Date(d);
  return new Date(dt.getTime() - dt.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
};

const schema = z
  .object({
    title: z.string().trim().min(2, "At least 2 characters").max(120, "Keep it under 120 characters"),
    subtitle: z.string().trim().max(240, "Keep it under 240 characters").optional(),
    image: z.string().trim().url("Add an image (https:// URL)").max(1000),
    link: z.string().trim().max(500, "Keep it under 500 characters").optional(),
    cta: z.string().trim().max(40, "Keep it under 40 characters").optional(),
    placement: z.enum(["hero", "offer", "sidebar"]),
    sortOrder: z.coerce.number().int("Whole number"),
    isActive: z.boolean(),
    startsAt: z.string().optional(),
    endsAt: z.string().optional(),
  })
  .refine((v) => !v.startsAt || !v.endsAt || new Date(v.endsAt) > new Date(v.startsAt), { path: ["endsAt"], message: "End must be after the start" });

const empty = { title: "", subtitle: "", image: "", link: "", cta: "", placement: "hero", sortOrder: 0, isActive: true, startsAt: "", endsAt: "" };
const toForm = (b) => ({
  title: b.title,
  subtitle: b.subtitle || "",
  image: b.image || "",
  link: b.link || "",
  cta: b.cta || "",
  placement: b.placement || "hero",
  sortOrder: b.sortOrder ?? 0,
  isActive: b.isActive !== false,
  startsAt: toLocalInput(b.startsAt),
  endsAt: toLocalInput(b.endsAt),
});

function scheduleState(b, now) {
  if (!b.isActive) return { label: "Inactive", tone: "gray" };
  if (b.endsAt && new Date(b.endsAt).getTime() < now) return { label: "Ended", tone: "red" };
  if (b.startsAt && new Date(b.startsAt).getTime() > now) return { label: "Scheduled", tone: "blue" };
  return { label: "Live", tone: "green" };
}

function BannerModal({ banner, onClose }) {
  const [create, cState] = useAdminCreateBannerMutation();
  const [update, uState] = useAdminUpdateBannerMutation();
  const {
    register,
    handleSubmit,
    control,
    setValue,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: banner ? toForm(banner) : empty });
  const image = useWatch({ control, name: "image" });
  const title = useWatch({ control, name: "title" });
  const subtitle = useWatch({ control, name: "subtitle" });
  const cta = useWatch({ control, name: "cta" });

  const onSubmit = handleSubmit(async (v) => {
    const body = {
      title: v.title,
      subtitle: v.subtitle || undefined,
      image: v.image,
      link: v.link || undefined,
      cta: v.cta || undefined,
      placement: v.placement,
      sortOrder: v.sortOrder,
      isActive: v.isActive,
      // null clears a schedule bound when editing
      startsAt: v.startsAt ? new Date(v.startsAt).toISOString() : banner ? null : undefined,
      endsAt: v.endsAt ? new Date(v.endsAt).toISOString() : banner ? null : undefined,
    };
    try {
      const res = banner ? await update({ id: banner._id, ...body }).unwrap() : await create(body).unwrap();
      act(Promise.resolve(res), banner ? "Banner updated" : "Banner created");
      onClose();
    } catch (err) {
      applyServerErrors(err, setError, { known: (n) => n in empty });
    }
  });

  return (
    <Modal
      open
      size="lg"
      title={banner ? "Edit banner" : "New banner"}
      onClose={onClose}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="banner-form" loading={cState.isLoading || uState.isLoading}>
            {banner ? "Save changes" : "Create banner"}
          </Button>
        </>
      }
    >
      <form id="banner-form" onSubmit={onSubmit} noValidate className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="space-y-2 sm:col-span-2">
          <p className="text-sm font-medium text-gray-700">
            Image <span className="text-red-500">*</span>
          </p>
          <ImageInput folder="banners" max={1} value={image ? [{ url: image }] : []} onChange={(imgs) => setValue("image", imgs[0]?.url || "", { shouldValidate: true, shouldDirty: true })} />
          {errors.image && (
            <p role="alert" className="text-xs text-red-600">
              {errors.image.message}
            </p>
          )}
          {image && (
            <div className="relative overflow-hidden rounded-xl border border-gray-200 bg-gray-100" aria-label="Banner preview">
              <Img src={image} alt="" w={1200} className="aspect-[3/1] w-full object-cover" />
              <div className="absolute inset-0 flex flex-col justify-center gap-1 bg-gradient-to-r from-black/60 to-transparent p-4 text-white sm:p-6">
                <p className="text-lg font-bold sm:text-2xl">{title || "Banner title"}</p>
                {subtitle && <p className="max-w-sm text-xs sm:text-sm">{subtitle}</p>}
                {cta && <span className="mt-1 w-fit rounded-lg bg-white px-3 py-1 text-xs font-semibold text-gray-900">{cta}</span>}
              </div>
            </div>
          )}
        </div>
        <Field label="Title" required error={errors.title?.message} className="sm:col-span-2">
          {(a) => <Input {...a} {...register("title")} />}
        </Field>
        <Field label="Subtitle" error={errors.subtitle?.message} className="sm:col-span-2">
          {(a) => <Input {...a} {...register("subtitle")} />}
        </Field>
        <Field label="Link" error={errors.link?.message} hint="e.g. /category/men-clothing or /deals">
          {(a) => <Input {...a} placeholder="/deals" {...register("link")} />}
        </Field>
        <Field label="Button text" error={errors.cta?.message}>
          {(a) => <Input {...a} placeholder="Shop now" {...register("cta")} />}
        </Field>
        <Field label="Placement" required error={errors.placement?.message}>
          {(a) => (
            <Select {...a} {...register("placement")}>
              <option value="hero">Hero carousel</option>
              <option value="offer">Offer strip</option>
              <option value="sidebar">Sidebar</option>
            </Select>
          )}
        </Field>
        <Field label="Sort order" error={errors.sortOrder?.message} hint="Lower numbers show first">
          {(a) => <Input {...a} type="number" step={1} {...register("sortOrder")} />}
        </Field>
        <Field label="Show from" error={errors.startsAt?.message} hint="Empty = immediately">
          {(a) => <Input {...a} type="datetime-local" {...register("startsAt")} />}
        </Field>
        <Field label="Show until" error={errors.endsAt?.message} hint="Empty = no end">
          {(a) => <Input {...a} type="datetime-local" {...register("endsAt")} />}
        </Field>
        <Checkbox label="Active" {...register("isActive")} className="sm:col-span-2" />
      </form>
    </Modal>
  );
}

export default function Banners() {
  const [placement, setPlacement] = useParamState("placement", "all");
  const { data = [], isLoading, isError, error, refetch, isFetching } = useAdminBannersQuery();
  const [update] = useAdminUpdateBannerMutation();
  const [remove] = useAdminDeleteBannerMutation();
  const [confirm, dialog] = useConfirm();
  const [editing, setEditing] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [now] = useState(() => Date.now());

  const rows = placement === "all" ? data : data.filter((b) => b.placement === placement);
  const counts = Object.fromEntries(PLACEMENTS.map((p) => [p, data.filter((b) => b.placement === p).length]));

  const toggle = async (b) => {
    setBusyId(b._id);
    await act(update({ id: b._id, isActive: !b.isActive }).unwrap(), b.isActive ? "Banner hidden" : "Banner activated");
    setBusyId(null);
  };
  const onDelete = async (b) => {
    if (!(await confirm({ title: "Delete this banner?", message: `“${b.title}” will be removed from the storefront. This can't be undone.`, confirmLabel: "Delete" }))) return;
    setBusyId(b._id);
    await act(remove(b._id).unwrap(), "Banner deleted");
    setBusyId(null);
  };

  return (
    <div>
      <PageHeader
        title="Banners"
        description="Storefront hero slides, offer strips and sidebar promos."
        actions={
          <Button onClick={() => setEditing("new")}>
            <FiPlus className="h-4 w-4" aria-hidden /> New banner
          </Button>
        }
      />
      <Tabs
        className="mb-4"
        value={placement}
        onChange={setPlacement}
        tabs={[{ value: "all", label: "All", count: data.length }, ...PLACEMENTS.map((p) => ({ value: p, label: p === "hero" ? "Hero" : p === "offer" ? "Offer" : "Sidebar", count: counts[p] }))]}
      />
      {isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-64" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !rows.length ? (
        <EmptyState title="No banners here" description="Create a banner to promote a sale, category or collection." action={<Button onClick={() => setEditing("new")}>New banner</Button>} />
      ) : (
        <ul className={cn("grid gap-4 transition-opacity sm:grid-cols-2 xl:grid-cols-3", isFetching && "opacity-70")}>
          {rows.map((b) => {
            const s = scheduleState(b, now);
            return (
              <li key={b._id} className="flex flex-col overflow-hidden rounded-xl border border-gray-200 bg-white shadow-sm">
                <Img src={b.image} alt="" w={600} className="aspect-[3/1] w-full bg-gray-100 object-cover" />
                <div className="flex flex-1 flex-col gap-2 p-4">
                  <div className="flex flex-wrap items-center gap-2">
                    <Badge tone="indigo">{b.placement}</Badge>
                    <Badge tone={s.tone}>{s.label}</Badge>
                    <span className="ml-auto text-xs text-gray-500">Order {b.sortOrder ?? 0}</span>
                  </div>
                  <div className="min-w-0">
                    <h3 className="truncate font-semibold text-gray-900">{b.title}</h3>
                    {b.subtitle && <p className="line-clamp-2 text-sm text-gray-600">{b.subtitle}</p>}
                  </div>
                  <p className="text-xs text-gray-500">
                    {b.startsAt || b.endsAt ? `${b.startsAt ? dateTime(b.startsAt) : "Now"} → ${b.endsAt ? dateTime(b.endsAt) : "no end"}` : "Always on"}
                  </p>
                  {b.link && (
                    <a href={b.link} target="_blank" rel="noreferrer" className="inline-flex w-fit items-center gap-1 truncate text-xs text-green-700 hover:underline">
                      {b.cta || "Link"}: {b.link} <FiExternalLink className="h-3 w-3" aria-hidden />
                    </a>
                  )}
                  <div className="mt-auto flex items-center justify-end gap-1 pt-2">
                    <Button size="sm" variant="outline" onClick={() => toggle(b)} disabled={busyId === b._id}>
                      {b.isActive ? "Deactivate" : "Activate"}
                    </Button>
                    <IconButton label={`Edit ${b.title}`} onClick={() => setEditing(b)}>
                      <FiEdit2 className="h-4 w-4" />
                    </IconButton>
                    <IconButton label={`Delete ${b.title}`} onClick={() => onDelete(b)} disabled={busyId === b._id} className="hover:text-red-600">
                      <FiTrash2 className="h-4 w-4" />
                    </IconButton>
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      )}
      {editing && <BannerModal banner={editing === "new" ? null : editing} onClose={() => setEditing(null)} />}
      {dialog}
    </div>
  );
}
