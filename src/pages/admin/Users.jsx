import { Link, useNavigate } from "react-router-dom";
import { useAdminUsersQuery } from "../../api/admin.js";
import { SearchInput, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { Badge, ErrorState, PageHeader, Pagination, Select, Skeleton, StatusBadge, Table } from "../../components/ui/index.jsx";
import { cn, date, dateTime, titleCase } from "../../lib/format.js";

const ROLE_TONE = { admin: "indigo", seller: "blue", user: "gray" };

export default function AdminUsers() {
  const navigate = useNavigate();
  const [q, setQ] = useParamState("q", "");
  const [role, setRole] = useParamState("role", "");
  const [status, setStatus] = useParamState("status", "");
  const [page, setPage] = useParamState("page", 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useAdminUsersQuery({ q, role, status, page, limit: 20 });

  const columns = [
    {
      key: "name",
      header: "User",
      render: (u) => (
        <div className="min-w-[12rem]">
          <Link to={`/admin/users/${u._id}`} onClick={(e) => e.stopPropagation()} className="font-medium text-gray-900 hover:text-green-700 hover:underline">
            {u.fullName || "(no name)"}
          </Link>
          <p className="text-xs text-gray-500">{u.email}</p>
          {u.phone && <p className="text-xs text-gray-500">{u.phone}</p>}
        </div>
      ),
    },
    { key: "role", header: "Role", render: (u) => <Badge tone={ROLE_TONE[u.role]}>{titleCase(u.role)}</Badge> },
    { key: "status", header: "Status", render: (u) => <StatusBadge status={u.status} /> },
    { key: "verified", header: "Email", render: (u) => (u.emailVerified ? <Badge tone="green">Verified</Badge> : <Badge>Unverified</Badge>) },
    { key: "createdAt", header: "Joined", className: "whitespace-nowrap", render: (u) => date(u.createdAt) },
    { key: "lastLoginAt", header: "Last sign-in", className: "whitespace-nowrap", render: (u) => (u.lastLoginAt ? dateTime(u.lastLoginAt) : <span className="text-gray-400">Never</span>) },
  ];

  return (
    <div className="space-y-5">
      <PageHeader title="Users" description={data ? `${data.meta.total.toLocaleString("en-IN")} accounts` : "Search and manage customer, seller and admin accounts."} />

      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput value={q} onChange={setQ} placeholder="Search name, email or phone" label="Search users" className="sm:max-w-sm sm:flex-1" />
        <Select aria-label="Filter by role" value={role} onChange={(e) => setRole(e.target.value)} className="sm:w-40">
          <option value="">All roles</option>
          <option value="user">Customers</option>
          <option value="seller">Sellers</option>
          <option value="admin">Admins</option>
        </Select>
        <Select aria-label="Filter by status" value={status} onChange={(e) => setStatus(e.target.value)} className="sm:w-40">
          <option value="">All statuses</option>
          <option value="active">Active</option>
          <option value="pending">Pending verification</option>
          <option value="banned">Banned</option>
        </Select>
      </div>

      {isLoading ? (
        <Skeleton className="h-96" />
      ) : isError ? (
        <ErrorState error={error} onRetry={refetch} />
      ) : (
        <div className={cn("space-y-4 transition-opacity", isFetching && "opacity-60")}>
          <Table columns={columns} rows={data.items} empty={q || role || status ? "No users match these filters" : "No users yet"} onRowClick={(u) => navigate(`/admin/users/${u._id}`)} />
          <Pagination page={data.meta.page} pages={data.meta.pages} onChange={setPage} />
        </div>
      )}
    </div>
  );
}
