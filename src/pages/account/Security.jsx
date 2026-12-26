import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { useDispatch } from "react-redux";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiAlertTriangle, FiDownload, FiLogOut, FiMonitor, FiSmartphone, FiTrash2 } from "react-icons/fi";
import { Badge, Button, Card, ErrorState, Field, Input, Modal, PageHeader, Skeleton } from "../../components/ui/index.jsx";
import { useChangePasswordMutation, useLogoutAllMutation, useLogoutMutation, useRevokeSessionMutation, useSessionsQuery } from "../../api/auth.js";
import { useDeleteAccountMutation } from "../../api/shop.js";
import { baseApi, downloadFile, errMsg, fieldErrors } from "../../api/base.js";
import { useAuth } from "../../features/hooks.js";
import { dateTime, timeAgo } from "../../lib/format.js";
import Seo from "../../lib/seo.jsx";
import { PasswordInput, PasswordStrength, passwordRule } from "../../components/ui/fields.jsx";

/** Rough, dependency-free user-agent description. */
function describeDevice(ua = "") {
  const browser = /Edg\//.test(ua)
    ? "Edge"
    : /OPR\//.test(ua)
      ? "Opera"
      : /SamsungBrowser/.test(ua)
        ? "Samsung Internet"
        : /Chrome\//.test(ua)
          ? "Chrome"
          : /Firefox\//.test(ua)
            ? "Firefox"
            : /Safari\//.test(ua)
              ? "Safari"
              : /curl|PostmanRuntime|okhttp/i.test(ua)
                ? "API client"
                : "Browser";
  const os = /Android/.test(ua)
    ? "Android"
    : /iPhone|iPad|iPod/.test(ua)
      ? "iOS"
      : /Windows/.test(ua)
        ? "Windows"
        : /Mac OS X/.test(ua)
          ? "macOS"
          : /Linux/.test(ua)
            ? "Linux"
            : "";
  const mobile = /Mobi|Android|iPhone|iPad/.test(ua);
  return { label: os ? `${browser} on ${os}` : browser, mobile };
}

// ------------------------------------------------------------------ Change password
function ChangePassword({ hasPassword }) {
  const dispatch = useDispatch();
  const [change] = useChangePasswordMutation();
  const schema = z
    .object({
      currentPassword: hasPassword ? z.string().min(1, "Enter your current password").max(200) : z.string().max(200),
      newPassword: passwordRule,
      confirmPassword: z.string().min(1, "Confirm your new password"),
    })
    .refine((v) => v.newPassword === v.confirmPassword, { path: ["confirmPassword"], message: "Passwords don't match" })
    .refine((v) => !v.currentPassword || v.currentPassword !== v.newPassword, { path: ["newPassword"], message: "Choose a password different from your current one" });

  const {
    register,
    handleSubmit,
    control,
    reset,
    setError,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(schema), defaultValues: { currentPassword: "", newPassword: "", confirmPassword: "" } });
  const newPassword = useWatch({ control, name: "newPassword" });

  const onSubmit = handleSubmit(async ({ currentPassword, newPassword }) => {
    try {
      await change({ ...(currentPassword && { currentPassword }), newPassword }).unwrap();
      reset();
      dispatch(baseApi.util.invalidateTags(["Me"]));
      toast.success(hasPassword ? "Password changed. Other devices have been signed out." : "Password set. You can now sign in with your email too.");
    } catch (err) {
      const code = err?.data?.error?.code;
      if (code === "INVALID_CREDENTIALS") return setError("currentPassword", { type: "server", message: errMsg(err) });
      const fe = fieldErrors(err);
      if (fe.newPassword) setError("newPassword", { type: "server", message: fe.newPassword });
      if (fe.currentPassword) setError("currentPassword", { type: "server", message: fe.currentPassword });
      toast.error(errMsg(err));
    }
  });

  return (
    <Card>
      <h2 className="text-base font-semibold text-gray-900">{hasPassword ? "Change password" : "Set a password"}</h2>
      <p className="mt-1 text-sm text-gray-500">
        {hasPassword
          ? "Changing your password signs you out of every other device."
          : "You signed up with Google. Set a password to also sign in with your email address."}
      </p>
      <form onSubmit={onSubmit} noValidate className="mt-4 grid max-w-md gap-4">
        {hasPassword && (
          <Field label="Current password" error={errors.currentPassword?.message}>
            {(a) => <PasswordInput {...a} autoComplete="current-password" {...register("currentPassword")} />}
          </Field>
        )}
        <Field label="New password" error={errors.newPassword?.message} hint="At least 8 characters with a letter and a number">
          {(a) => <PasswordInput {...a} autoComplete="new-password" {...register("newPassword")} />}
        </Field>
        <PasswordStrength value={newPassword} />
        <Field label="Confirm new password" error={errors.confirmPassword?.message}>
          {(a) => <PasswordInput {...a} autoComplete="new-password" {...register("confirmPassword")} />}
        </Field>
        <div>
          <Button type="submit" loading={isSubmitting}>
            {hasPassword ? "Update password" : "Set password"}
          </Button>
        </div>
      </form>
    </Card>
  );
}

// ------------------------------------------------------------------ Sessions
function Sessions() {
  const navigate = useNavigate();
  const { data: sessions = [], isLoading, isError, error, refetch } = useSessionsQuery();
  const [revoke] = useRevokeSessionMutation();
  const [logoutAll, { isLoading: loggingOut }] = useLogoutAllMutation();
  const [revoking, setRevoking] = useState(null);
  const [confirmAll, setConfirmAll] = useState(false);

  const onRevoke = async (s) => {
    setRevoking(s._id);
    try {
      await revoke(s._id).unwrap();
      toast.success("Device signed out");
    } catch (err) {
      toast.error(errMsg(err));
    } finally {
      setRevoking(null);
    }
  };

  const onLogoutAll = async () => {
    try {
      await logoutAll().unwrap();
      setConfirmAll(false);
      toast.success("Signed out of all devices");
      navigate("/sign-in", { replace: true });
    } catch (err) {
      toast.error(errMsg(err));
    }
  };

  return (
    <Card>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <h2 className="text-base font-semibold text-gray-900">Where you&apos;re signed in</h2>
          <p className="mt-1 text-sm text-gray-500">If you don&apos;t recognise a device, sign it out and change your password.</p>
        </div>
        <Button variant="outline" size="sm" onClick={() => setConfirmAll(true)} disabled={!sessions.length}>
          <FiLogOut aria-hidden /> Sign out everywhere
        </Button>
      </div>
      {isLoading ? (
        <div className="mt-4 space-y-3">
          <Skeleton className="h-12 w-full" />
          <Skeleton className="h-12 w-full" />
        </div>
      ) : isError ? (
        <div className="mt-4">
          <ErrorState error={error} onRetry={refetch} />
        </div>
      ) : (
        <ul className="mt-4 divide-y divide-gray-100">
          {sessions.map((s) => {
            const d = describeDevice(s.userAgent);
            const Icon = d.mobile ? FiSmartphone : FiMonitor;
            return (
              <li key={s._id} className="flex items-center gap-3 py-3">
                <Icon className="h-5 w-5 shrink-0 text-gray-400" aria-hidden />
                <div className="min-w-0 flex-1">
                  <p className="flex flex-wrap items-center gap-2 text-sm font-medium text-gray-900">
                    {d.label}
                    {s.current && <Badge tone="green">This device</Badge>}
                  </p>
                  <p className="truncate text-xs text-gray-500" title={s.userAgent}>
                    {s.ip ? `${s.ip.replace(/^::ffff:/, "")} · ` : ""}
                    {s.current ? "Active now" : `Last active ${timeAgo(s.lastUsedAt || s.createdAt)}`} · Signed in {dateTime(s.createdAt)}
                  </p>
                </div>
                {!s.current && (
                  <Button size="sm" variant="ghost" onClick={() => onRevoke(s)} loading={revoking === s._id} aria-label={`Sign out ${d.label}`}>
                    Sign out
                  </Button>
                )}
              </li>
            );
          })}
        </ul>
      )}
      <Modal
        open={confirmAll}
        onClose={() => setConfirmAll(false)}
        title="Sign out of all devices?"
        size="sm"
        footer={
          <>
            <Button variant="outline" onClick={() => setConfirmAll(false)} disabled={loggingOut}>
              Cancel
            </Button>
            <Button variant="danger" onClick={onLogoutAll} loading={loggingOut}>
              Sign out everywhere
            </Button>
          </>
        }
      >
        <p className="text-sm text-gray-600">You&apos;ll be signed out on every device, including this one, and will need to sign in again.</p>
      </Modal>
    </Card>
  );
}

// ------------------------------------------------------------------ Data & deletion
const deleteSchema = z.object({ confirm: z.string().refine((v) => v === "DELETE", 'Type DELETE in capital letters to confirm') });

function DeleteAccount() {
  const navigate = useNavigate();
  const [del] = useDeleteAccountMutation();
  const [logout] = useLogoutMutation();
  const [open, setOpen] = useState(false);
  const {
    register,
    handleSubmit,
    reset,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(deleteSchema), defaultValues: { confirm: "" } });
  const typed = useWatch({ control, name: "confirm" });

  const close = () => {
    if (isSubmitting) return;
    reset();
    setOpen(false);
  };

  const onSubmit = handleSubmit(async () => {
    try {
      await del().unwrap();
    } catch (err) {
      toast.error(errMsg(err));
      return;
    }
    setOpen(false);
    navigate("/", { replace: true });
    await logout()
      .unwrap()
      .catch(() => {});
    toast.success("Your account has been deleted. We're sorry to see you go.");
  });

  return (
    <Card className="border-red-200">
      <h2 className="flex items-center gap-2 text-base font-semibold text-red-700">
        <FiAlertTriangle aria-hidden /> Delete account
      </h2>
      <p className="mt-1 text-sm text-gray-600">
        Permanently remove your profile, addresses, wishlist and saved cart. Order records are kept as required by Indian tax law, but anonymised.
      </p>
      <Button variant="danger" className="mt-4" onClick={() => setOpen(true)}>
        <FiTrash2 aria-hidden /> Delete my account
      </Button>
      <Modal open={open} onClose={close} title="Delete your account?" size="sm">
        <form onSubmit={onSubmit} noValidate className="space-y-4">
          <ul className="list-disc space-y-1 pl-5 text-sm text-gray-600">
            <li>This can&apos;t be undone.</li>
            <li>Your wallet balance will be forfeited.</li>
            <li>Orders in progress must be delivered first.</li>
          </ul>
          <Field label={<>Type <strong>DELETE</strong> to confirm</>} error={errors.confirm?.message}>
            {(a) => <Input {...a} autoComplete="off" autoCapitalize="characters" spellCheck={false} {...register("confirm")} />}
          </Field>
          <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
            <Button variant="outline" onClick={close} disabled={isSubmitting}>
              Cancel
            </Button>
            <Button type="submit" variant="danger" loading={isSubmitting} disabled={typed !== "DELETE"}>
              Permanently delete
            </Button>
          </div>
        </form>
      </Modal>
    </Card>
  );
}

export default function Security() {
  const { user } = useAuth();
  const [exporting, setExporting] = useState(false);
  const hasPassword = (user?.authProviders || ["password"]).includes("password");

  const exportData = async () => {
    setExporting(true);
    try {
      await downloadFile("/users/me/export", "my-data.json");
      toast.success("Your data export has been downloaded");
    } catch (e) {
      toast.error(e.message);
    } finally {
      setExporting(false);
    }
  };

  return (
    <div className="space-y-5">
      <Seo title="Login & security" noindex />
      <PageHeader title="Login & security" description="Manage your password, devices and personal data." />
      <ChangePassword key={hasPassword ? "change" : "set"} hasPassword={hasPassword} />
      <Sessions />
      <Card>
        <h2 className="text-base font-semibold text-gray-900">Download your data</h2>
        <p className="mt-1 text-sm text-gray-500">Get a copy of your profile, addresses, orders, reviews, wishlist, wallet and sign-in history (JSON).</p>
        <Button variant="outline" className="mt-4" onClick={exportData} loading={exporting}>
          <FiDownload aria-hidden /> Download my data
        </Button>
      </Card>
      <DeleteAccount />
    </div>
  );
}
