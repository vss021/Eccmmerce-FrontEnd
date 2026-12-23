/* Shared UI kit. Import from "components/ui". Tailwind v4, brand colour = green-600. */
import { useEffect, useId, useRef, useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import { FiX, FiStar, FiChevronLeft, FiChevronRight, FiUploadCloud, FiAlertCircle, FiInbox } from "react-icons/fi";
import { cn, money, discountPct, statusTone, titleCase, imgUrl } from "../../lib/format.js";
import { useUploadSignatureMutation } from "../../api/auth.js";
import { errMsg } from "../../api/base.js";

// ---------------------------------------------------------------- Button
const VARIANTS = {
  primary: "bg-green-600 text-white hover:bg-green-700 focus-visible:outline-green-600 disabled:bg-green-300",
  secondary: "bg-gray-900 text-white hover:bg-gray-800 disabled:bg-gray-400",
  outline: "border border-gray-300 bg-white text-gray-800 hover:bg-gray-50 disabled:text-gray-400",
  ghost: "text-gray-700 hover:bg-gray-100 disabled:text-gray-400",
  danger: "bg-red-600 text-white hover:bg-red-700 disabled:bg-red-300",
  warning: "bg-amber-500 text-white hover:bg-amber-600 disabled:bg-amber-300",
};
const SIZES = { sm: "h-8 px-3 text-sm", md: "h-10 px-4 text-sm", lg: "h-12 px-6 text-base" };

export function Button({ variant = "primary", size = "md", loading, disabled, className, children, to, href, type = "button", ...rest }) {
  const cls = cn(
    "inline-flex items-center justify-center gap-2 rounded-lg font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 disabled:cursor-not-allowed",
    VARIANTS[variant],
    SIZES[size],
    className
  );
  if (to) return <Link to={to} className={cls} {...rest}>{children}</Link>;
  if (href) return <a href={href} className={cls} {...rest}>{children}</a>;
  return (
    <button type={type} className={cls} disabled={disabled || loading} aria-busy={loading || undefined} {...rest}>
      {loading && <Spinner className="h-4 w-4 border-2" />}
      {children}
    </button>
  );
}

export function IconButton({ label, className, children, ...rest }) {
  return (
    <button type="button" aria-label={label} title={label} className={cn("inline-flex h-9 w-9 items-center justify-center rounded-full text-gray-600 hover:bg-gray-100 hover:text-gray-900", className)} {...rest}>
      {children}
    </button>
  );
}

// ---------------------------------------------------------------- Form controls
const control =
  "w-full rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-900 placeholder:text-gray-400 focus:border-green-600 focus:outline-none focus:ring-2 focus:ring-green-600/20 disabled:bg-gray-100 aria-[invalid=true]:border-red-500";

export function Field({ label, error, hint, required, children, className, id: idProp }) {
  const auto = useId();
  const id = idProp || auto;
  const child = typeof children === "function" ? children({ id, "aria-invalid": Boolean(error) || undefined, "aria-describedby": error ? `${id}-err` : hint ? `${id}-hint` : undefined }) : children;
  return (
    <div className={cn("space-y-1", className)}>
      {label && (
        <label htmlFor={id} className="block text-sm font-medium text-gray-700">
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}
      {child}
      {hint && !error && <p id={`${id}-hint`} className="text-xs text-gray-500">{hint}</p>}
      {error && <p id={`${id}-err`} role="alert" className="text-xs text-red-600">{error}</p>}
    </div>
  );
}

export const Input = ({ className, ref, ...p }) => <input ref={ref} className={cn(control, "h-10", className)} {...p} />;
export const Textarea = ({ className, ref, rows = 4, ...p }) => <textarea ref={ref} rows={rows} className={cn(control, className)} {...p} />;
export const Select = ({ className, ref, children, ...p }) => (
  <select ref={ref} className={cn(control, "h-10 pr-8", className)} {...p}>
    {children}
  </select>
);
export function Checkbox({ label, className, ref, ...p }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-2 text-sm text-gray-700", className)}>
      <input ref={ref} type="checkbox" className="h-4 w-4 rounded border-gray-300 accent-green-600" {...p} />
      {label}
    </label>
  );
}

// ---------------------------------------------------------------- Feedback
export const Spinner = ({ className }) => <span className={cn("inline-block h-6 w-6 animate-spin rounded-full border-[3px] border-gray-200 border-t-green-600", className)} role="status" aria-label="Loading" />;

export const PageLoader = ({ label = "Loading…" }) => (
  <div className="flex min-h-[40vh] flex-col items-center justify-center gap-3 text-gray-500">
    <Spinner className="h-10 w-10" />
    <p className="text-sm">{label}</p>
  </div>
);

export const Skeleton = ({ className }) => <div className={cn("animate-pulse rounded-md bg-gray-200", className)} />;

export function EmptyState({ icon: Icon = FiInbox, title, description, action, className }) {
  return (
    <div className={cn("flex flex-col items-center justify-center gap-2 rounded-xl border border-dashed border-gray-300 bg-white px-6 py-14 text-center", className)}>
      <Icon className="h-10 w-10 text-gray-400" aria-hidden />
      <h3 className="text-lg font-semibold text-gray-900">{title}</h3>
      {description && <p className="max-w-md text-sm text-gray-500">{description}</p>}
      {action && <div className="mt-3">{action}</div>}
    </div>
  );
}

export function ErrorState({ error, onRetry, title = "We couldn't load this" }) {
  return (
    <div className="flex flex-col items-center gap-3 rounded-xl border border-red-200 bg-red-50 px-6 py-10 text-center">
      <FiAlertCircle className="h-8 w-8 text-red-500" aria-hidden />
      <h3 className="font-semibold text-red-800">{title}</h3>
      <p className="text-sm text-red-700">{errMsg(error)}</p>
      {onRetry && <Button variant="outline" size="sm" onClick={onRetry}>Try again</Button>}
    </div>
  );
}

const TONES = {
  gray: "bg-gray-100 text-gray-700",
  green: "bg-green-100 text-green-800",
  red: "bg-red-100 text-red-700",
  amber: "bg-amber-100 text-amber-800",
  blue: "bg-blue-100 text-blue-800",
  indigo: "bg-indigo-100 text-indigo-800",
};
export const Badge = ({ tone = "gray", className, children }) => (
  <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-medium", TONES[tone], className)}>{children}</span>
);
export const StatusBadge = ({ status }) => <Badge tone={statusTone(status)}>{titleCase(status)}</Badge>;

export const Card = ({ className, children, ...p }) => (
  <div className={cn("rounded-xl border border-gray-200 bg-white p-4 shadow-sm sm:p-5", className)} {...p}>
    {children}
  </div>
);

// ---------------------------------------------------------------- Overlays
/**
 * Overlay behaviour shared by Modal and Drawer:
 * - only the top-most overlay reacts to Escape (stacked dialogs close one at a time)
 * - Tab / Shift+Tab focus is trapped inside the overlay
 * - focus moves into the overlay on open and returns to the opener on close
 * - body scroll is locked while any overlay is open
 */
const overlayStack = [];
const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

function useOverlay(open, onClose, panelRef) {
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  useEffect(() => {
    if (!open) return;
    const token = {};
    overlayStack.push(token);
    const opener = document.activeElement;
    const panel = panelRef.current;
    (panel?.querySelector("[autofocus]") || panel)?.focus();
    const onKey = (e) => {
      if (overlayStack.at(-1) !== token) return;
      if (e.key === "Escape") {
        e.stopPropagation();
        closeRef.current?.();
      } else if (e.key === "Tab" && panel) {
        const items = [...panel.querySelectorAll(FOCUSABLE)].filter((el) => el.offsetParent !== null);
        if (!items.length) return e.preventDefault();
        const first = items[0];
        const last = items.at(-1);
        if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    document.addEventListener("keydown", onKey);
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      overlayStack.splice(overlayStack.indexOf(token), 1);
      if (!overlayStack.length) document.body.style.overflow = prev;
      if (opener && typeof opener.focus === "function" && document.contains(opener)) opener.focus();
    };
  }, [open, panelRef]);
}

export function Modal({ open, onClose, title, children, footer, size = "md" }) {
  const ref = useRef(null);
  useOverlay(open, onClose, ref);
  if (!open) return null;
  const width = { sm: "max-w-sm", md: "max-w-lg", lg: "max-w-2xl", xl: "max-w-4xl" }[size];
  return (
    <div className="fixed inset-0 z-[70] flex items-end justify-center bg-black/50 p-0 sm:items-center sm:p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <div ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cn("max-h-[92vh] w-full overflow-auto rounded-t-2xl bg-white shadow-xl outline-none sm:rounded-2xl", width)}>
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-5 py-3">
          <h2 className="text-base font-semibold text-gray-900">{title}</h2>
          <IconButton label="Close" onClick={onClose}><FiX className="h-5 w-5" /></IconButton>
        </div>
        <div className="px-5 py-4">{children}</div>
        {footer && <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-3">{footer}</div>}
      </div>
    </div>
  );
}

export function Drawer({ open, onClose, title, side = "left", children }) {
  const ref = useRef(null);
  useOverlay(open, onClose, ref);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-[70] bg-black/50" onMouseDown={(e) => e.target === e.currentTarget && onClose?.()}>
      <aside ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label={title} className={cn("absolute top-0 flex h-full w-[85vw] max-w-sm flex-col bg-white shadow-xl", side === "left" ? "left-0" : "right-0")}>
        <div className="flex items-center justify-between border-b px-4 py-3">
          <h2 className="font-semibold">{title}</h2>
          <IconButton label="Close" onClick={onClose}><FiX className="h-5 w-5" /></IconButton>
        </div>
        <div className="flex-1 overflow-y-auto">{children}</div>
      </aside>
    </div>
  );
}

// ---------------------------------------------------------------- Commerce bits
export function Price({ price, mrp, size = "md", className }) {
  const off = discountPct(price, mrp);
  const big = { sm: "text-sm", md: "text-base", lg: "text-2xl" }[size];
  return (
    <div className={cn("flex flex-wrap items-baseline gap-x-2", className)}>
      <span className={cn("font-semibold text-gray-900", big)}>{money(price)}</span>
      {off > 0 && (
        <>
          <span className="text-xs text-gray-500 line-through">{money(mrp)}</span>
          <span className="text-xs font-semibold text-green-700">{off}% off</span>
        </>
      )}
    </div>
  );
}

export function Rating({ value = 0, count, size = "sm", className }) {
  if (!count && !value) return null;
  return (
    <div className={cn("inline-flex items-center gap-1", className)} aria-label={`Rated ${value} out of 5${count ? ` from ${count} reviews` : ""}`}>
      <span className={cn("inline-flex items-center gap-0.5 rounded bg-green-600 px-1.5 py-0.5 font-semibold text-white", size === "sm" ? "text-xs" : "text-sm")}>
        {Number(value).toFixed(1)} <FiStar className="h-3 w-3 fill-white" aria-hidden />
      </span>
      {count != null && <span className="text-xs text-gray-500">({count.toLocaleString("en-IN")})</span>}
    </div>
  );
}

export function Stars({ value = 0, className }) {
  return (
    <span className={cn("inline-flex", className)} aria-label={`${value} out of 5 stars`}>
      {[1, 2, 3, 4, 5].map((i) => (
        <FiStar key={i} className={cn("h-4 w-4", i <= Math.round(value) ? "fill-amber-400 text-amber-400" : "text-gray-300")} aria-hidden />
      ))}
    </span>
  );
}

export function RatingInput({ value, onChange }) {
  return (
    <div className="flex gap-1" role="radiogroup" aria-label="Rating">
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" role="radio" aria-checked={value === i} aria-label={`${i} star${i > 1 ? "s" : ""}`} onClick={() => onChange(i)}>
          <FiStar className={cn("h-7 w-7", i <= value ? "fill-amber-400 text-amber-400" : "text-gray-300")} />
        </button>
      ))}
    </div>
  );
}

export function QtyStepper({ value, onChange, min = 1, max = 10, disabled }) {
  return (
    <div className="inline-flex items-center rounded-lg border border-gray-300">
      <button type="button" className="h-8 w-8 text-lg disabled:text-gray-300" disabled={disabled || value <= min} onClick={() => onChange(value - 1)} aria-label="Decrease quantity">−</button>
      <span className="w-8 text-center text-sm font-medium" aria-live="polite">{value}</span>
      <button type="button" className="h-8 w-8 text-lg disabled:text-gray-300" disabled={disabled || value >= max} onClick={() => onChange(value + 1)} aria-label="Increase quantity">+</button>
    </div>
  );
}

export function Pagination({ page, pages, onChange, className }) {
  if (!pages || pages <= 1) return null;
  const nums = [];
  for (let i = Math.max(1, page - 2); i <= Math.min(pages, page + 2); i++) nums.push(i);
  return (
    <nav className={cn("flex items-center justify-center gap-1", className)} aria-label="Pagination">
      <IconButton label="Previous page" disabled={page <= 1} onClick={() => onChange(page - 1)}><FiChevronLeft /></IconButton>
      {nums[0] > 1 && <span className="px-2 text-gray-400">…</span>}
      {nums.map((n) => (
        <button key={n} type="button" onClick={() => onChange(n)} aria-current={n === page ? "page" : undefined} className={cn("h-9 min-w-9 rounded-full px-2 text-sm", n === page ? "bg-green-600 text-white" : "hover:bg-gray-100")}>
          {n}
        </button>
      ))}
      {nums.at(-1) < pages && <span className="px-2 text-gray-400">…</span>}
      <IconButton label="Next page" disabled={page >= pages} onClick={() => onChange(page + 1)}><FiChevronRight /></IconButton>
    </nav>
  );
}

export function Tabs({ tabs, value, onChange, className }) {
  return (
    <div className={cn("flex gap-1 overflow-x-auto border-b border-gray-200", className)} role="tablist">
      {tabs.map((t) => {
        const key = t.value ?? t;
        return (
          <button key={key} role="tab" type="button" aria-selected={value === key} onClick={() => onChange(key)} className={cn("whitespace-nowrap border-b-2 px-3 py-2 text-sm font-medium", value === key ? "border-green-600 text-green-700" : "border-transparent text-gray-600 hover:text-gray-900")}>
            {t.label ?? titleCase(String(t))}
            {t.count != null && <span className="ml-1 rounded-full bg-gray-100 px-1.5 text-xs">{t.count}</span>}
          </button>
        );
      })}
    </div>
  );
}

/** Simple responsive table. columns: [{ key, header, render?(row), className? }] */
export function Table({ columns, rows, rowKey = "_id", empty = "Nothing here yet", onRowClick }) {
  if (!rows?.length) return <EmptyState title={empty} />;
  return (
    <div className="overflow-x-auto rounded-xl border border-gray-200 bg-white">
      <table className="min-w-full divide-y divide-gray-200 text-sm">
        <thead className="bg-gray-50">
          <tr>
            {columns.map((c) => (
              <th key={c.key} scope="col" className={cn("px-4 py-2.5 text-left text-xs font-semibold uppercase tracking-wide text-gray-500", c.className)}>
                {c.header}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-gray-100">
          {rows.map((r) => (
            <tr key={r[rowKey]} className={cn(onRowClick && "cursor-pointer hover:bg-gray-50")} onClick={onRowClick ? () => onRowClick(r) : undefined}>
              {columns.map((c) => (
                <td key={c.key} className={cn("px-4 py-3 align-top text-gray-700", c.className)}>
                  {c.render ? c.render(r) : r[c.key]}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export const Img = ({ src, alt = "", w = 400, className, ...p }) => (
  <img src={imgUrl(src, w)} alt={alt} loading="lazy" decoding="async" className={className} onError={(e) => (e.currentTarget.src = "https://placehold.co/400x400?text=Image")} {...p} />
);

/**
 * Image list editor: uploads straight to Cloudinary using a server signature,
 * or (when uploads are not configured) accepts pasted image URLs.
 * value: [{url, publicId?, alt?}]
 */
export function ImageInput({ value = [], onChange, folder = "products", max = 8 }) {
  const [sign] = useUploadSignatureMutation();
  const [busy, setBusy] = useState(false);
  const [url, setUrl] = useState("");

  async function onFiles(files) {
    setBusy(true);
    try {
      const sig = await sign(folder).unwrap();
      if (!sig.enabled) {
        toast.info(sig.message);
        return;
      }
      const uploaded = [];
      for (const file of [...files].slice(0, max - value.length)) {
        if (file.size > sig.maxBytes) {
          toast.error(`${file.name} is larger than 5 MB`);
          continue;
        }
        const fd = new FormData();
        fd.append("file", file);
        for (const k of ["api_key", "timestamp", "signature", "folder", "allowed_formats"]) fd.append(k, k === "api_key" ? sig.apiKey : sig[k]);
        const res = await fetch(sig.uploadUrl, { method: "POST", body: fd });
        const j = await res.json();
        if (!res.ok) throw new Error(j.error?.message || "Upload failed");
        uploaded.push({ url: j.secure_url, publicId: j.public_id });
      }
      onChange([...value, ...uploaded]);
    } catch (e) {
      toast.error(errMsg(e, e.message));
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap gap-3">
        {value.map((img, i) => (
          <div key={img.url + i} className="group relative h-24 w-24 overflow-hidden rounded-lg border">
            <Img src={img.url} alt={img.alt || ""} w={200} className="h-full w-full object-cover" />
            {i === 0 && <span className="absolute left-1 top-1 rounded bg-black/60 px-1 text-[10px] text-white">Cover</span>}
            <button type="button" aria-label="Remove image" onClick={() => onChange(value.filter((_, j) => j !== i))} className="absolute right-1 top-1 rounded-full bg-white/90 p-1 shadow">
              <FiX className="h-3 w-3" />
            </button>
          </div>
        ))}
        {value.length < max && (
          <label className="flex h-24 w-24 cursor-pointer flex-col items-center justify-center gap-1 rounded-lg border-2 border-dashed border-gray-300 text-xs text-gray-500 hover:border-green-600">
            {busy ? <Spinner /> : <FiUploadCloud className="h-6 w-6" />}
            Upload
            <input type="file" accept="image/png,image/jpeg,image/webp" multiple className="sr-only" onChange={(e) => onFiles(e.target.files)} disabled={busy} />
          </label>
        )}
      </div>
      {value.length < max && (
        <div className="flex gap-2">
          <Input placeholder="…or paste an image URL (https://)" value={url} onChange={(e) => setUrl(e.target.value)} />
          <Button
            variant="outline"
            onClick={() => {
              if (!/^https:\/\/\S+$/.test(url)) return toast.error("Enter a valid https:// image URL");
              onChange([...value, { url }]);
              setUrl("");
            }}
          >
            Add
          </Button>
        </div>
      )}
    </div>
  );
}

export const SectionTitle = ({ children, action, className }) => (
  <div className={cn("mb-4 flex items-end justify-between gap-4", className)}>
    <h2 className="text-lg font-bold text-gray-900 sm:text-xl">{children}</h2>
    {action}
  </div>
);

export const PageHeader = ({ title, description, actions }) => (
  <div className="mb-6 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
    <div>
      <h1 className="text-2xl font-bold text-gray-900">{title}</h1>
      {description && <p className="mt-1 text-sm text-gray-500">{description}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);
