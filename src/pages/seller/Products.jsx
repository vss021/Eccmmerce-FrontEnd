import { useMemo, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useFieldArray, useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiAlertCircle, FiArchive, FiEdit2, FiExternalLink, FiPackage, FiPlus, FiSend, FiTrash2, FiUpload } from "react-icons/fi";
import { errMsg } from "../../api/base.js";
import {
  useArchiveSellerProductMutation,
  useDeleteSellerProductMutation,
  useSellerProductsQuery,
  useSellerProfileQuery,
  useSubmitSellerProductMutation,
  useUpdateSellerStockMutation,
} from "../../api/seller.js";
import { useAuth } from "../../features/hooks.js";
import { act, SearchInput, useConfirm, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { Badge, Button, Checkbox, EmptyState, ErrorState, Img, Input, Modal, PageHeader, Pagination, Skeleton, StatusBadge, Table, Tabs } from "../../components/ui/index.jsx";
import { cn, date, money, toPaise, toRupees, variantLabel } from "../../lib/format.js";

const STATUS_TABS = [
  { value: "", label: "All" },
  { value: "draft", label: "Drafts" },
  { value: "pending_review", label: "In review" },
  { value: "published", label: "Live" },
  { value: "rejected", label: "Needs changes" },
  { value: "archived", label: "Archived" },
];
const LOW = 5; // server's lowStock filter is totalStock <= 5

// ---------------------------------------------------------------- quick stock & price
const rupees = (label) => z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number({ message: `Enter ${label}` }).min(0, "Can't be negative").max(10_000_000));
const quickSchema = z.object({
  rows: z.array(
    z
      .object({
        variantId: z.string(),
        stock: z.preprocess((v) => (v === "" || v == null ? undefined : Number(v)), z.number({ message: "Enter stock" }).int("Whole numbers only").min(0, "Can't be negative").max(1_000_000)),
        price: rupees("a price"),
        mrp: rupees("the MRP"),
      })
      .refine((r) => r.mrp >= r.price, { path: ["mrp"], message: "MRP must be ≥ price" })
  ),
});

function QuickStockModal({ product, onClose }) {
  const [save] = useUpdateSellerStockMutation();
  const initial = useMemo(
    () => product.variants.map((v) => ({ variantId: v._id, stock: String(v.stock), price: String(toRupees(v.price)), mrp: String(toRupees(v.mrp)) })),
    [product]
  );
  const {
    register,
    control,
    handleSubmit,
    formState: { errors, isSubmitting, isDirty },
  } = useForm({ resolver: zodResolver(quickSchema), defaultValues: { rows: initial } });
  const { fields } = useFieldArray({ control, name: "rows" });

  const submit = handleSubmit(async ({ rows }) => {
    const changed = rows
      .map((r, i) => {
        const v = product.variants[i];
        const body = {};
        if (r.stock !== v.stock) body.stock = r.stock;
        if (toPaise(r.price) !== v.price) body.price = toPaise(r.price);
        if (toPaise(r.mrp) !== v.mrp) body.mrp = toPaise(r.mrp);
        return Object.keys(body).length ? { id: product._id, variantId: r.variantId, ...body } : null;
      })
      .filter(Boolean);
    if (!changed.length) return onClose();
    let failed = 0;
    for (const c of changed) {
      try {
        await save(c).unwrap();
      } catch (e) {
        failed++;
        toast.error(errMsg(e));
      }
    }
    if (!failed) {
      toast.success(`Updated ${changed.length} variant${changed.length > 1 ? "s" : ""}`);
      onClose();
    }
  });

  return (
    <Modal
      open
      onClose={onClose}
      size="lg"
      title={`Stock & price · ${product.name}`}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="quick-stock" loading={isSubmitting} disabled={!isDirty || isSubmitting}>
            Save
          </Button>
        </>
      }
    >
      <form id="quick-stock" onSubmit={submit} noValidate>
        <p className="mb-3 text-sm text-gray-500">Quick edits apply immediately and don't send the product back for review.</p>
        <div className="overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-gray-500">
                <th scope="col" className="py-2 pr-3 font-semibold">Variant</th>
                <th scope="col" className="px-2 py-2 font-semibold">Stock</th>
                <th scope="col" className="px-2 py-2 font-semibold">Price ₹</th>
                <th scope="col" className="px-2 py-2 font-semibold">MRP ₹</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {fields.map((f, i) => {
                const v = product.variants[i];
                const e = errors.rows?.[i] || {};
                const name = `${v.sku}${variantLabel(v.attributes) ? ` (${variantLabel(v.attributes)})` : ""}`;
                return (
                  <tr key={f.id} className="align-top">
                    <th scope="row" className="py-2 pr-3 text-left font-normal">
                      <span className="block font-medium text-gray-900">{v.sku}</span>
                      <span className="text-xs text-gray-500">{variantLabel(v.attributes) || "Default"}</span>
                      {v.isActive === false && <Badge className="ml-1">Inactive</Badge>}
                    </th>
                    {[
                      ["stock", "Stock", 1],
                      ["price", "Price", "0.01"],
                      ["mrp", "MRP", "0.01"],
                    ].map(([k, l, step]) => (
                      <td key={k} className="px-2 py-2">
                        <Input
                          type="number"
                          min={0}
                          step={step}
                          aria-label={`${l} for ${name}`}
                          aria-invalid={Boolean(e[k]) || undefined}
                          className="w-28"
                          {...register(`rows.${i}.${k}`)}
                        />
                        {e[k] && (
                          <p role="alert" className="mt-1 text-xs text-red-600">
                            {e[k].message}
                          </p>
                        )}
                      </td>
                    ))}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </form>
    </Modal>
  );
}

// ---------------------------------------------------------------- page
export default function Products() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [status, setStatus] = useParamState("status", "");
  const [q, setQ] = useParamState("q", "");
  const [lowStock, setLowStock] = useParamState("lowStock", "");
  const [page, setPage] = useParamState("page", 1);
  const [stockFor, setStockFor] = useState(null);
  const [busyId, setBusyId] = useState(null);
  const [confirm, dialog] = useConfirm();

  const { data: profile } = useSellerProfileQuery(undefined, { skip: !user || user.role === "admin" });
  const autoPublish = user?.role === "admin" || profile?.autoApproveProducts;
  const params = { status, q, lowStock: lowStock ? "true" : undefined, page, limit: 20 };
  const { data, isLoading, isFetching, isError, error, refetch } = useSellerProductsQuery(params);
  const [submit] = useSubmitSellerProductMutation();
  const [archive] = useArchiveSellerProductMutation();
  const [remove] = useDeleteSellerProductMutation();

  const run = async (id, fn) => {
    setBusyId(id);
    await fn();
    setBusyId(null);
  };
  const onSubmit = (p) => run(p._id, () => act(submit(p._id).unwrap()));
  const onArchive = async (p) => {
    const ok = await confirm({
      title: "Unlist this product?",
      message: (
        <>
          <strong>{p.name}</strong> will be hidden from the store. You can submit it again any time.
        </>
      ),
      confirmLabel: "Unlist",
      tone: "warning",
    });
    if (ok) run(p._id, () => act(archive(p._id).unwrap()));
  };
  const onDelete = async (p) => {
    const ok = await confirm({
      title: "Delete this product?",
      message: (
        <>
          <strong>{p.name}</strong> will be permanently deleted with its images. Products that already have orders are archived instead.
        </>
      ),
      confirmLabel: "Delete",
    });
    if (ok) run(p._id, () => act(remove(p._id).unwrap()));
  };

  const filtered = Boolean(status || q || lowStock);
  const columns = [
    {
      key: "product",
      header: "Product",
      className: "min-w-[16rem]",
      render: (p) => (
        <div className="flex gap-3">
          <Img src={p.images?.[0]?.url} alt="" w={96} className="h-12 w-12 shrink-0 rounded-lg border border-gray-100 object-cover" />
          <div className="min-w-0">
            <Link to={`/seller/products/${p._id}`} className="line-clamp-2 font-medium text-gray-900 hover:text-green-700 hover:underline">
              {p.name}
            </Link>
            <p className="text-xs text-gray-500">
              {p.category?.name || "—"} · {p.variants?.length || 0} variant{p.variants?.length === 1 ? "" : "s"}
            </p>
            {p.status === "rejected" && p.rejectionReason && (
              <p className="mt-1 flex gap-1 text-xs text-red-700">
                <FiAlertCircle className="mt-0.5 h-3 w-3 shrink-0" aria-hidden /> {p.rejectionReason}
              </p>
            )}
          </div>
        </div>
      ),
    },
    {
      key: "price",
      header: "Price",
      className: "whitespace-nowrap",
      render: (p) => (p.priceMin === p.priceMax ? money(p.priceMin) : `${money(p.priceMin)} – ${money(p.priceMax)}`),
    },
    {
      key: "stock",
      header: "Stock",
      render: (p) => (
        <button
          type="button"
          onClick={() => setStockFor(p)}
          className="inline-flex flex-col items-start rounded px-1 text-left hover:bg-gray-100"
          aria-label={`Edit stock and price for ${p.name}, ${p.totalStock} in stock`}
        >
          <span className={cn("font-medium tabular-nums", p.totalStock === 0 ? "text-red-700" : p.totalStock <= LOW ? "text-amber-700" : "text-gray-900")}>{p.totalStock}</span>
          {p.totalStock === 0 ? <Badge tone="red">Out of stock</Badge> : p.totalStock <= LOW ? <Badge tone="amber">Low</Badge> : <span className="text-xs text-gray-400">Edit</span>}
        </button>
      ),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={p.status} />
          {p.isFeatured && <Badge tone="indigo">Featured</Badge>}
        </div>
      ),
    },
    { key: "updated", header: "Updated", className: "whitespace-nowrap text-gray-500", render: (p) => date(p.updatedAt) },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      className: "text-right",
      render: (p) => {
        const busy = busyId === p._id;
        const canSubmit = ["draft", "rejected", "archived"].includes(p.status);
        return (
          <div className="flex items-center justify-end gap-1">
            {canSubmit && (
              <Button size="sm" variant="outline" onClick={() => onSubmit(p)} disabled={busy} title={autoPublish ? "Publish" : "Submit for review"}>
                <FiSend className="h-3.5 w-3.5" aria-hidden /> {autoPublish ? "Publish" : "Submit"}
              </Button>
            )}
            {p.status === "published" && (
              <a href={`/product/${p.slug}`} target="_blank" rel="noreferrer" className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100" aria-label={`View ${p.name} on store`} title="View on store">
                <FiExternalLink className="h-4 w-4" />
              </a>
            )}
            <Link to={`/seller/products/${p._id}`} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100" aria-label={`Edit ${p.name}`} title="Edit">
              <FiEdit2 className="h-4 w-4" />
            </Link>
            {p.status !== "archived" && (
              <button type="button" onClick={() => onArchive(p)} disabled={busy} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-gray-100 disabled:opacity-40" aria-label={`Unlist ${p.name}`} title="Unlist">
                <FiArchive className="h-4 w-4" />
              </button>
            )}
            <button type="button" onClick={() => onDelete(p)} disabled={busy} className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-gray-600 hover:bg-red-50 hover:text-red-600 disabled:opacity-40" aria-label={`Delete ${p.name}`} title="Delete">
              <FiTrash2 className="h-4 w-4" />
            </button>
          </div>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Products"
        description={data?.meta ? `${data.meta.total.toLocaleString("en-IN")} product${data.meta.total === 1 ? "" : "s"}${filtered ? " match your filters" : ""}` : "Manage your catalogue"}
        actions={
          <>
            <Button variant="outline" to="/seller/products/import">
              <FiUpload className="h-4 w-4" aria-hidden /> Bulk import
            </Button>
            <Button to="/seller/products/new">
              <FiPlus className="h-4 w-4" aria-hidden /> Add product
            </Button>
          </>
        }
      />

      <Tabs tabs={STATUS_TABS} value={status} onChange={setStatus} className="mb-4" />
      <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search by product name" label="Search products" className="sm:max-w-sm sm:flex-1" />
        <Checkbox label={`Low stock only (≤ ${LOW})`} checked={Boolean(lowStock)} onChange={(e) => setLowStock(e.target.checked ? "1" : "")} />
      </div>

      {isLoading ? (
        <div className="space-y-2" aria-busy="true">
          {Array.from({ length: 6 }, (_, i) => (
            <Skeleton key={i} className="h-16 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !data.items.length ? (
        filtered ? (
          <EmptyState title="No products match" description="Try another tab or clear the search." action={<Button variant="outline" onClick={() => navigate("/seller/products")}>Clear filters</Button>} />
        ) : (
          <EmptyState
            icon={FiPackage}
            title="Add your first product"
            description="Create a listing with photos, variants and prices — or import your whole catalogue from a CSV."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button to="/seller/products/new">Add product</Button>
                <Button variant="outline" to="/seller/products/import">
                  Import CSV
                </Button>
              </div>
            }
          />
        )
      ) : (
        <div className={cn("transition-opacity", isFetching && "opacity-60")}>
          <Table columns={columns} rows={data.items} />
          <Pagination page={data.meta.page} pages={data.meta.pages} onChange={setPage} className="mt-4" />
        </div>
      )}

      {stockFor && <QuickStockModal key={stockFor._id} product={stockFor} onClose={() => setStockFor(null)} />}
      {dialog}
    </div>
  );
}
