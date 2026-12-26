import { useState } from "react";
import { Link } from "react-router-dom";
import { FiArrowDownLeft, FiArrowUpRight, FiCreditCard } from "react-icons/fi";
import { Card, EmptyState, ErrorState, PageHeader, Pagination, Skeleton } from "../../components/ui/index.jsx";
import { useWalletQuery } from "../../api/shop.js";
import { cn, dateTime, money } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";

const LIMIT = 15;

export default function Wallet() {
  const [page, setPage] = useState(1);
  const { data, isLoading, isFetching, isError, error, refetch } = useWalletQuery({ page, limit: LIMIT });
  const balance = data?.items?.balance ?? 0;
  const txns = data?.items?.transactions || [];
  const meta = data?.meta;

  return (
    <div>
      <Seo title="My wallet" noindex />
      <PageHeader title="Wallet" description="Refunds and credits land here instantly. Use them at checkout." />

      {isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <>
          <div className="mb-6 rounded-2xl bg-gradient-to-br from-green-600 to-green-700 p-5 text-white shadow-sm sm:p-6">
            <p className="flex items-center gap-2 text-sm text-green-100">
              <FiCreditCard aria-hidden /> Available balance
            </p>
            {isLoading ? <div className="mt-2 h-9 w-40 animate-pulse rounded-md bg-white/30" aria-hidden /> : <p className="mt-1 text-3xl font-bold sm:text-4xl">{money(balance)}</p>}
            <p className="mt-2 text-xs text-green-100">Wallet balance can be used for online payments. It can&apos;t be withdrawn to a bank account.</p>
          </div>

          <Card className="p-0 sm:p-0">
            <h2 className="border-b border-gray-100 px-4 py-3 text-base font-semibold text-gray-900 sm:px-5">Transactions</h2>
            {isLoading ? (
              <div className="space-y-3 p-4">
                {[0, 1, 2].map((i) => (
                  <Skeleton key={i} className="h-10 w-full" />
                ))}
              </div>
            ) : txns.length === 0 ? (
              <EmptyState className="m-4 border-0" title="No transactions yet" description="Refunds to wallet and wallet payments will show up here." />
            ) : (
              <ul className={cn("divide-y divide-gray-100", isFetching && "opacity-60")}>
                {txns.map((t) => {
                  const credit = t.type === "credit";
                  return (
                    <li key={t._id} className="flex items-center gap-3 px-4 py-3 sm:px-5">
                      <span className={cn("flex h-9 w-9 shrink-0 items-center justify-center rounded-full", credit ? "bg-green-100 text-green-700" : "bg-red-50 text-red-600")} aria-hidden>
                        {credit ? <FiArrowDownLeft /> : <FiArrowUpRight />}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-gray-900">{t.reason || (credit ? "Credit" : "Debit")}</p>
                        <p className="text-xs text-gray-500">
                          {dateTime(t.createdAt)}
                          {t.order && (
                            <>
                              {" · "}
                              <Link to={`/account/orders/${t.order}`} className="text-green-700 hover:underline">
                                View order
                              </Link>
                            </>
                          )}
                        </p>
                      </div>
                      <div className="text-right">
                        <p className={cn("text-sm font-semibold", credit ? "text-green-700" : "text-gray-900")}>
                          <span className="sr-only">{credit ? "Credit" : "Debit"} </span>
                          {credit ? "+" : "−"} {money(t.amount)}
                        </p>
                        {t.balanceAfter != null && <p className="text-xs text-gray-400">Bal. {money(t.balanceAfter)}</p>}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
          <Pagination className="mt-5" page={meta?.page || page} pages={meta?.pages} onChange={setPage} />
        </>
      )}
    </div>
  );
}
