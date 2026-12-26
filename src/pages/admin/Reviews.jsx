import { useState } from "react";
import { Link } from "react-router-dom";
import { FiEye, FiEyeOff, FiFlag, FiThumbsUp } from "react-icons/fi";
import { useAdminModerateReviewMutation, useAdminReviewsQuery } from "../../api/admin.js";
import { Badge, Button, EmptyState, ErrorState, Img, PageHeader, Pagination, Skeleton, Stars, StatusBadge, Tabs } from "../../components/ui/index.jsx";
import { act, useConfirm, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { cn, date } from "../../lib/format.js";

const FILTERS = [
  { value: "all", label: "All" },
  { value: "reported", label: "Reported" },
  { value: "hidden", label: "Hidden" },
  { value: "published", label: "Published" },
];
const paramsFor = (f) => (f === "reported" ? { reported: "true" } : f === "hidden" || f === "published" ? { status: f } : {});

export default function Reviews() {
  const [filter, setFilter] = useParamState("filter", "reported");
  const [page, setPage] = useParamState("page", 1);
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminReviewsQuery({ ...paramsFor(filter), page, limit: 20 });
  const [moderate] = useAdminModerateReviewMutation();
  const [confirm, dialog] = useConfirm();
  const [busyId, setBusyId] = useState(null);

  const setStatus = async (r, status) => {
    if (status === "hidden") {
      const ok = await confirm({
        title: "Hide this review?",
        message: "It will disappear from the product page and stop counting towards the product's rating.",
        confirmLabel: "Hide review",
        tone: "warning",
      });
      if (!ok) return;
    }
    setBusyId(r._id);
    await act(moderate({ id: r._id, status }).unwrap(), status === "hidden" ? "Review hidden" : "Review published and reports cleared");
    setBusyId(null);
  };

  const items = data?.items || [];
  return (
    <div>
      <PageHeader title="Reviews" description="Moderate customer reviews. Reported reviews are listed first." />
      <Tabs className="mb-4" tabs={FILTERS} value={filter} onChange={setFilter} />
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-32 w-full" />
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !items.length ? (
        <EmptyState title={filter === "reported" ? "No reported reviews" : "No reviews here"} description={filter === "reported" ? "Nothing needs moderation right now." : undefined} />
      ) : (
        <>
          <ul className={cn("space-y-3 transition-opacity", isFetching && "opacity-70")}>
            {items.map((r) => (
              <li key={r._id} className="rounded-xl border border-gray-200 bg-white p-4 shadow-sm">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                  <div className="min-w-0 flex-1 space-y-2">
                    <div className="flex flex-wrap items-center gap-2">
                      <Stars value={r.rating} />
                      <StatusBadge status={r.status} />
                      {r.reports > 0 && (
                        <Badge tone="red">
                          <FiFlag className="mr-1 h-3 w-3" aria-hidden />
                          {r.reports} report{r.reports > 1 ? "s" : ""}
                        </Badge>
                      )}
                      {r.verifiedPurchase && <Badge tone="green">Verified purchase</Badge>}
                    </div>
                    {r.product ? (
                      <Link to={`/product/${r.product.slug}`} target="_blank" className="block truncate text-sm font-medium text-green-700 hover:underline">
                        {r.product.name}
                      </Link>
                    ) : (
                      <p className="text-sm text-gray-500">Deleted product</p>
                    )}
                    {r.title && <h3 className="font-semibold text-gray-900">{r.title}</h3>}
                    {r.comment && <p className="whitespace-pre-line break-words text-sm text-gray-700">{r.comment}</p>}
                    {r.images?.length > 0 && (
                      <div className="flex flex-wrap gap-2">
                        {r.images.map((img, i) => (
                          <a key={img.url + i} href={img.url} target="_blank" rel="noreferrer" className="block h-16 w-16 overflow-hidden rounded-lg border">
                            <Img src={img.url} alt={`Review photo ${i + 1}`} w={160} className="h-full w-full object-cover" />
                          </a>
                        ))}
                      </div>
                    )}
                    {r.sellerReply?.text && (
                      <p className="rounded-lg bg-gray-50 px-3 py-2 text-sm text-gray-700">
                        <span className="font-medium">Seller reply:</span> {r.sellerReply.text}
                      </p>
                    )}
                    <p className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
                      <span>
                        {r.user?.fullName || "Customer"}
                        {r.user?.email && ` · ${r.user.email}`}
                      </span>
                      <span>{date(r.createdAt)}</span>
                      <span className="inline-flex items-center gap-1">
                        <FiThumbsUp className="h-3 w-3" aria-hidden /> {r.helpfulCount || 0} helpful
                      </span>
                    </p>
                  </div>
                  <div className="flex shrink-0 flex-col items-stretch gap-1 sm:w-40">
                    {r.status === "published" ? (
                      <Button size="sm" variant="outline" onClick={() => setStatus(r, "hidden")} disabled={busyId === r._id}>
                        <FiEyeOff className="h-4 w-4" aria-hidden /> Hide
                      </Button>
                    ) : null}
                    {(r.status === "hidden" || r.reports > 0) && (
                      <Button size="sm" variant={r.status === "hidden" ? "primary" : "outline"} onClick={() => setStatus(r, "published")} disabled={busyId === r._id}>
                        <FiEye className="h-4 w-4" aria-hidden /> {r.status === "hidden" ? "Publish" : "Keep & clear reports"}
                      </Button>
                    )}
                    {(r.status === "hidden" || r.reports > 0) && <p className="text-center text-[11px] text-gray-500">Publishing clears reports</p>}
                  </div>
                </div>
              </li>
            ))}
          </ul>
          <Pagination className="mt-6" page={page} pages={data.meta?.pages} onChange={setPage} />
        </>
      )}
      {dialog}
    </div>
  );
}
