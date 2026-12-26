import { Link } from "react-router-dom";
import { FiHelpCircle, FiMessageSquare, FiPlus } from "react-icons/fi";
import { Button, Card, EmptyState, ErrorState, PageHeader, Skeleton, StatusBadge } from "../../components/ui/index.jsx";
import { useMyTicketsQuery } from "../../api/shop.js";
import { cn, dateTime } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";

export default function Support() {
  const { data: tickets = [], isLoading, isError, error, refetch } = useMyTicketsQuery();

  return (
    <div>
      <Seo title="Support requests" noindex />
      <PageHeader
        title="Support"
        description="Your conversations with the ShopSphere support team."
        actions={
          <>
            <Button variant="outline" to="/help">
              <FiHelpCircle aria-hidden /> Help centre
            </Button>
            <Button to="/contact">
              <FiPlus aria-hidden /> New request
            </Button>
          </>
        }
      />
      {isLoading ? (
        <div className="space-y-3">
          {[0, 1].map((i) => (
            <Card key={i} className="space-y-2">
              <Skeleton className="h-4 w-1/2" />
              <Skeleton className="h-3 w-full" />
            </Card>
          ))}
        </div>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : tickets.length === 0 ? (
        <EmptyState
          icon={FiMessageSquare}
          title="No support requests"
          description="Have a question about an order, payment or return? We usually reply within 24 hours."
          action={<Button to="/contact">Contact support</Button>}
        />
      ) : (
        <ul className="space-y-3">
          {tickets.map((t) => {
            const replies = t.replies || [];
            return (
              <li key={t._id}>
                <Card>
                  <details className="group" open={tickets.length === 1}>
                    <summary className="flex cursor-pointer list-none flex-wrap items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-gray-900">{t.subject}</p>
                        <p className="text-xs text-gray-500">
                          Opened {dateTime(t.createdAt)} · {replies.length} repl{replies.length === 1 ? "y" : "ies"} · #{String(t._id).slice(-6).toUpperCase()}
                        </p>
                      </div>
                      <StatusBadge status={t.status} />
                    </summary>
                    <div className="mt-4 space-y-3">
                      <div className="rounded-lg bg-gray-50 p-3">
                        <p className="text-xs font-medium text-gray-500">You wrote · {dateTime(t.createdAt)}</p>
                        <p className="mt-1 whitespace-pre-line text-sm text-gray-800">{t.message}</p>
                      </div>
                      {replies.map((r, i) => (
                        <div key={r._id || i} className={cn("rounded-lg p-3", r.staff ? "ml-4 border border-green-100 bg-green-50 sm:ml-8" : "mr-4 bg-gray-50 sm:mr-8")}>
                          <p className="text-xs font-medium text-gray-500">
                            {r.staff ? "ShopSphere Support" : "You"} · {dateTime(r.at)}
                          </p>
                          <p className="mt-1 whitespace-pre-line text-sm text-gray-800">{r.text}</p>
                        </div>
                      ))}
                      {["resolved", "closed"].includes(t.status) ? (
                        <p className="text-xs text-gray-500">
                          This request is {t.status}. Still need help?{" "}
                          <Link to="/contact" className="font-medium text-green-700 underline">
                            Open a new request
                          </Link>
                        </p>
                      ) : (
                        <p className="text-xs text-gray-500">We&apos;ll email you when the team replies.</p>
                      )}
                    </div>
                  </details>
                </Card>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
