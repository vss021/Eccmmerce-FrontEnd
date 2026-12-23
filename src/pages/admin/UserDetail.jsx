import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { FiArrowLeft, FiCheckCircle, FiLogOut, FiSlash, FiUserCheck, FiXCircle } from "react-icons/fi";
import { useAdminForceLogoutMutation, useAdminUpdateUserMutation, useAdminUserQuery } from "../../api/admin.js";
import { act, DetailList, useConfirm } from "../../components/layout/DashboardLayout.jsx";
import { Badge, Button, Card, ErrorState, PageHeader, PageLoader, Select, StatusBadge, Table } from "../../components/ui/index.jsx";
import { useAuth } from "../../features/hooks.js";
import { date, dateTime, money, titleCase } from "../../lib/format.js";

const ROLE_HELP = {
  user: "Customer — can shop and manage their own account.",
  seller: "Seller — requires an approved seller application.",
  admin: "Admin — full access to the admin console. Grant sparingly.",
};

function RoleControl({ user, disabled }) {
  const [role, setRole] = useState(user.role);
  const [update, { isLoading }] = useAdminUpdateUserMutation();
  const [confirm, dialog] = useConfirm();
  const save = async () => {
    const r = await confirm({
      title: `Change role to ${titleCase(role)}?`,
      message: (
        <>
          <p>
            {user.fullName || user.email} will become a <strong>{role}</strong>. They will be signed out of all devices.
          </p>
          <p className="mt-2 text-xs text-gray-500">{ROLE_HELP[role]}</p>
        </>
      ),
      confirmLabel: "Change role",
      tone: role === "admin" ? "danger" : "primary",
      input: { label: "Reason (for the audit log)", required: false },
    });
    if (!r) return;
    const res = await act(update({ id: user._id, role, ...(r.value && { reason: r.value }) }).unwrap(), "Role updated");
    if (!res) setRole(user.role);
  };
  return (
    <div className="space-y-2">
      <label htmlFor="role-select" className="block text-sm font-medium text-gray-700">
        Role
      </label>
      <div className="flex gap-2">
        <Select id="role-select" value={role} onChange={(e) => setRole(e.target.value)} disabled={disabled || isLoading} aria-describedby="role-help">
          <option value="user">User (customer)</option>
          <option value="seller">Seller</option>
          <option value="admin">Admin</option>
        </Select>
        <Button variant="outline" onClick={save} disabled={disabled || role === user.role} loading={isLoading}>
          Save
        </Button>
      </div>
      <p id="role-help" className="text-xs text-gray-500">
        {ROLE_HELP[role]}
      </p>
      {dialog}
    </div>
  );
}

export default function AdminUserDetail() {
  const { id } = useParams();
  const { user: me } = useAuth();
  const { data, isLoading, isError, error, refetch } = useAdminUserQuery(id);
  const [update, updateState] = useAdminUpdateUserMutation();
  const [forceLogout, logoutState] = useAdminForceLogoutMutation();
  const [confirm, dialog] = useConfirm();

  if (isLoading) return <PageLoader />;
  if (isError) return <ErrorState error={error} onRetry={refetch} />;

  const { user, stats, logins = [], seller } = data;
  const isSelf = String(me?._id) === String(user._id);
  const banned = user.status === "banned";
  const deleted = user.status === "deleted";
  const locked = isSelf || deleted;

  const toggleBan = async () => {
    const r = await confirm(
      banned
        ? {
            title: "Reactivate this account?",
            message: `${user.email} will be able to sign in again.`,
            confirmLabel: "Reactivate",
            tone: "primary",
            input: { label: "Note (optional)", required: false },
          }
        : {
            title: "Ban this account?",
            message: `${user.email} will be signed out everywhere and can't sign in until reactivated.`,
            confirmLabel: "Ban user",
            input: { label: "Reason", required: true, minLength: 3, maxLength: 300, placeholder: "e.g. Repeated fraudulent returns" },
          }
    );
    if (!r) return;
    await act(update({ id: user._id, status: banned ? "active" : "banned", ...(r.value && { reason: r.value }) }).unwrap(), banned ? "Account reactivated" : "User banned");
  };

  const signOutEverywhere = async () => {
    const ok = await confirm({ title: "Sign out of all devices?", message: `Every active session for ${user.email} will be revoked.`, confirmLabel: "Force sign-out", tone: "warning" });
    if (!ok) return;
    await act(forceLogout(user._id).unwrap());
  };

  const loginColumns = [
    { key: "at", header: "When", className: "whitespace-nowrap", render: (l) => dateTime(l.at) },
    {
      key: "success",
      header: "Result",
      render: (l) =>
        l.success ? (
          <span className="inline-flex items-center gap-1 text-green-700">
            <FiCheckCircle aria-hidden /> Success
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 text-red-700">
            <FiXCircle aria-hidden /> Failed
          </span>
        ),
    },
    { key: "method", header: "Method", render: (l) => titleCase(l.method || "password") },
    { key: "reason", header: "Reason", render: (l) => (l.reason ? titleCase(l.reason) : "—") },
    { key: "ip", header: "IP", className: "whitespace-nowrap font-mono text-xs", render: (l) => l.ip || "—" },
    {
      key: "ua",
      header: "Device",
      render: (l) => (
        <span className="block max-w-[16rem] truncate text-xs" title={l.userAgent}>
          {l.userAgent || "—"}
        </span>
      ),
    },
  ];

  return (
    <div className="space-y-6">
      <Link to="/admin/users" className="inline-flex items-center gap-1 text-sm text-gray-600 hover:text-gray-900">
        <FiArrowLeft aria-hidden /> All users
      </Link>
      <PageHeader
        title={user.fullName || user.email}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <span>{user.email}</span>
            <Badge tone={user.role === "admin" ? "indigo" : user.role === "seller" ? "blue" : "gray"}>{titleCase(user.role)}</Badge>
            <StatusBadge status={user.status} />
          </span>
        }
      />

      {isSelf && (
        <p role="note" className="rounded-lg border border-blue-200 bg-blue-50 px-4 py-3 text-sm text-blue-900">
          This is your own account. To protect against lock-outs, you can't change your own role or status here — ask another admin.
        </p>
      )}

      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <h2 className="mb-4 font-semibold text-gray-900">Profile</h2>
            <DetailList
              items={[
                ["Full name", user.fullName],
                ["Email", user.email],
                ["Email verified", user.emailVerified ? `Yes${user.emailVerifiedAt ? ` · ${date(user.emailVerifiedAt)}` : ""}` : "No"],
                ["Phone", user.phone],
                ["Gender", user.gender && titleCase(user.gender)],
                ["Date of birth", user.dateOfBirth && date(user.dateOfBirth)],
                ["Sign-in methods", (user.authProviders || []).map(titleCase).join(", ")],
                ["Language", user.preferredLanguage === "hi" ? "Hindi" : "English"],
                ["Marketing emails", user.marketingOptIn ? "Opted in" : "Opted out"],
                ["Wallet balance", money(user.walletBalance)],
                ["Joined", date(user.createdAt)],
                ["Last sign-in", user.lastLoginAt ? dateTime(user.lastLoginAt) : "Never"],
                ["Password changed", user.passwordChangedAt && dateTime(user.passwordChangedAt)],
                ["User ID", <code key="id" className="text-xs">{user._id}</code>],
              ]}
            />
          </Card>

          {seller && (
            <Card>
              <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-semibold text-gray-900">Seller profile</h2>
                <Link to={`/admin/sellers?status=${seller.kycStatus}`} className="text-sm font-medium text-green-700 hover:underline">
                  Open in sellers
                </Link>
              </div>
              <DetailList
                items={[
                  ["Store", seller.storeName],
                  ["Application", <StatusBadge key="s" status={seller.kycStatus} />],
                  ["GSTIN", seller.gstin || "Not provided"],
                  ["Commission", seller.commissionRate != null ? `${seller.commissionRate}%` : "Platform default"],
                  ["Approved", seller.approvedAt && date(seller.approvedAt)],
                  ["Review notes", seller.kycNotes],
                ]}
              />
            </Card>
          )}

          <section>
            <h2 className="mb-3 font-semibold text-gray-900">Recent sign-ins</h2>
            <Table columns={loginColumns} rows={logins.map((l, i) => ({ ...l, _id: l._id || i }))} empty="No sign-in history" />
          </section>
        </div>

        <div className="space-y-6">
          <Card>
            <h2 className="mb-4 font-semibold text-gray-900">Shopping</h2>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Paid orders</p>
                <p className="text-2xl font-semibold text-gray-900">{(stats?.orders || 0).toLocaleString("en-IN")}</p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Lifetime spend</p>
                <p className="text-2xl font-semibold text-gray-900">{money(stats?.spend)}</p>
              </div>
            </div>
            <Link to={`/admin/orders?q=${encodeURIComponent(user.email)}`} className="mt-4 inline-block text-sm font-medium text-green-700 hover:underline">
              View their orders
            </Link>
          </Card>

          <Card className="space-y-5">
            <h2 className="font-semibold text-gray-900">Actions</h2>
            {deleted && <p className="text-sm text-gray-500">This account was deleted and can't be changed.</p>}
            <RoleControl key={user.role} user={user} disabled={locked} />
            <div className="space-y-2 border-t border-gray-100 pt-4">
              <Button
                variant={banned ? "primary" : "danger"}
                className="w-full"
                onClick={toggleBan}
                disabled={locked}
                loading={updateState.isLoading}
              >
                {banned ? <FiUserCheck aria-hidden /> : <FiSlash aria-hidden />}
                {banned ? "Reactivate account" : "Ban user"}
              </Button>
              <Button variant="outline" className="w-full" onClick={signOutEverywhere} disabled={locked} loading={logoutState.isLoading}>
                <FiLogOut aria-hidden /> Force sign-out everywhere
              </Button>
            </div>
          </Card>
        </div>
      </div>
      {dialog}
    </div>
  );
}
