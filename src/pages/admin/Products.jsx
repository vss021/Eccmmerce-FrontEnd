import { FiArchive, FiCheck, FiExternalLink, FiStar, FiX } from "react-icons/fi";
import { useAdminModerateProductMutation, useAdminProductsQuery } from "../../api/admin.js";
import { act, SearchInput, useConfirm, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { Badge, Button, ErrorState, Img, PageHeader, Pagination, Skeleton, StatusBadge, Table, Tabs } from "../../components/ui/index.jsx";
import { cn, money } from "../../lib/format.js";

const TABS = [
  { value: "pending_review", label: "Pending review" },
  { value: "published", label: "Published" },
  { value: "draft", label: "Drafts" },
  { value: "rejected", label: "Rejected" },
  { value: "archived", label: "Archived" },
  { value: "all", label: "All" },
];

const priceRange = (p) => (p.priceMin === p.priceMax ? money(p.priceMin) : `${money(p.priceMin)} – ${money(p.priceMax)}`);

export default function AdminProducts() {
  const [status, setStatus] = useParamState("status", "pending_review");
  const [q, setQ] = useParamState("q", "");
  const [page, setPage] = useParamState("page", 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useAdminProductsQuery({ status: status === "all" ? undefined : status, q, page, limit: 20 });
  const [moderate, { isLoading: busy, originalArgs }] = useAdminModerateProductMutation();
  const [confirm, dialog] = useConfirm();
  const pendingId = busy ? originalArgs?.id : null;

  const run = async (p, action) => {
    let reason;
    if (action === "reject") {
      const r = await confirm({
        title: `Reject “${p.name}”?`,
        message: "The seller sees this reason and can fix the listing and re-submit.",
        confirmLabel: "Reject product",
        input: { label: "Reason", required: true, minLength: 5, maxLength: 500, placeholder: "e.g. Images contain watermarks; add a clear front photo" },
      });
      if (!r) return;
      reason = r.value;
    }
    if (action === "archive") {
      const ok = await confirm({ title: `Archive “${p.name}”?`, message: "It will be removed from the store. The seller can re-submit it later.", confirmLabel: "Archive" });
      if (!ok) return;
    }
    const msg = { approve: "Product approved and live", reject: "Product rejected", feature: "Product featured on the home page", unfeature: "Removed from featured", archive: "Product archived" }[action];
    await act(moderate({ id: p._id, action, ...(reason && { reason }) }).unwrap(), msg);
  };

  const columns = [
    {
      key: "product",
      header: "Product",
      render: (p) => (
        <div className="flex min-w-[16rem] items-start gap-3">
          <Img src={p.images?.[0]?.url} alt="" w={96} className="h-12 w-12 shrink-0 rounded-md border object-cover" />
          <div className="min-w-0">
            <p className="font-medium text-gray-900">{p.name}</p>
            <p className="text-xs text-gray-500">
              {p.category?.name || "Uncategorised"}
              {p.brand && ` · ${p.brand}`} · {p.variants?.length || 0} variant{p.variants?.length === 1 ? "" : "s"}
            </p>
            <p className="text-xs text-gray-500">
              by {p.seller?.fullName || "Unknown"} {p.seller?.email && <span className="text-gray-400">({p.seller.email})</span>}
            </p>
            {p.status === "rejected" && p.rejectionReason && <p className="mt-1 text-xs text-red-700">Rejected: {p.rejectionReason}</p>}
          </div>
        </div>
      ),
    },
    { key: "price", header: "Price", className: "whitespace-nowrap tabular-nums", render: priceRange },
    {
      key: "stock",
      header: "Stock",
      className: "tabular-nums",
      render: (p) => (p.totalStock === 0 ? <Badge tone="red">Out of stock</Badge> : p.totalStock <= 5 ? <Badge tone="amber">{p.totalStock} left</Badge> : p.totalStock.toLocaleString("en-IN")),
    },
    {
      key: "status",
      header: "Status",
      render: (p) => (
        <div className="flex flex-col items-start gap-1">
          <StatusBadge status={p.status} />
          {p.isFeatured && (
            <Badge tone="indigo">
              <FiStar className="mr-1 h-3 w-3" aria-hidden /> Featured
            </Badge>
          )}
        </div>
      ),
    },
    {
      key: "actions",
      header: <span className="sr-only">Actions</span>,
      render: (p) => {
        const loading = pendingId === p._id;
        return (
          <div className="flex min-w-[14rem] flex-wrap justify-end gap-1.5">
            {["pending_review", "rejected"].includes(p.status) && (
              <Button size="sm" onClick={() => run(p, "approve")} disabled={loading} aria-label={`Approve ${p.name}`}>
                <FiCheck aria-hidden /> Approve
              </Button>
            )}
            {p.status === "pending_review" && (
              <Button size="sm" variant="outline" onClick={() => run(p, "reject")} disabled={loading} aria-label={`Reject ${p.name}`}>
                <FiX aria-hidden /> Reject
              </Button>
            )}
            {p.status === "published" && (
              <Button size="sm" variant="outline" onClick={() => run(p, p.isFeatured ? "unfeature" : "feature")} disabled={loading} aria-label={`${p.isFeatured ? "Unfeature" : "Feature"} ${p.name}`}>
                <FiStar aria-hidden /> {p.isFeatured ? "Unfeature" : "Feature"}
              </Button>
            )}
            {p.status !== "archived" && (
              <Button size="sm" variant="ghost" onClick={() => run(p, "archive")} disabled={loading} aria-label={`Archive ${p.name}`}>
                <FiArchive aria-hidden /> Archive
              </Button>
            )}
            {p.status === "published" && (
              <Button size="sm" variant="ghost" href={`/product/${p.slug}`} target="_blank" rel="noreferrer" aria-label={`View ${p.name} in the store (opens in a new tab)`}>
                <FiExternalLink aria-hidden /> View
              </Button>
            )}
          </div>
        );
      },
    },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Products" description="Moderate seller listings before they go live, and curate featured products." />
      <Tabs tabs={TABS} value={status} onChange={setStatus} />
      <SearchInput value={q} onChange={setQ} placeholder="Search product name" label="Search products" className="sm:max-w-sm" />
      {isLoading ? (
        <Skeleton className="h-96" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className={cn("space-y-4 transition-opacity", isFetching && "opacity-60")}>
          {data.meta.total > 0 && (
            <p className="text-sm text-gray-500">
              {data.meta.total.toLocaleString("en-IN")} product{data.meta.total === 1 ? "" : "s"}
            </p>
          )}
          <Table columns={columns} rows={data.items} empty={status === "pending_review" && !q ? "Nothing to review — the queue is clear" : "No products match"} />
          <Pagination page={data.meta.page} pages={data.meta.pages} onChange={setPage} />
        </div>
      )}
      {dialog}
    </div>
  );
}
