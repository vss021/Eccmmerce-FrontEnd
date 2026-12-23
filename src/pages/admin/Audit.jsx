import { Fragment, useState } from "react";
import { Link } from "react-router-dom";
import { FiChevronRight, FiX } from "react-icons/fi";
import { useAdminAuditQuery } from "../../api/admin.js";
import { Badge, EmptyState, ErrorState, PageHeader, Pagination, Skeleton } from "../../components/ui/index.jsx";
import { SearchInput, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { cn, dateTime } from "../../lib/format.js";

const ENTITY_LINKS = { Order: (id) => `/admin/orders/${id}`, User: (id) => `/admin/users/${id}` };
const PRESETS = ["order.", "product.", "seller.", "user.", "return.", "payout.", "coupon.", "category.", "review."];

export default function Audit() {
  const [action, setAction] = useParamState("action", "");
  const [actor, setActor] = useParamState("actor", "");
  const [actorLabel, setActorLabel] = useState("");
  const [searchKey, setSearchKey] = useState(0); // remounts the search box when a preset changes the filter
  const [page, setPage] = useParamState("page", 1);
  const [expanded, setExpanded] = useState(() => new Set());
  const { data, isLoading, isError, error, refetch, isFetching } = useAdminAuditQuery({ action, actor, page, limit: 30 });
  const items = data?.items || [];

  const toggle = (id) =>
    setExpanded((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  return (
    <div>
      <PageHeader title="Audit log" description="Every sensitive admin and seller action, newest first." />
      <div className="mb-4 space-y-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
          <SearchInput key={searchKey} value={action} onChange={setAction} placeholder="Action starts with… e.g. order. or product.approve" label="Filter by action prefix" className="sm:w-96" />
          {actor && (
            <span className="inline-flex w-fit items-center gap-2 rounded-full bg-gray-900 py-1 pl-3 pr-1 text-xs text-white">
              Actor: {actorLabel || actor}
              <button
                type="button"
                onClick={() => {
                  setActor("");
                  setActorLabel("");
                }}
                className="rounded-full p-1 hover:bg-white/20"
                aria-label="Clear actor filter"
              >
                <FiX className="h-3 w-3" />
              </button>
            </span>
          )}
        </div>
        <div className="flex flex-wrap gap-1.5" aria-label="Quick action filters">
          {PRESETS.map((p) => (
            <button
              key={p}
              type="button"
              onClick={() => {
                setAction(action === p ? "" : p);
                setSearchKey((k) => k + 1);
              }}
              aria-pressed={action === p}
              className={cn("rounded-full border px-2.5 py-1 font-mono text-xs", action === p ? "border-gray-900 bg-gray-900 text-white" : "border-gray-300 bg-white text-gray-700 hover:bg-gray-50")}
            >
              {p}*
            </button>
          ))}
        </div>
      </div>

      {isLoading ? (
        <Skeleton className="h-96 w-full" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : !items.length ? (
        <EmptyState title="No audit entries match" description={action || actor ? "Try clearing the filters." : undefined} />
      ) : (
        <>
          <div className={cn("overflow-x-auto rounded-xl border border-gray-200 bg-white transition-opacity", isFetching && "opacity-70")}>
            <table className="min-w-full divide-y divide-gray-200 text-sm">
              <thead className="bg-gray-50 text-xs uppercase tracking-wide text-gray-500">
                <tr>
                  <th scope="col" className="w-8 px-2 py-2.5">
                    <span className="sr-only">Details</span>
                  </th>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">Time</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">Actor</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">Action</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">Entity</th>
                  <th scope="col" className="px-4 py-2.5 text-left font-semibold">IP</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100">
                {items.map((e) => {
                  const open = expanded.has(e._id);
                  const hasChanges = e.changes != null && !(typeof e.changes === "object" && !Object.keys(e.changes).length);
                  const link = e.entityId && ENTITY_LINKS[e.entityType]?.(e.entityId);
                  const actorId = e.actor?._id;
                  return (
                    <Fragment key={e._id}>
                      <tr className={cn(open && "bg-gray-50")}>
                        <td className="px-2 py-2.5 align-top">
                          {hasChanges && (
                            <button type="button" onClick={() => toggle(e._id)} aria-expanded={open} aria-controls={`audit-${e._id}`} className="rounded p-1 text-gray-500 hover:bg-gray-200 hover:text-gray-900" aria-label={open ? "Hide changes" : "Show changes"}>
                              <FiChevronRight className={cn("h-4 w-4 transition-transform", open && "rotate-90")} />
                            </button>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 align-top text-gray-700">{dateTime(e.at)}</td>
                        <td className="px-4 py-2.5 align-top">
                          {e.actor ? (
                            <button
                              type="button"
                              className="text-left hover:underline"
                              title="Show only this actor"
                              onClick={() => {
                                setActor(String(actorId));
                                setActorLabel(e.actor.fullName || e.actor.email);
                              }}
                            >
                              <span className="block text-gray-900">{e.actor.fullName || e.actor.email}</span>
                              <span className="block text-xs text-gray-500">
                                {e.actor.email}
                                {e.actorRole && ` · ${e.actorRole}`}
                              </span>
                            </button>
                          ) : (
                            <span className="text-gray-500">System</span>
                          )}
                        </td>
                        <td className="px-4 py-2.5 align-top">
                          <Badge tone="gray" className="font-mono">
                            {e.action}
                          </Badge>
                        </td>
                        <td className="px-4 py-2.5 align-top text-xs">
                          <span className="text-gray-700">{e.entityType || "—"}</span>
                          {e.entityId && (
                            <span className="block font-mono text-gray-500">
                              {link ? (
                                <Link to={link} className="text-green-700 hover:underline">
                                  {e.entityId}
                                </Link>
                              ) : (
                                e.entityId
                              )}
                            </span>
                          )}
                        </td>
                        <td className="whitespace-nowrap px-4 py-2.5 align-top font-mono text-xs text-gray-500">{e.ip || "—"}</td>
                      </tr>
                      {open && (
                        <tr id={`audit-${e._id}`} className="bg-gray-50">
                          <td />
                          <td colSpan={5} className="px-4 pb-3">
                            <pre className="max-h-80 overflow-auto rounded-lg bg-gray-900 p-3 text-xs leading-5 text-gray-100">{JSON.stringify(e.changes, null, 2)}</pre>
                          </td>
                        </tr>
                      )}
                    </Fragment>
                  );
                })}
              </tbody>
            </table>
          </div>
          <div className="mt-4 flex flex-col items-center gap-2 sm:flex-row sm:justify-between">
            <p className="text-xs text-gray-500">{data.meta?.total?.toLocaleString("en-IN")} entries</p>
            <Pagination page={page} pages={data.meta?.pages} onChange={setPage} />
          </div>
        </>
      )}
    </div>
  );
}
