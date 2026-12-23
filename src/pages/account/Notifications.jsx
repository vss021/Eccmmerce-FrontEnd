import { useNavigate } from "react-router-dom";
import { toast } from "react-toastify";
import { FiBell, FiCheck, FiChevronRight } from "react-icons/fi";
import { Button, Card, EmptyState, ErrorState, PageHeader, Skeleton } from "../../components/ui/index.jsx";
import { useMarkNotificationsReadMutation, useNotificationsQuery } from "../../api/shop.js";
import { errMsg } from "../../api/base.js";
import { cn, timeAgo } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";

const internal = (link) => typeof link === "string" && link.startsWith("/") && !link.startsWith("//");

export default function Notifications() {
  const navigate = useNavigate();
  const { data, isLoading, isError, error, refetch } = useNotificationsQuery();
  const [markRead, { isLoading: marking }] = useMarkNotificationsReadMutation();
  const items = data?.items || [];
  const unread = data?.unread || 0;

  const markAll = async () => {
    try {
      await markRead().unwrap();
      toast.success("All notifications marked as read");
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  const open = (n) => {
    if (!n.readAt) markRead([n._id]).unwrap().catch(() => {});
    if (internal(n.link)) navigate(n.link);
  };

  return (
    <div>
      <Seo title="Notifications" noindex />
      <PageHeader
        title="Notifications"
        description={unread ? `You have ${unread} unread notification${unread === 1 ? "" : "s"}.` : "You're all caught up."}
        actions={
          unread > 0 && (
            <Button variant="outline" size="sm" onClick={markAll} loading={marking}>
              <FiCheck aria-hidden /> Mark all as read
            </Button>
          )
        }
      />
      {isLoading ? (
        <Card className="space-y-3">
          {[0, 1, 2].map((i) => (
            <Skeleton key={i} className="h-12 w-full" />
          ))}
        </Card>
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : items.length === 0 ? (
        <EmptyState icon={FiBell} title="No notifications" description="Order updates, offers and account alerts will appear here." />
      ) : (
        <Card className="p-0 sm:p-0">
          <ul className="divide-y divide-gray-100">
            {items.map((n) => {
              const isUnread = !n.readAt;
              const clickable = internal(n.link) || isUnread;
              const Tag = clickable ? "button" : "div";
              return (
                <li key={n._id}>
                  <Tag
                    {...(clickable && { type: "button", onClick: () => open(n) })}
                    className={cn("flex w-full items-start gap-3 px-4 py-3 text-left sm:px-5", clickable && "hover:bg-gray-50", isUnread && "bg-green-50/50")}
                  >
                    <span className={cn("mt-1.5 h-2 w-2 shrink-0 rounded-full", isUnread ? "bg-green-600" : "bg-transparent")} aria-hidden />
                    <span className="min-w-0 flex-1">
                      <span className={cn("block text-sm", isUnread ? "font-semibold text-gray-900" : "text-gray-800")}>
                        {n.title}
                        {isUnread && <span className="sr-only"> (unread)</span>}
                      </span>
                      {n.body && <span className="mt-0.5 block text-sm text-gray-600">{n.body}</span>}
                      <span className="mt-0.5 block text-xs text-gray-400">{timeAgo(n.createdAt)}</span>
                    </span>
                    {internal(n.link) && <FiChevronRight className="mt-1 h-4 w-4 shrink-0 text-gray-400" aria-hidden />}
                  </Tag>
                </li>
              );
            })}
          </ul>
        </Card>
      )}
    </div>
  );
}
