import { useEffect, useMemo, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { Controller, useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiAlertCircle, FiArrowLeft, FiCopy, FiExternalLink, FiPlus, FiSend, FiTrash2, FiX, FiZap } from "react-icons/fi";
import { useConfigQuery } from "../../api/auth.js";
import { useCategoriesQuery } from "../../api/catalog.js";
import { errMsg, fieldErrors } from "../../api/base.js";
import {
  useAiListingMutation,
  useCreateSellerProductMutation,
  useSellerProductQuery,
  useSellerProfileQuery,
  useSubmitSellerProductMutation,
  useUpdateSellerProductMutation,
} from "../../api/seller.js";
import { useAuth } from "../../features/hooks.js";
import { applyServerErrors } from "../../components/layout/DashboardLayout.jsx";
import { Button, Card, Checkbox, ErrorState, Field, IconButton, ImageInput, Input, Modal, PageHeader, PageLoader, Select, StatusBadge, Textarea } from "../../components/ui/index.jsx";
import { cn, discountPct, toPaise, toRupees } from "../../lib/format.js";

const GST_RATES = ["0", "3", "5", "12", "18", "28"];
const MAX_RUPEES = 10_000_000; // zMoney max is 1e9 paise

/** "" / null -> undefined, otherwise Number (NaN fails validation). */
const numInput = (schema) => z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), schema);

const variantSchema = z
  .object({
    _id: z.string().optional(),
    sku: z.string().trim().min(1, "SKU is required").max(64, "Max 64 characters"),
    size: z.string().trim().max(60),
    color: z.string().trim().max(60),
    extra: z.array(z.object({ key: z.string().trim().max(30, "Max 30 characters"), value: z.string().trim().max(60, "Max 60 characters") })),
    price: numInput(z.number({ message: "Enter a price" }).min(0, "Can't be negative").max(MAX_RUPEES, "Too large")),
    mrp: numInput(z.number({ message: "Enter the MRP" }).min(0, "Can't be negative").max(MAX_RUPEES, "Too large")),
    stock: numInput(z.number({ message: "Enter stock" }).int("Whole numbers only").min(0, "Can't be negative").max(1_000_000)),
    isActive: z.boolean(),
    lowStockThreshold: z.any().optional(),
    images: z.any().optional(),
  })
  .refine((v) => v.mrp >= v.price, { path: ["mrp"], message: "MRP must be ≥ price" });

const schema = z
  .object({
    name: z.string().trim().min(3, "At least 3 characters").max(200, "Max 200 characters"),
    brand: z.string().trim().max(80, "Max 80 characters"),
    categoryId: z.string().regex(/^[a-f\d]{24}$/i, "Choose a category"),
    description: z.string().trim().min(20, "Write at least 20 characters").max(10000, "Max 10,000 characters"),
    highlights: z.array(z.object({ value: z.string().trim().max(200, "Max 200 characters") })).max(10, "Up to 10 highlights"),
    tags: z.array(z.string().trim().max(40)).max(20, "Up to 20 tags"),
    images: z
      .array(z.object({ url: z.string().url().max(1000), publicId: z.string().nullish(), alt: z.string().max(200).nullish() }))
      .min(1, "Add at least one image")
      .max(10, "Up to 10 images"),
    specs: z.array(z.object({ key: z.string().trim().max(60, "Max 60 characters"), value: z.string().trim().max(300, "Max 300 characters") })).max(40, "Up to 40 specs"),
    hsnCode: z.string().trim().refine((v) => !v || /^\d{4,8}$/.test(v), "HSN must be 4–8 digits"),
    taxRate: z.enum(GST_RATES, { message: "Choose a GST rate" }),
    weightGrams: numInput(z.number().int("Whole grams").min(0).max(100000, "Max 100 kg").optional()),
    seo: z.object({ title: z.string().trim().max(70, "Max 70 characters"), description: z.string().trim().max(160, "Max 160 characters") }),
    variants: z.array(variantSchema).min(1, "Add at least one variant").max(100, "Up to 100 variants"),
  })
  .superRefine((v, ctx) => {
    const seen = new Map();
    v.variants.forEach((x, i) => {
      const k = x.sku.trim().toLowerCase();
      if (!k) return;
      if (seen.has(k)) ctx.addIssue({ code: "custom", path: ["variants", i, "sku"], message: "SKU must be unique" });
      else seen.set(k, i);
    });
  });

const emptyVariant = () => ({ sku: "", size: "", color: "", extra: [], price: "", mrp: "", stock: "0", isActive: true });

function toForm(p) {
  if (!p)
    return {
      name: "",
      brand: "",
      categoryId: "",
      description: "",
      highlights: [],
      tags: [],
      images: [],
      specs: [],
      hsnCode: "",
      taxRate: "18",
      weightGrams: "",
      seo: { title: "", description: "" },
      variants: [emptyVariant()],
    };
  return {
    name: p.name || "",
    brand: p.brand || "",
    categoryId: String(p.category?._id ?? p.category ?? ""),
    description: p.description || "",
    highlights: (p.highlights || []).map((value) => ({ value })),
    tags: p.tags || [],
    images: (p.images || []).map(({ url, publicId, alt }) => ({ url, ...(publicId && { publicId }), ...(alt && { alt }) })),
    specs: (p.specs || []).map(({ key, value }) => ({ key: key || "", value: value || "" })),
    hsnCode: p.hsnCode || "",
    taxRate: String(p.taxRate ?? 18),
    weightGrams: p.weightGrams ?? "",
    seo: { title: p.seo?.title || "", description: p.seo?.description || "" },
    variants: (p.variants || []).map((v) => {
      const { size = "", color = "", ...rest } = v.attributes || {};
      return {
        _id: v._id,
        sku: v.sku || "",
        size,
        color,
        extra: Object.entries(rest).map(([key, value]) => ({ key, value: String(value ?? "") })),
        price: String(toRupees(v.price)),
        mrp: String(toRupees(v.mrp)),
        stock: String(v.stock ?? 0),
        isActive: v.isActive !== false,
        lowStockThreshold: v.lowStockThreshold,
        images: (v.images || []).map(({ url, publicId, alt }) => ({ url, ...(publicId && { publicId }), ...(alt && { alt }) })),
      };
    }),
  };
}

/** Parsed (zod output) values -> productBody. */
function toBody(v) {
  const opt = (s) => (s && s.trim() ? s.trim() : undefined);
  const seo = { title: opt(v.seo.title), description: opt(v.seo.description) };
  return {
    name: v.name,
    description: v.description,
    brand: opt(v.brand),
    categoryId: v.categoryId,
    highlights: v.highlights.map((h) => h.value.trim()).filter(Boolean),
    tags: v.tags,
    images: v.images.map(({ url, publicId, alt }) => ({ url, ...(publicId && { publicId }), ...(alt && { alt }) })),
    specs: v.specs.filter((s) => s.key.trim() && s.value.trim()),
    hsnCode: opt(v.hsnCode),
    taxRate: Number(v.taxRate),
    weightGrams: v.weightGrams,
    seo: seo.title || seo.description ? seo : undefined,
    variants: v.variants.map((x) => {
      const attributes = {};
      if (x.size) attributes.size = x.size;
      if (x.color) attributes.color = x.color;
      for (const { key, value } of x.extra) if (key.trim() && value.trim()) attributes[key.trim()] = value.trim();
      return {
        ...(x._id && { _id: x._id }),
        sku: x.sku,
        attributes,
        price: toPaise(x.price),
        mrp: toPaise(x.mrp),
        stock: x.stock,
        isActive: x.isActive,
        ...(x.lowStockThreshold != null && { lowStockThreshold: x.lowStockThreshold }),
        ...(x.images?.length && { images: x.images }),
      };
    }),
  };
}

/** Server 422 paths that differ from form paths. */
function renameServerPaths(err) {
  const map = {};
  for (const path of Object.keys(fieldErrors(err))) {
    if (/^highlights\.\d+$/.test(path)) map[path] = `${path}.value`;
    else if (/^tags(\.|$)/.test(path)) map[path] = "tags";
    else if (/^images\./.test(path)) map[path] = "images";
    else if (/^variants\.\d+\.attributes/.test(path)) map[path] = path.replace(/\.attributes.*$/, ".size");
  }
  return map;
}

/** Leaf categories with their full path label ("Men › Clothing"). */
function leafCategories(tree = [], trail = []) {
  return tree.flatMap((c) => {
    const path = [...trail, c.name];
    return c.children?.length ? leafCategories(c.children, path) : [{ _id: String(c._id), label: path.join(" › ") }];
  });
}

// ---------------------------------------------------------------- small editors
function Section({ title, description, children, actions }) {
  return (
    <Card>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          {description && <p className="mt-0.5 text-sm text-gray-500">{description}</p>}
        </div>
        {actions}
      </div>
      <div className="space-y-4">{children}</div>
    </Card>
  );
}

function TagInput({ value = [], onChange, id, max = 20, ...aria }) {
  const [text, setText] = useState("");
  const add = (raw) => {
    const parts = raw
      .split(",")
      .map((t) => t.trim().toLowerCase().slice(0, 40))
      .filter(Boolean);
    const next = [...value];
    for (const p of parts) if (!next.includes(p) && next.length < max) next.push(p);
    onChange(next);
    setText("");
  };
  return (
    <div className="flex min-h-10 flex-wrap items-center gap-1.5 rounded-lg border border-gray-300 bg-white px-2 py-1.5 focus-within:border-green-600 focus-within:ring-2 focus-within:ring-green-600/20">
      {value.map((t) => (
        <span key={t} className="inline-flex items-center gap-1 rounded-full bg-gray-100 px-2 py-0.5 text-xs text-gray-800">
          {t}
          <button type="button" aria-label={`Remove tag ${t}`} onClick={() => onChange(value.filter((x) => x !== t))} className="rounded-full p-0.5 hover:bg-gray-200">
            <FiX className="h-3 w-3" />
          </button>
        </span>
      ))}
      <input
        id={id}
        {...aria}
        value={text}
        disabled={value.length >= max}
        onChange={(e) => (e.target.value.includes(",") ? add(e.target.value) : setText(e.target.value))}
        onKeyDown={(e) => {
          if (e.key === "Enter") {
            e.preventDefault();
            if (text.trim()) add(text);
          } else if (e.key === "Backspace" && !text && value.length) onChange(value.slice(0, -1));
        }}
        onBlur={() => text.trim() && add(text)}
        placeholder={value.length >= max ? "Tag limit reached" : "Type a tag and press Enter"}
        className="h-7 min-w-[8rem] flex-1 border-0 bg-transparent px-1 text-sm outline-none placeholder:text-gray-400"
      />
    </div>
  );
}

function VariantCard({ index, control, register, errors, remove, duplicate, canRemove }) {
  const e = errors.variants?.[index] || {};
  const extra = useFieldArray({ control, name: `variants.${index}.extra` });
  const [price, mrp, sku, existingId] = useWatch({ control, name: [`variants.${index}.price`, `variants.${index}.mrp`, `variants.${index}.sku`, `variants.${index}._id`] });
  const off = discountPct(Number(price) || 0, Number(mrp) || 0);
  return (
    <fieldset className="rounded-xl border border-gray-200 p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <legend className="text-sm font-semibold text-gray-900">
          Variant {index + 1}
          {sku ? <span className="ml-1 font-normal text-gray-500">· {sku}</span> : null}
          {!existingId && <span className="ml-2 rounded bg-blue-50 px-1.5 py-0.5 text-[10px] font-medium uppercase text-blue-700">New</span>}
        </legend>
        <div className="flex items-center gap-1">
          <IconButton label={`Duplicate variant ${index + 1}`} onClick={() => duplicate(index)}>
            <FiCopy className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Remove variant ${index + 1}`} onClick={() => remove(index)} disabled={!canRemove} className="hover:text-red-600 disabled:opacity-40">
            <FiTrash2 className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-6">
        <Field label="SKU" required error={e.sku?.message} className="col-span-2">
          {(a) => <Input {...a} autoComplete="off" {...register(`variants.${index}.sku`)} />}
        </Field>
        <Field label="Size" error={e.size?.message}>
          {(a) => <Input {...a} placeholder="e.g. M" {...register(`variants.${index}.size`)} />}
        </Field>
        <Field label="Colour" error={e.color?.message}>
          {(a) => <Input {...a} placeholder="e.g. Black" {...register(`variants.${index}.color`)} />}
        </Field>
        <Field label="Stock" required error={e.stock?.message} className="col-span-2 md:col-span-2">
          {(a) => <Input {...a} type="number" min={0} step={1} inputMode="numeric" {...register(`variants.${index}.stock`)} />}
        </Field>
        <Field label="Price (₹)" required error={e.price?.message} className="md:col-span-2" hint="GST inclusive">
          {(a) => <Input {...a} type="number" min={0} step="0.01" inputMode="decimal" {...register(`variants.${index}.price`)} />}
        </Field>
        <Field label="MRP (₹)" required error={e.mrp?.message} className="md:col-span-2" hint={off > 0 ? `${off}% off shown to buyers` : "≥ price"}>
          {(a) => <Input {...a} type="number" min={0} step="0.01" inputMode="decimal" {...register(`variants.${index}.mrp`)} />}
        </Field>
        <div className="col-span-2 flex items-end pb-2 md:col-span-2">
          <Checkbox label="Active (available to buy)" {...register(`variants.${index}.isActive`)} />
        </div>
      </div>

      {extra.fields.length > 0 && (
        <div className="mt-3 space-y-2">
          <p className="text-xs font-medium uppercase tracking-wide text-gray-500">Other attributes</p>
          {extra.fields.map((f, j) => (
            <div key={f.id} className="flex items-start gap-2">
              <Field error={e.extra?.[j]?.key?.message} className="flex-1">
                {(a) => <Input {...a} aria-label={`Attribute ${j + 1} name`} placeholder="Name (e.g. storage)" {...register(`variants.${index}.extra.${j}.key`)} />}
              </Field>
              <Field error={e.extra?.[j]?.value?.message} className="flex-1">
                {(a) => <Input {...a} aria-label={`Attribute ${j + 1} value`} placeholder="Value (e.g. 128 GB)" {...register(`variants.${index}.extra.${j}.value`)} />}
              </Field>
              <IconButton label={`Remove attribute ${j + 1}`} onClick={() => extra.remove(j)}>
                <FiX className="h-4 w-4" />
              </IconButton>
            </div>
          ))}
        </div>
      )}
      {extra.fields.length < 6 && (
        <Button variant="ghost" size="sm" className="mt-2" onClick={() => extra.append({ key: "", value: "" })}>
          <FiPlus className="h-4 w-4" aria-hidden /> Add attribute
        </Button>
      )}
    </fieldset>
  );
}

// ---------------------------------------------------------------- AI
const aiSchema = z.object({ notes: z.string().trim().max(2000, "Max 2000 characters"), language: z.enum(["en", "hi"]) });

function AiModal({ open, onClose, getFacts, onResult }) {
  const [generate, { isLoading }] = useAiListingMutation();
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm({ resolver: zodResolver(aiSchema), defaultValues: { notes: "", language: "en" } });
  const facts = open ? getFacts() : null;
  const submit = handleSubmit(async ({ notes, language }) => {
    const f = getFacts();
    if (!f.name && !f.specs.length && !notes) {
      toast.error("Add a product name, some specs or notes first");
      return;
    }
    try {
      const res = await generate({ ...f, notes: notes || undefined, language }).unwrap();
      onResult(res);
      onClose();
    } catch (err) {
      toast.error(errMsg(err));
    }
  });
  return (
    <Modal
      open={open}
      onClose={isLoading ? undefined : onClose}
      title="Draft listing with AI"
      footer={
        <>
          <Button variant="outline" onClick={onClose} disabled={isLoading}>
            Cancel
          </Button>
          <Button type="submit" form="ai-form" loading={isLoading}>
            <FiZap className="h-4 w-4" aria-hidden /> Generate
          </Button>
        </>
      }
    >
      <form id="ai-form" onSubmit={submit} className="space-y-4" noValidate>
        <p className="text-sm text-gray-600">
          We'll draft the description, highlights, tags and SEO text from the facts below. Nothing is saved until you review it and click Save.
        </p>
        {facts && (
          <ul className="space-y-1 rounded-lg bg-gray-50 p-3 text-xs text-gray-700">
            <li>
              <span className="font-medium">Name:</span> {facts.name || <em className="text-gray-400">not set</em>}
            </li>
            <li>
              <span className="font-medium">Brand:</span> {facts.brand || <em className="text-gray-400">not set</em>}
            </li>
            <li>
              <span className="font-medium">Category:</span> {facts.categoryId ? "selected" : <em className="text-gray-400">not set</em>}
            </li>
            <li>
              <span className="font-medium">Specs:</span> {facts.specs.length ? facts.specs.map((s) => `${s.key}: ${s.value}`).join(" · ") : <em className="text-gray-400">none</em>}
            </li>
          </ul>
        )}
        <Field label="Extra notes for the writer" error={errors.notes?.message} hint="Materials, use cases, what's in the box… Only facts you provide are used.">
          {(a) => <Textarea {...a} rows={4} {...register("notes")} />}
        </Field>
        <Field label="Language">
          {(a) => (
            <Select {...a} {...register("language")}>
              <option value="en">English</option>
              <option value="hi">Hindi (हिन्दी)</option>
            </Select>
          )}
        </Field>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- editor
function ProductEditor({ product }) {
  const navigate = useNavigate();
  const isEdit = Boolean(product);
  const { user } = useAuth();
  const { data: config } = useConfigQuery();
  const { data: profile } = useSellerProfileQuery(undefined, { skip: !user || user.role === "admin" });
  const cats = useCategoriesQuery();
  const [create, createState] = useCreateSellerProductMutation();
  const [update, updateState] = useUpdateSellerProductMutation();
  const [submitProduct, submitState] = useSubmitSellerProductMutation();
  const [aiOpen, setAiOpen] = useState(false);
  const [aiTitle, setAiTitle] = useState(null);
  const saving = createState.isLoading || updateState.isLoading;

  const {
    register,
    control,
    handleSubmit,
    setError,
    setValue,
    getValues,
    reset,
    formState: { errors, isDirty, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: toForm(product), mode: "onTouched" });
  const variants = useFieldArray({ control, name: "variants" });
  const highlights = useFieldArray({ control, name: "highlights" });
  const specs = useFieldArray({ control, name: "specs" });
  const [seoTitle, seoDesc, categoryId] = useWatch({ control, name: ["seo.title", "seo.description", "categoryId"] });

  const leaves = useMemo(() => leafCategories(cats.data), [cats.data]);
  const currentMissing = categoryId && cats.data && !leaves.some((c) => c._id === categoryId);

  // Warn before leaving with unsaved changes (browser navigation).
  useEffect(() => {
    if (!isDirty) return;
    const h = (e) => {
      e.preventDefault();
      e.returnValue = "";
    };
    window.addEventListener("beforeunload", h);
    return () => window.removeEventListener("beforeunload", h);
  }, [isDirty]);

  const onSave = handleSubmit(
    async (values) => {
      const body = toBody(values);
      try {
        if (isEdit) {
          const res = await update({ id: product._id, ...body }).unwrap();
          reset(toForm(res.data));
          setAiTitle(null);
          toast.success(res.message || "Product updated");
        } else {
          const res = await create(body).unwrap();
          toast.success(res.message || "Product saved as draft");
          reset(toForm(res.data));
          navigate(`/seller/products/${res.data._id}`, { replace: true });
        }
      } catch (err) {
        applyServerErrors(err, setError, { rename: renameServerPaths(err) });
      }
    },
    () => toast.error("Please fix the highlighted fields")
  );

  const status = product?.status;
  const canSubmit = isEdit && ["draft", "rejected", "archived"].includes(status);
  const autoPublish = user?.role === "admin" || profile?.autoApproveProducts;
  const onSubmitForReview = async () => {
    try {
      const res = await submitProduct(product._id).unwrap();
      toast.success(res.message || (autoPublish ? "Product is live" : "Submitted for review"));
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const getFacts = () => {
    const v = getValues();
    return {
      name: v.name.trim() || undefined,
      brand: v.brand.trim() || undefined,
      categoryId: /^[a-f\d]{24}$/i.test(v.categoryId) ? v.categoryId : undefined,
      specs: v.specs.filter((s) => s.key.trim() && s.value.trim()).map((s) => ({ key: s.key.trim().slice(0, 60), value: s.value.trim().slice(0, 300) })),
    };
  };
  const applyAi = (r) => {
    const opts = { shouldDirty: true, shouldValidate: true };
    if (r.description) setValue("description", r.description.slice(0, 10000), opts);
    if (r.highlights?.length) setValue("highlights", r.highlights.slice(0, 10).map((h) => ({ value: h.slice(0, 200) })), opts);
    if (r.tags?.length) setValue("tags", [...new Set(r.tags.map((t) => t.trim().toLowerCase().slice(0, 40)).filter(Boolean))].slice(0, 20), opts);
    if (r.seoTitle) setValue("seo.title", r.seoTitle.slice(0, 70), opts);
    if (r.seoDescription) setValue("seo.description", r.seoDescription.slice(0, 160), opts);
    setAiTitle(r.title?.trim() && r.title.trim() !== getValues("name").trim() ? r.title.trim().slice(0, 200) : null);
    toast.info("AI draft added — please review before saving");
  };

  const duplicateVariant = (i) => {
    const { _id: _ignored, sku, ...rest } = getValues(`variants.${i}`);
    variants.insert(i + 1, { ...rest, sku: sku ? `${sku}-COPY` : "", extra: rest.extra.map((x) => ({ ...x })) });
  };

  return (
    <>
    <form onSubmit={onSave} noValidate className="pb-24">
      <PageHeader
        title={isEdit ? product.name : "Add product"}
        description={isEdit ? "Changes to a live product are visible to buyers as soon as you save." : "Products are saved as drafts. Submit when you're ready to go live."}
        actions={
          <Button variant="outline" to="/seller/products">
            <FiArrowLeft className="h-4 w-4" aria-hidden /> All products
          </Button>
        }
      />

      {isEdit && (
        <Card className="mb-6">
          <div className="flex flex-wrap items-center gap-3">
            <span className="text-sm text-gray-500">Status</span>
            <StatusBadge status={status} />
            {product.isFeatured && <span className="rounded-full bg-indigo-100 px-2 py-0.5 text-xs font-medium text-indigo-800">Featured</span>}
            {status === "published" && (
              <Link to={`/product/${product.slug}`} className="ml-auto inline-flex items-center gap-1 text-sm font-medium text-green-700 hover:underline" target="_blank" rel="noreferrer">
                View on store <FiExternalLink className="h-3.5 w-3.5" aria-hidden />
              </Link>
            )}
          </div>
          {status === "rejected" && product.rejectionReason && (
            <p role="alert" className="mt-3 flex gap-2 rounded-lg bg-red-50 px-3 py-2 text-sm text-red-800">
              <FiAlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                <span className="font-semibold">Changes requested:</span> {product.rejectionReason}
              </span>
            </p>
          )}
          {status === "pending_review" && <p className="mt-3 text-sm text-gray-600">Our team is reviewing this product. Saving changes keeps it in the queue.</p>}
        </Card>
      )}

      {aiTitle !== null && (
        <div role="status" className="mb-6 rounded-xl border border-indigo-200 bg-indigo-50 p-4 text-sm text-indigo-900">
          <p className="flex items-center gap-2 font-semibold">
            <FiZap className="h-4 w-4" aria-hidden /> AI draft added — review before saving
          </p>
          <p className="mt-1">AI can make mistakes. Check every claim in the description, highlights and tags against your product.</p>
          {aiTitle && (
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <span className="min-w-0 flex-1">
                Suggested title: <span className="font-medium">“{aiTitle}”</span>
              </span>
              <Button
                size="sm"
                variant="outline"
                onClick={() => {
                  setValue("name", aiTitle, { shouldDirty: true, shouldValidate: true });
                  setAiTitle("");
                }}
              >
                Use suggested title
              </Button>
            </div>
          )}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Section
            title="Basic details"
            actions={
              config?.ai ? (
                <Button variant="outline" size="sm" onClick={() => setAiOpen(true)}>
                  <FiZap className="h-4 w-4 text-indigo-600" aria-hidden /> Generate with AI
                </Button>
              ) : null
            }
          >
            <Field label="Product name" required error={errors.name?.message} hint="Brand first, then the key attribute — e.g. “Acme Cotton Crew T-Shirt”">
              {(a) => <Input {...a} {...register("name")} />}
            </Field>
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Category" required error={errors.categoryId?.message}>
                {(a) => (
                  <Select {...a} disabled={cats.isLoading} {...register("categoryId")}>
                    <option value="">{cats.isLoading ? "Loading categories…" : "Select a category"}</option>
                    {currentMissing && <option value={categoryId}>Current category (unavailable)</option>}
                    {leaves.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.label}
                      </option>
                    ))}
                  </Select>
                )}
              </Field>
              <Field label="Brand" error={errors.brand?.message}>
                {(a) => <Input {...a} {...register("brand")} />}
              </Field>
            </div>
            {cats.isError && <p className="text-sm text-red-600">Couldn't load categories. {errMsg(cats.error)}</p>}
            <Field label="Description" required error={errors.description?.message} hint="At least 20 characters. Plain text; blank lines start new paragraphs.">
              {(a) => <Textarea {...a} rows={8} {...register("description")} />}
            </Field>
          </Section>

          <Section title="Images" description="The first image is the cover. Up to 10 images; square, at least 800×800 px works best.">
            <Controller
              control={control}
              name="images"
              render={({ field, fieldState }) => (
                <div>
                  <ImageInput value={field.value} onChange={(v) => field.onChange(v)} folder="products" max={10} />
                  {fieldState.error && (
                    <p role="alert" className="mt-1 text-xs text-red-600">
                      {fieldState.error.message || fieldState.error.root?.message || "Check the images"}
                    </p>
                  )}
                </div>
              )}
            />
          </Section>

          <Section
            title="Variants"
            description="Each size / colour combination is a variant with its own SKU, price and stock."
            actions={
              <Button variant="outline" size="sm" onClick={() => variants.append(emptyVariant())} disabled={variants.fields.length >= 100}>
                <FiPlus className="h-4 w-4" aria-hidden /> Add variant
              </Button>
            }
          >
            {errors.variants?.root?.message && (
              <p role="alert" className="text-sm text-red-600">
                {errors.variants.root.message}
              </p>
            )}
            {variants.fields.map((f, i) => (
              <VariantCard key={f.id} index={i} control={control} register={register} errors={errors} remove={variants.remove} duplicate={duplicateVariant} canRemove={variants.fields.length > 1} />
            ))}
          </Section>

          <Section
            title="Highlights"
            description="Short bullet points shown near the price (up to 10)."
            actions={
              <Button variant="outline" size="sm" onClick={() => highlights.append({ value: "" })} disabled={highlights.fields.length >= 10}>
                <FiPlus className="h-4 w-4" aria-hidden /> Add highlight
              </Button>
            }
          >
            {!highlights.fields.length && <p className="text-sm text-gray-500">No highlights yet.</p>}
            {highlights.fields.map((f, i) => (
              <div key={f.id} className="flex items-start gap-2">
                <Field error={errors.highlights?.[i]?.value?.message} className="flex-1">
                  {(a) => <Input {...a} aria-label={`Highlight ${i + 1}`} placeholder="e.g. 100% combed cotton" {...register(`highlights.${i}.value`)} />}
                </Field>
                <IconButton label={`Remove highlight ${i + 1}`} onClick={() => highlights.remove(i)}>
                  <FiX className="h-4 w-4" />
                </IconButton>
              </div>
            ))}
          </Section>

          <Section
            title="Specifications"
            description="Key facts buyers compare — material, dimensions, warranty… (up to 40)."
            actions={
              <Button variant="outline" size="sm" onClick={() => specs.append({ key: "", value: "" })} disabled={specs.fields.length >= 40}>
                <FiPlus className="h-4 w-4" aria-hidden /> Add spec
              </Button>
            }
          >
            {!specs.fields.length && <p className="text-sm text-gray-500">No specifications yet.</p>}
            {specs.fields.map((f, i) => (
              <div key={f.id} className="flex flex-col gap-2 sm:flex-row sm:items-start">
                <Field error={errors.specs?.[i]?.key?.message} className="sm:w-2/5">
                  {(a) => <Input {...a} aria-label={`Specification ${i + 1} name`} placeholder="Name (e.g. Material)" {...register(`specs.${i}.key`)} />}
                </Field>
                <div className="flex flex-1 items-start gap-2">
                  <Field error={errors.specs?.[i]?.value?.message} className="flex-1">
                    {(a) => <Input {...a} aria-label={`Specification ${i + 1} value`} placeholder="Value (e.g. Cotton)" {...register(`specs.${i}.value`)} />}
                  </Field>
                  <IconButton label={`Remove specification ${i + 1}`} onClick={() => specs.remove(i)}>
                    <FiX className="h-4 w-4" />
                  </IconButton>
                </div>
              </div>
            ))}
          </Section>
        </div>

        <div className="space-y-6">
          <Section title="Search tags" description="Lowercase keywords that help buyers find this product (up to 20).">
            <Controller
              control={control}
              name="tags"
              render={({ field, fieldState }) => (
                <Field label="Tags" error={fieldState.error?.message}>
                  {(a) => <TagInput {...a} value={field.value} onChange={field.onChange} />}
                </Field>
              )}
            />
          </Section>

          <Section title="Tax & shipping">
            <Field label="GST rate" required error={errors.taxRate?.message}>
              {(a) => (
                <Select {...a} {...register("taxRate")}>
                  {GST_RATES.map((r) => (
                    <option key={r} value={r}>
                      {r}%
                    </option>
                  ))}
                </Select>
              )}
            </Field>
            <Field label="HSN code" error={errors.hsnCode?.message} hint="4–8 digits">
              {(a) => <Input {...a} inputMode="numeric" maxLength={8} {...register("hsnCode")} />}
            </Field>
            <Field label="Weight (grams)" error={errors.weightGrams?.message} hint="Packed weight, used for shipping">
              {(a) => <Input {...a} type="number" min={0} step={1} inputMode="numeric" {...register("weightGrams")} />}
            </Field>
          </Section>

          <Section title="Search engine listing" description="Optional. Defaults to the product name and description.">
            <Field label="SEO title" error={errors.seo?.title?.message} hint={`${seoTitle?.length || 0}/70`}>
              {(a) => <Input {...a} maxLength={70} {...register("seo.title")} />}
            </Field>
            <Field label="SEO description" error={errors.seo?.description?.message} hint={`${seoDesc?.length || 0}/160`}>
              {(a) => <Textarea {...a} rows={3} maxLength={160} {...register("seo.description")} />}
            </Field>
          </Section>
        </div>
      </div>

      {/* sticky action bar */}
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-gray-200 bg-white/95 backdrop-blur lg:left-64">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-end gap-2 px-4 py-3 sm:px-6">
          <p className={cn("mr-auto text-xs", isDirty ? "text-amber-700" : "text-gray-500")} aria-live="polite">
            {isDirty ? "You have unsaved changes" : isEdit ? "All changes saved" : "Not saved yet"}
          </p>
          <Button type="submit" variant={canSubmit ? "outline" : "primary"} loading={saving || isSubmitting} disabled={saving || isSubmitting || (isEdit && !isDirty)}>
            {isEdit ? "Save changes" : "Save as draft"}
          </Button>
          {canSubmit && (
            <Button onClick={onSubmitForReview} loading={submitState.isLoading} disabled={isDirty || saving || submitState.isLoading} title={isDirty ? "Save your changes first" : undefined}>
              <FiSend className="h-4 w-4" aria-hidden /> {autoPublish ? "Publish" : "Submit for review"}
            </Button>
          )}
        </div>
      </div>
    </form>
    {/* outside the product <form>: the modal has its own form and must not nest */}
    {config?.ai && <AiModal open={aiOpen} onClose={() => setAiOpen(false)} getFacts={getFacts} onResult={applyAi} />}
    </>
  );
}

export default function ProductForm() {
  const { id } = useParams();
  const q = useSellerProductQuery(id, { skip: !id });
  if (!id) return <ProductEditor key="new" />;
  if (q.isLoading) return <PageLoader label="Loading product…" />;
  if (q.isError) return <ErrorState error={q.error} onRetry={q.refetch} />;
  return <ProductEditor key={id} product={q.data} />;
}
