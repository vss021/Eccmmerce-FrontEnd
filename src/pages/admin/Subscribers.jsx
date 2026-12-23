import { toast } from "react-toastify";
import { FiCopy } from "react-icons/fi";
import { useAdminSubscribersQuery } from "../../api/admin.js";
import { Button, ErrorState, PageHeader, Pagination, Skeleton, Table } from "../../components/ui/index.jsx";
import { useParamState } from "../../components/layout/DashboardLayout.jsx";
import { cn, dateTime, titleCase } from "../../lib/format.js";

export default function Subscribers() {
  const [page, setPage] = useParamState("page", 1);
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminSubscribersQuery({ page, limit: 50 });
  const items = data?.items || [];
  const total = data?.meta?.total ?? 0;

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(items.map((s) => s.email).join("\n"));
      toast.success(`Copied ${items.length} email${items.length === 1 ? "" : "s"}`);
    } catch {
      toast.error("Couldn't access the clipboard. Select and copy the emails manually.");
    }
  };

  const columns = [
    { key: "email", header: "Email", render: (s) => <a href={`mailto:${s.email}`} className="text-gray-900 hover:text-green-700 hover:underline">{s.email}</a> },
    { key: "source", header: "Source", render: (s) => <span className="text-gray-600">{s.source ? titleCase(s.source) : "—"}</span> },
    { key: "createdAt", header: "Subscribed", render: (s) => <span className="whitespace-nowrap">{dateTime(s.createdAt)}</span> },
  ];

  return (
    <div>
      <PageHeader
        title="Newsletter subscribers"
        description={isLoading ? "Active newsletter subscribers." : `${total.toLocaleString("en-IN")} active subscriber${total === 1 ? "" : "s"}.`}
        actions={
          <Button variant="outline" onClick={copy} disabled={!items.length}>
            <FiCopy className="h-4 w-4" aria-hidden /> Copy emails on this page
          </Button>
        }
      />
      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <div className={cn("transition-opacity", isFetching && "opacity-70")}>
            <Table columns={columns} rows={items} empty="No subscribers yet" />
          </div>
          <Pagination className="mt-6" page={page} pages={data.meta?.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
