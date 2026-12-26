import { useMemo, useState } from "react";
import { useFieldArray, useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiChevronDown, FiChevronRight, FiEdit2, FiFolder, FiPlus, FiTrash2 } from "react-icons/fi";
import { useAdminCategoriesQuery, useAdminCreateCategoryMutation, useAdminDeleteCategoryMutation, useAdminUpdateCategoryMutation } from "../../api/admin.js";
import { act, applyServerErrors, useConfirm } from "../../components/layout/DashboardLayout.jsx";
import { Badge, Button, Checkbox, EmptyState, ErrorState, Field, IconButton, Img, Input, Modal, PageHeader, Select, Skeleton, Textarea } from "../../components/ui/index.jsx";
import { cn } from "../../lib/format.js";

// ---------------------------------------------------------------- tree helpers
function buildTree(flat = []) {
  const byParent = new Map();
  for (const c of flat) {
    const k = c.parent ? String(c.parent) : "root";
    if (!byParent.has(k)) byParent.set(k, []);
    byParent.get(k).push(c);
  }
  const ids = new Set(flat.map((c) => String(c._id)));
  // orphans (parent deleted) are shown at the root so they stay reachable
  const roots = flat.filter((c) => !c.parent || !ids.has(String(c.parent)));
  const build = (c, depth) => {
    const children = (byParent.get(String(c._id)) || []).map((k) => build(k, depth + 1));
    const total = c.productCount + children.reduce((s, k) => s + k.total, 0);
    return { ...c, depth, children, total };
  };
  return roots.map((c) => build(c, 0));
}

function descendantsOf(flat, id) {
  const out = new Set([String(id)]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const c of flat) {
      if (c.parent && out.has(String(c.parent)) && !out.has(String(c._id))) {
        out.add(String(c._id));
        grew = true;
      }
    }
  }
  return out;
}

/** Options list "Parent › Child" in tree order. */
function flattenForSelect(nodes, prefix = "") {
  return nodes.flatMap((n) => [{ _id: n._id, label: prefix + n.name }, ...flattenForSelect(n.children, `${prefix}${n.name} › `)]);
}

// ---------------------------------------------------------------- form
const optInt = (min, max, msg) => z.string().trim().refine((v) => v === "" || (/^-?\d+$/.test(v) && Number(v) >= min && Number(v) <= max), msg);
const schema = z.object({
  name: z.string().trim().min(2, "At least 2 characters").max(80),
  parent: z.string(),
  image: z.union([z.literal(""), z.string().trim().url("Enter a full image URL (https://…)").max(1000)]),
  description: z.string().max(1000),
  isActive: z.boolean(),
  sortOrder: optInt(-100000, 100000, "Whole number"),
  returnable: z.boolean(),
  returnWindowDays: z.string().trim().refine((v) => /^\d+$/.test(v) && Number(v) <= 60, "0–60 days"),
  commissionRate: z
    .string()
    .trim()
    .refine((v) => v === "" || (/^\d+(\.\d{1,2})?$/.test(v) && Number(v) <= 100), "0–100, or blank to use the platform default"),
  attributes: z
    .array(
      z.object({
        name: z.string().trim().min(1, "Name required").max(30),
        values: z
          .string()
          .refine((v) => v.split(",").filter((x) => x.trim()).length <= 50, "Up to 50 values")
          .refine((v) => v.split(",").every((x) => x.trim().length <= 40), "Each value max 40 characters"),
      })
    )
    .max(10, "Up to 10 filter attributes"),
  seoTitle: z.string().max(70, "Max 70 characters"),
  seoDescription: z.string().max(160, "Max 160 characters"),
});

const toForm = (c, parentId) => ({
  name: c?.name || "",
  parent: c ? (c.parent ? String(c.parent) : "") : parentId || "",
  image: c?.image || "",
  description: c?.description || "",
  isActive: c?.isActive ?? true,
  sortOrder: c?.sortOrder != null ? String(c.sortOrder) : "0",
  returnable: c?.returnable ?? true,
  returnWindowDays: String(c?.returnWindowDays ?? 7),
  commissionRate: c?.commissionRate != null ? String(c.commissionRate) : "",
  attributes: (c?.attributes || []).map((a) => ({ name: a.name, values: (a.values || []).join(", ") })),
  seoTitle: c?.seo?.title || "",
  seoDescription: c?.seo?.description || "",
});

const KNOWN = /^(name|parent|image|description|sortOrder|returnWindowDays|commissionRate|attributes\.\d+\.name)$/;

function CategoryModal({ category, parentId, flat, tree, onClose }) {
  const editing = Boolean(category);
  const [create, createState] = useAdminCreateCategoryMutation();
  const [update, updateState] = useAdminUpdateCategoryMutation();
  const pending = createState.isLoading || updateState.isLoading;
  const {
    register,
    handleSubmit,
    control,
    setError,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema), defaultValues: toForm(category, parentId) });
  const { fields, append, remove } = useFieldArray({ control, name: "attributes" });
  const image = useWatch({ control, name: "image" });
  const returnable = useWatch({ control, name: "returnable" });

  const excluded = useMemo(() => (category ? descendantsOf(flat, category._id) : new Set()), [category, flat]);
  const parentOptions = useMemo(() => flattenForSelect(tree).filter((o) => !excluded.has(String(o._id))), [tree, excluded]);

  const onSubmit = handleSubmit(async (v) => {
    const body = {
      name: v.name.trim(),
      parent: v.parent || null,
      ...(v.image && { image: v.image.trim() }),
      description: v.description.trim(),
      isActive: v.isActive,
      sortOrder: Number(v.sortOrder || 0),
      returnable: v.returnable,
      returnWindowDays: Number(v.returnWindowDays),
      commissionRate: v.commissionRate === "" ? null : Number(v.commissionRate),
      attributes: v.attributes.map((a) => ({
        name: a.name.trim(),
        values: [...new Set(a.values.split(",").map((x) => x.trim()).filter(Boolean))],
      })),
      seo: { ...(v.seoTitle && { title: v.seoTitle.trim() }), ...(v.seoDescription && { description: v.seoDescription.trim() }) },
    };
    try {
      if (editing) await update({ id: category._id, ...body }).unwrap();
      else await create(body).unwrap();
      toast.success(editing ? "Category updated" : "Category created");
      onClose();
    } catch (e) {
      applyServerErrors(e, setError, { known: (n) => KNOWN.test(n), rename: { "seo.title": "seoTitle", "seo.description": "seoDescription" } });
    }
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={editing ? `Edit “${category.name}”` : "New category"}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="category-form" loading={pending}>
            {editing ? "Save changes" : "Create category"}
          </Button>
        </>
      }
    >
      <form id="category-form" onSubmit={onSubmit} className="space-y-5" noValidate>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required error={errors.name?.message}>
            {(a) => <Input {...a} autoFocus {...register("name")} />}
          </Field>
          <Field label="Parent category" error={errors.parent?.message}>
            {(a) => (
              <Select {...a} {...register("parent")}>
                <option value="">— Top level —</option>
                {parentOptions.map((o) => (
                  <option key={o._id} value={o._id}>
                    {o.label}
                  </option>
                ))}
              </Select>
            )}
          </Field>
        </div>

        <div className="flex gap-4">
          <Field label="Image URL" error={errors.image?.message} className="flex-1" hint={editing && category.image ? "An existing image can be replaced but not removed." : undefined}>
            {(a) => <Input {...a} type="url" inputMode="url" placeholder="https://…" {...register("image")} />}
          </Field>
          <div className="mt-6 h-16 w-16 shrink-0 overflow-hidden rounded-lg border bg-gray-50" aria-hidden>
            {image && /^https?:\/\/\S+$/.test(image) ? <Img src={image} alt="" w={120} className="h-full w-full object-cover" /> : <FiFolder className="m-auto mt-5 h-6 w-6 text-gray-300" />}
          </div>
        </div>

        <Field label="Description" error={errors.description?.message}>
          {(a) => <Textarea {...a} rows={3} {...register("description")} />}
        </Field>

        <div className="grid gap-4 sm:grid-cols-3">
          <Field label="Sort order" error={errors.sortOrder?.message} hint="Lower shows first">
            {(a) => <Input {...a} inputMode="numeric" {...register("sortOrder")} />}
          </Field>
          <Field label="Return window (days)" error={errors.returnWindowDays?.message}>
            {(a) => <Input {...a} inputMode="numeric" readOnly={!returnable} className={cn(!returnable && "bg-gray-100 text-gray-400")} {...register("returnWindowDays")} />}
          </Field>
          <Field label="Commission override (%)" error={errors.commissionRate?.message} hint="Blank = platform default">
            {(a) => <Input {...a} inputMode="decimal" placeholder="10" {...register("commissionRate")} />}
          </Field>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2">
          <Checkbox label="Active (visible in the store)" {...register("isActive")} />
          <Checkbox label="Returnable" {...register("returnable")} />
        </div>

        <fieldset className="space-y-3">
          <legend className="text-sm font-medium text-gray-700">Filter attributes</legend>
          <p className="text-xs text-gray-500">Shown as filters on the category page, e.g. Size → S, M, L, XL.</p>
          {fields.map((f, i) => (
            <div key={f.id} className="flex items-start gap-2">
              <Field label={`Attribute ${i + 1} name`} error={errors.attributes?.[i]?.name?.message} className="w-36 shrink-0">
                {(a) => <Input {...a} placeholder="size" {...register(`attributes.${i}.name`)} />}
              </Field>
              <Field label="Values (comma separated)" error={errors.attributes?.[i]?.values?.message} className="flex-1">
                {(a) => <Input {...a} placeholder="S, M, L, XL" {...register(`attributes.${i}.values`)} />}
              </Field>
              <IconButton label={`Remove attribute ${i + 1}`} className="mt-6 shrink-0" onClick={() => remove(i)}>
                <FiTrash2 className="h-4 w-4" />
              </IconButton>
            </div>
          ))}
          {errors.attributes?.message && <p className="text-xs text-red-600">{errors.attributes.message}</p>}
          {fields.length < 10 && (
            <Button size="sm" variant="outline" onClick={() => append({ name: "", values: "" })}>
              <FiPlus aria-hidden /> Add attribute
            </Button>
          )}
        </fieldset>

        <details className="rounded-lg border border-gray-200 px-4 py-3">
          <summary className="cursor-pointer text-sm font-medium text-gray-700">Search engine listing</summary>
          <div className="mt-3 space-y-3">
            <Field label="SEO title" error={errors.seoTitle?.message}>
              {(a) => <Input {...a} maxLength={70} {...register("seoTitle")} />}
            </Field>
            <Field label="SEO description" error={errors.seoDescription?.message}>
              {(a) => <Textarea {...a} rows={2} maxLength={160} {...register("seoDescription")} />}
            </Field>
          </div>
        </details>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- tree rows
function Row({ node, collapsed, onToggle, onEdit, onAdd, onDelete }) {
  const open = !collapsed.has(String(node._id));
  const hasKids = node.children.length > 0;
  return (
    <li role="treeitem" aria-expanded={hasKids ? open : undefined} aria-level={node.depth + 1}>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 border-b border-gray-100 py-2.5 pr-3 hover:bg-gray-50" style={{ paddingLeft: `${0.75 + node.depth * 1.5}rem` }}>
        <div className="flex min-w-0 flex-1 items-center gap-2">
          {hasKids ? (
            <IconButton label={`${open ? "Collapse" : "Expand"} ${node.name}`} className="h-7 w-7" onClick={() => onToggle(node._id)}>
              {open ? <FiChevronDown className="h-4 w-4" /> : <FiChevronRight className="h-4 w-4" />}
            </IconButton>
          ) : (
            <span className="w-7" aria-hidden />
          )}
          {node.image ? <Img src={node.image} alt="" w={64} className="h-8 w-8 shrink-0 rounded object-cover" /> : <FiFolder className="h-5 w-5 shrink-0 text-gray-400" aria-hidden />}
          <div className="min-w-0">
            <p className={cn("truncate font-medium", node.isActive ? "text-gray-900" : "text-gray-400")}>{node.name}</p>
            <p className="truncate text-xs text-gray-500">/{node.slug}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-1.5 text-xs">
          <Badge tone={node.productCount ? "blue" : "gray"}>
            {node.productCount} product{node.productCount === 1 ? "" : "s"}
            {hasKids && node.total !== node.productCount && ` · ${node.total} incl. sub`}
          </Badge>
          {!node.isActive && <Badge tone="amber">Inactive</Badge>}
          {node.commissionRate != null && <Badge tone="indigo">{node.commissionRate}% commission</Badge>}
          {!node.returnable ? <Badge>Non-returnable</Badge> : <span className="text-gray-500">{node.returnWindowDays}-day returns</span>}
          <span className="text-gray-400">#{node.sortOrder ?? 0}</span>
        </div>
        <div className="flex items-center">
          <IconButton label={`Add sub-category under ${node.name}`} onClick={() => onAdd(node._id)}>
            <FiPlus className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Edit ${node.name}`} onClick={() => onEdit(node)}>
            <FiEdit2 className="h-4 w-4" />
          </IconButton>
          <IconButton label={`Delete ${node.name}`} className="hover:text-red-600" onClick={() => onDelete(node)}>
            <FiTrash2 className="h-4 w-4" />
          </IconButton>
        </div>
      </div>
      {hasKids && open && (
        <ul role="group">
          {node.children.map((k) => (
            <Row key={k._id} node={k} collapsed={collapsed} onToggle={onToggle} onEdit={onEdit} onAdd={onAdd} onDelete={onDelete} />
          ))}
        </ul>
      )}
    </li>
  );
}

export default function AdminCategories() {
  const { data: flat = [], isLoading, isError, error, refetch, isFetching } = useAdminCategoriesQuery();
  const [del] = useAdminDeleteCategoryMutation();
  const [confirm, dialog] = useConfirm();
  const [collapsed, setCollapsed] = useState(() => new Set());
  const [modal, setModal] = useState(null); // { category?, parentId? }
  const tree = useMemo(() => buildTree(flat), [flat]);

  const toggle = (id) =>
    setCollapsed((s) => {
      const n = new Set(s);
      const k = String(id);
      if (n.has(k)) n.delete(k);
      else n.add(k);
      return n;
    });

  const onDelete = async (node) => {
    const ok = await confirm({
      title: `Delete “${node.name}”?`,
      message: node.productCount || node.children.length ? "This category still has products or sub-categories, so it can't be deleted. Move them first or mark it inactive instead." : "This can't be undone.",
      confirmLabel: "Delete",
    });
    if (!ok) return;
    await act(del(node._id).unwrap(), "Category deleted");
  };

  return (
    <div className="space-y-5">
      <PageHeader
        title="Categories"
        description={`${flat.length} categor${flat.length === 1 ? "y" : "ies"} · ${flat.filter((c) => !c.isActive).length} inactive`}
        actions={
          <>
            {tree.length > 0 && (
              <Button variant="ghost" onClick={() => setCollapsed((s) => (s.size ? new Set() : new Set(flat.map((c) => String(c._id)))))}>
                {collapsed.size ? "Expand all" : "Collapse all"}
              </Button>
            )}
            <Button onClick={() => setModal({})}>
              <FiPlus aria-hidden /> New category
            </Button>
          </>
        }
      />
      {isLoading ? (
        <Skeleton className="h-96" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !tree.length ? (
        <EmptyState icon={FiFolder} title="No categories yet" description="Create your first top-level category." action={<Button onClick={() => setModal({})}>New category</Button>} />
      ) : (
        <div className={cn("overflow-x-auto rounded-xl border border-gray-200 bg-white transition-opacity", isFetching && "opacity-60")}>
          <ul role="tree" aria-label="Categories" className="min-w-[36rem]">
            {tree.map((n) => (
              <Row key={n._id} node={n} collapsed={collapsed} onToggle={toggle} onEdit={(c) => setModal({ category: c })} onAdd={(pid) => setModal({ parentId: String(pid) })} onDelete={onDelete} />
            ))}
          </ul>
        </div>
      )}
      {modal && <CategoryModal category={modal.category} parentId={modal.parentId} flat={flat} tree={tree} onClose={() => setModal(null)} />}
      {dialog}
    </div>
  );
}
