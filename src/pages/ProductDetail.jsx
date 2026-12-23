import { useEffect, useMemo, useRef, useState } from "react";
import { Link, useLocation, useNavigate, useParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import {
  FiHeart,
  FiShoppingCart,
  FiZap,
  FiChevronRight,
  FiChevronLeft,
  FiMapPin,
  FiTruck,
  FiRotateCcw,
  FiShield,
  FiCheck,
  FiThumbsUp,
  FiFlag,
  FiMessageCircle,
  FiZoomIn,
  FiSearch,
  FiCpu,
  FiMinus,
  FiPlus,
  FiShoppingBag,
} from "react-icons/fi";
import {
  useProductQuery,
  useRelatedQuery,
  useReviewsQuery,
  useReviewSummaryQuery,
  useHelpfulReviewMutation,
  useReportReviewMutation,
  useQuestionsQuery,
  useAskQuestionMutation,
  useAnswerQuestionMutation,
  useLazyCheckPincodeQuery,
} from "../api/catalog.js";
import { errMsg } from "../api/base.js";
import { useAuth, useAddToCart, useWishlist } from "../features/hooks.js";
import { Badge, Button, Card, EmptyState, ErrorState, Img, Input, Modal, Pagination, Price, QtyStepper, Rating, SectionTitle, Select, Skeleton, Stars, Textarea } from "../components/ui/index.jsx";
import { ProductRail } from "../components/product/ProductCard.jsx";
import Seo from "../lib/seo.jsx";
import { cn, date, money, recent, timeAgo } from "../lib/format.js";

const PIN_KEY = "ss_pincode";
const ATTR_ORDER = ["size", "color"];
const attrLabel = (k) => ({ size: "Size", color: "Colour" })[k] || k.charAt(0).toUpperCase() + k.slice(1);

// ---------------------------------------------------------------- Variant logic
function buildOptions(variants) {
  const keys = [];
  const values = {};
  for (const v of variants) {
    for (const [k, val] of Object.entries(v.attributes || {})) {
      if (val === null || val === undefined || val === "") continue;
      if (!keys.includes(k)) keys.push(k);
      values[k] ??= [];
      if (!values[k].includes(String(val))) values[k].push(String(val));
    }
  }
  keys.sort((a, b) => {
    const ia = ATTR_ORDER.indexOf(a);
    const ib = ATTR_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib);
  });
  return { keys, values };
}

const matches = (v, sel, keys) => keys.every((k) => sel[k] === undefined || String(v.attributes?.[k] ?? "") === sel[k]);
const attrsOf = (v, keys) => Object.fromEntries(keys.map((k) => [k, v.attributes?.[k] != null ? String(v.attributes[k]) : undefined]));

/** Picks the best variant that has `key=value`, preferring in-stock ones that keep the other current choices. */
function resolveSelection(variants, keys, current, key, value) {
  const candidates = variants.filter((v) => String(v.attributes?.[key] ?? "") === value);
  if (!candidates.length) return { ...current, [key]: value };
  const score = (v) => (v.stock > 0 ? 100 : 0) + keys.filter((k) => k !== key && current[k] !== undefined && String(v.attributes?.[k] ?? "") === current[k]).length;
  const best = candidates.reduce((a, b) => (score(b) > score(a) ? b : a));
  return attrsOf(best, keys);
}

// ---------------------------------------------------------------- Gallery
function Gallery({ images, name }) {
  const [index, setIndex] = useState(0);
  const [zoom, setZoom] = useState(false);
  const thumbsRef = useRef(null);
  const list = images.length ? images : [{ url: "" }];
  const cur = list[Math.min(index, list.length - 1)];

  const move = (delta) => setIndex((i) => (i + delta + list.length) % list.length);
  const onThumbKey = (e, i) => {
    let next = null;
    if (e.key === "ArrowRight" || e.key === "ArrowDown") next = (i + 1) % list.length;
    if (e.key === "ArrowLeft" || e.key === "ArrowUp") next = (i - 1 + list.length) % list.length;
    if (e.key === "Home") next = 0;
    if (e.key === "End") next = list.length - 1;
    if (next === null) return;
    e.preventDefault();
    setIndex(next);
    thumbsRef.current?.querySelectorAll("[role=tab]")[next]?.focus();
  };

  return (
    <div className="flex flex-col-reverse gap-3 md:flex-row">
      {list.length > 1 && (
        <div ref={thumbsRef} role="tablist" aria-label="Product images" aria-orientation="vertical" className="flex gap-2 overflow-x-auto md:max-h-[520px] md:flex-col md:overflow-y-auto md:overflow-x-visible">
          {list.map((img, i) => (
            <button
              key={img.url + i}
              type="button"
              role="tab"
              aria-selected={i === index}
              aria-label={`Image ${i + 1} of ${list.length}`}
              tabIndex={i === index ? 0 : -1}
              onClick={() => setIndex(i)}
              onMouseEnter={() => setIndex(i)}
              onKeyDown={(e) => onThumbKey(e, i)}
              className={cn("h-16 w-16 shrink-0 overflow-hidden rounded-lg border-2 bg-white", i === index ? "border-green-600" : "border-transparent hover:border-gray-300")}
            >
              <Img src={img.url} alt="" w={120} className="h-full w-full object-cover" />
            </button>
          ))}
        </div>
      )}
      <div className="relative flex-1">
        <button type="button" onClick={() => setZoom(true)} className="group relative block aspect-square w-full overflow-hidden rounded-xl border border-gray-200 bg-white" aria-label={`Zoom image ${index + 1} of ${list.length}`}>
          <Img src={cur.url} alt={cur.alt || name} w={900} loading="eager" className="h-full w-full object-contain" />
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-white/90 px-2.5 py-1 text-xs font-medium text-gray-700 shadow">
            <FiZoomIn aria-hidden /> Click to zoom
          </span>
        </button>
        {list.length > 1 && (
          <>
            <button type="button" onClick={() => move(-1)} aria-label="Previous image" className="absolute left-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow md:hidden">
              <FiChevronLeft />
            </button>
            <button type="button" onClick={() => move(1)} aria-label="Next image" className="absolute right-2 top-1/2 flex h-9 w-9 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 shadow md:hidden">
              <FiChevronRight />
            </button>
          </>
        )}
      </div>

      <Modal open={zoom} onClose={() => setZoom(false)} title={`${name} — image ${index + 1} of ${list.length}`} size="xl">
        <div
          className="relative"
          onKeyDown={(e) => {
            if (e.key === "ArrowRight") move(1);
            if (e.key === "ArrowLeft") move(-1);
          }}
        >
          <Img src={cur.url} alt={cur.alt || name} w={1600} loading="eager" className="mx-auto max-h-[75vh] w-full object-contain" />
          {list.length > 1 && (
            <div className="mt-3 flex items-center justify-center gap-3">
              <Button variant="outline" size="sm" onClick={() => move(-1)} aria-label="Previous image"><FiChevronLeft /> Prev</Button>
              <span className="text-sm text-gray-500">{index + 1} / {list.length}</span>
              <Button variant="outline" size="sm" onClick={() => move(1)} aria-label="Next image">Next <FiChevronRight /></Button>
            </div>
          )}
        </div>
      </Modal>
    </div>
  );
}

// ---------------------------------------------------------------- Pincode
function readPin() {
  try {
    return localStorage.getItem(PIN_KEY) || "";
  } catch {
    return "";
  }
}

function PincodeCheck() {
  const [pin, setPin] = useState(readPin);
  const [err, setErr] = useState("");
  const [check, { data, isFetching, error, originalArgs }] = useLazyCheckPincodeQuery();

  const submit = (e) => {
    e?.preventDefault();
    if (!/^[1-9]\d{5}$/.test(pin)) return setErr("Enter a valid 6-digit pincode");
    setErr("");
    check(pin, true);
    try {
      localStorage.setItem(PIN_KEY, pin);
    } catch {
      /* storage unavailable */
    }
  };

  return (
    <div className="space-y-2">
      <p className="flex items-center gap-2 text-sm font-semibold text-gray-900"><FiMapPin aria-hidden /> Delivery</p>
      <form onSubmit={submit} className="flex max-w-sm gap-2" noValidate>
        <label htmlFor="pdp-pin" className="sr-only">Delivery pincode</label>
        <Input id="pdp-pin" inputMode="numeric" autoComplete="postal-code" maxLength={6} placeholder="Enter pincode" value={pin} onChange={(e) => setPin(e.target.value.replace(/\D/g, "").slice(0, 6))} aria-invalid={Boolean(err) || undefined} aria-describedby="pdp-pin-res" />
        <Button type="submit" variant="outline" loading={isFetching}>Check</Button>
      </form>
      <div id="pdp-pin-res" aria-live="polite" className="text-sm">
        {err ? (
          <p className="text-red-600">{err}</p>
        ) : error ? (
          <p className="text-red-600">{errMsg(error)}</p>
        ) : data && !isFetching ? (
          data.serviceable ? (
            <div className="space-y-1">
              <p className="flex items-center gap-2 text-gray-800">
                <FiTruck className="text-green-600" aria-hidden />
                Delivery by <strong>{date(data.deliverBy, { weekday: "short", day: "numeric", month: "short" })}</strong>
                <span className="text-gray-500">to {originalArgs}</span>
              </p>
              <p className={cn("flex items-center gap-2", data.codAvailable ? "text-gray-700" : "text-amber-700")}>
                <FiCheck className={data.codAvailable ? "text-green-600" : "text-amber-600"} aria-hidden />
                {data.codAvailable ? "Cash on delivery available" : "Cash on delivery not available for this pincode"}
              </p>
            </div>
          ) : (
            <p className="text-red-600">{data.reason || "Sorry, we don't deliver to this pincode yet."}</p>
          )
        ) : (
          <p className="text-gray-500">Check delivery date and cash on delivery availability.</p>
        )}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- Reviews
const REVIEW_SORTS = [
  { value: "helpful", label: "Most helpful" },
  { value: "recent", label: "Most recent" },
  { value: "rating_high", label: "Highest rated" },
  { value: "rating_low", label: "Lowest rated" },
];

function AiSummary({ productId, enabled }) {
  const { data } = useReviewSummaryQuery(productId, { skip: !enabled });
  if (!data) return null;
  return (
    <Card className="border-green-200 bg-green-50/50">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <h3 className="text-base font-semibold text-gray-900">Customers say</h3>
        <Badge tone="green" className="gap-1"><FiCpu className="h-3 w-3" aria-hidden /> AI-generated</Badge>
      </div>
      <p className="text-sm leading-6 text-gray-700">{data.summary}</p>
      {(data.pros?.length > 0 || data.cons?.length > 0) && (
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {data.pros?.length > 0 && (
            <ul className="space-y-1" aria-label="Frequently praised">
              {data.pros.map((p) => (
                <li key={p} className="flex items-start gap-2 text-sm text-gray-700"><FiPlus className="mt-0.5 shrink-0 text-green-600" aria-hidden /> {p}</li>
              ))}
            </ul>
          )}
          {data.cons?.length > 0 && (
            <ul className="space-y-1" aria-label="Frequently criticised">
              {data.cons.map((c) => (
                <li key={c} className="flex items-start gap-2 text-sm text-gray-700"><FiMinus className="mt-0.5 shrink-0 text-red-500" aria-hidden /> {c}</li>
              ))}
            </ul>
          )}
        </div>
      )}
      <p className="mt-3 text-xs text-gray-500">Summary generated by AI from customer reviews. It may not reflect every opinion.</p>
    </Card>
  );
}

function ReviewItem({ review, onSignIn }) {
  const { user } = useAuth();
  const [helpful, { isLoading: voting }] = useHelpfulReviewMutation();
  const [report, { isLoading: reporting }] = useReportReviewMutation();
  const [vote, setVote] = useState({ count: review.helpfulCount || 0, voted: false });
  const [reported, setReported] = useState(false);
  const [viewer, setViewer] = useState(null);

  const onHelpful = async () => {
    if (!user) return onSignIn("Sign in to mark reviews as helpful");
    try {
      const r = await helpful(review._id).unwrap();
      setVote({ count: r.helpfulCount, voted: r.voted });
    } catch (e) {
      toast.error(errMsg(e));
    }
  };
  const onReport = async () => {
    if (!user) return onSignIn("Sign in to report a review");
    if (!window.confirm("Report this review as inappropriate?")) return;
    try {
      await report(review._id).unwrap();
      setReported(true);
      toast.success("Thanks, our team will take a look");
    } catch (e) {
      toast.error(errMsg(e));
    }
  };

  return (
    <li className="py-4">
      <div className="flex flex-wrap items-center gap-2">
        <Stars value={review.rating} />
        {review.title && <p className="text-sm font-semibold text-gray-900">{review.title}</p>}
      </div>
      {review.comment && <p className="mt-1.5 whitespace-pre-line text-sm leading-6 text-gray-700">{review.comment}</p>}
      {review.images?.length > 0 && (
        <ul className="mt-2 flex flex-wrap gap-2">
          {review.images.map((img, i) => (
            <li key={img.url + i}>
              <button type="button" onClick={() => setViewer(img)} className="block h-16 w-16 overflow-hidden rounded-lg border border-gray-200" aria-label={`View review photo ${i + 1}`}>
                <Img src={img.url} alt="" w={160} className="h-full w-full object-cover" />
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-gray-500">
        <span className="font-medium text-gray-700">{review.user?.fullName || "Customer"}</span>
        {review.verifiedPurchase && <span className="inline-flex items-center gap-1 text-green-700"><FiCheck aria-hidden /> Verified purchase</span>}
        <time dateTime={review.createdAt}>{date(review.createdAt)}</time>
      </div>
      <div className="mt-2 flex items-center gap-4 text-xs">
        <button type="button" onClick={onHelpful} disabled={voting} aria-pressed={vote.voted} className={cn("inline-flex items-center gap-1 rounded-full border px-2.5 py-1", vote.voted ? "border-green-600 bg-green-50 text-green-800" : "border-gray-300 text-gray-600 hover:bg-gray-50")}>
          <FiThumbsUp aria-hidden /> Helpful{vote.count > 0 ? ` (${vote.count})` : ""}
        </button>
        <button type="button" onClick={onReport} disabled={reporting || reported} className="inline-flex items-center gap-1 text-gray-500 hover:text-red-600 disabled:text-gray-400">
          <FiFlag aria-hidden /> {reported ? "Reported" : "Report"}
        </button>
      </div>
      <Modal open={Boolean(viewer)} onClose={() => setViewer(null)} title="Review photo" size="lg">
        {viewer && <Img src={viewer.url} alt={viewer.alt || "Customer photo"} w={1200} className="mx-auto max-h-[70vh] object-contain" />}
      </Modal>
    </li>
  );
}

function ReviewsSection({ product, onSignIn }) {
  const [sort, setSort] = useState("helpful");
  const [star, setStar] = useState(0);
  const [page, setPage] = useState(1);
  const listRef = useRef(null);
  const r = product.rating || { avg: 0, count: 0, dist: [0, 0, 0, 0, 0] };
  const dist = r.dist || [0, 0, 0, 0, 0];
  const { data, isLoading, isFetching, error, refetch } = useReviewsQuery({ productId: product._id, sort, rating: star || undefined, page, limit: 5 }, { skip: !r.count });

  const changePage = (p) => {
    setPage(p);
    listRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <section id="reviews" aria-labelledby="reviews-h" className="scroll-mt-32">
      <SectionTitle><span id="reviews-h">Ratings & reviews</span></SectionTitle>
      {!r.count ? (
        <EmptyState icon={FiMessageCircle} title="No reviews yet" description="Bought this product? Share your experience from your orders page once it's delivered." action={<Button to="/account/orders" variant="outline" size="sm">Go to my orders</Button>} />
      ) : (
        <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
          <div className="space-y-4">
            <Card>
              <div className="flex items-center gap-3">
                <p className="text-4xl font-bold text-gray-900">{Number(r.avg).toFixed(1)}</p>
                <div>
                  <Stars value={r.avg} />
                  <p className="text-xs text-gray-500">{r.count.toLocaleString("en-IN")} rating{r.count === 1 ? "" : "s"}</p>
                </div>
              </div>
              <ul className="mt-4 space-y-1.5" aria-label="Rating distribution">
                {[5, 4, 3, 2, 1].map((s) => {
                  const n = dist[s - 1] || 0;
                  const pct = r.count ? Math.round((n / r.count) * 100) : 0;
                  return (
                    <li key={s}>
                      <button
                        type="button"
                        onClick={() => {
                          setStar((cur) => (cur === s ? 0 : s));
                          setPage(1);
                        }}
                        aria-pressed={star === s}
                        aria-label={`${s} star: ${n} review${n === 1 ? "" : "s"} (${pct}%). ${star === s ? "Clear filter" : "Show only these"}`}
                        className={cn("flex w-full items-center gap-2 rounded px-1 py-0.5 text-xs hover:bg-gray-50", star === s && "bg-green-50")}
                      >
                        <span className="w-6 text-gray-700">{s}★</span>
                        <span className="h-2 flex-1 overflow-hidden rounded-full bg-gray-200">
                          <span className={cn("block h-full rounded-full", s >= 3 ? "bg-green-600" : s === 2 ? "bg-amber-500" : "bg-red-500")} style={{ width: `${pct}%` }} />
                        </span>
                        <span className="w-8 text-right text-gray-500">{n}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </Card>
          </div>

          <div className="min-w-0 space-y-4">
            <AiSummary productId={product._id} enabled={r.count >= 3} />
            <div ref={listRef} className="flex scroll-mt-32 flex-wrap items-center justify-between gap-2">
              <p className="text-sm text-gray-600" aria-live="polite">
                {star ? `Showing ${star}-star reviews` : "All reviews"}
                {star > 0 && (
                  <button type="button" onClick={() => { setStar(0); setPage(1); }} className="ml-2 font-medium text-green-700 hover:underline">Clear</button>
                )}
              </p>
              <div className="flex gap-2">
                <label htmlFor="rv-star" className="sr-only">Filter by rating</label>
                <Select id="rv-star" value={star} onChange={(e) => { setStar(Number(e.target.value)); setPage(1); }} className="h-9 w-auto">
                  <option value={0}>All stars</option>
                  {[5, 4, 3, 2, 1].map((s) => <option key={s} value={s}>{s} star</option>)}
                </Select>
                <label htmlFor="rv-sort" className="sr-only">Sort reviews</label>
                <Select id="rv-sort" value={sort} onChange={(e) => { setSort(e.target.value); setPage(1); }} className="h-9 w-auto">
                  {REVIEW_SORTS.map((s) => <option key={s.value} value={s.value}>{s.label}</option>)}
                </Select>
              </div>
            </div>
            <Card className={cn("py-0 sm:py-0", isFetching && !isLoading && "opacity-60")}>
              {error ? (
                <div className="py-4"><ErrorState error={error} onRetry={refetch} title="Couldn't load reviews" /></div>
              ) : isLoading ? (
                <div className="space-y-4 py-4">
                  {Array.from({ length: 3 }, (_, i) => (
                    <div key={i} className="space-y-2"><Skeleton className="h-4 w-24" /><Skeleton className="h-4 w-full" /><Skeleton className="h-3 w-40" /></div>
                  ))}
                </div>
              ) : !data?.items?.length ? (
                <p className="py-8 text-center text-sm text-gray-500">No reviews match this filter.</p>
              ) : (
                <ul className="divide-y divide-gray-100">
                  {data.items.map((rv) => <ReviewItem key={rv._id} review={rv} onSignIn={onSignIn} />)}
                </ul>
              )}
            </Card>
            <Pagination page={page} pages={data?.meta?.pages} onChange={changePage} />
          </div>
        </div>
      )}
    </section>
  );
}

// ---------------------------------------------------------------- Q&A
const askSchema = z.object({ question: z.string().trim().min(5, "Please write at least 5 characters").max(500, "Keep it under 500 characters") });
const answerSchema = z.object({ text: z.string().trim().min(2, "Please write at least 2 characters").max(1000, "Keep it under 1000 characters") });

function AnswerForm({ questionId, onDone }) {
  const [answer, { isLoading }] = useAnswerQuestionMutation();
  const { register, handleSubmit, formState: { errors } } = useForm({ resolver: zodResolver(answerSchema), defaultValues: { text: "" } });
  const submit = handleSubmit(async ({ text }) => {
    try {
      await answer({ id: questionId, text }).unwrap();
      toast.success("Thanks for your answer!");
      onDone();
    } catch (e) {
      toast.error(errMsg(e));
    }
  });
  return (
    <form onSubmit={submit} className="mt-2 space-y-2" noValidate>
      <label htmlFor={`ans-${questionId}`} className="sr-only">Your answer</label>
      <Textarea id={`ans-${questionId}`} rows={2} placeholder="Share what you know about this product" autoFocus aria-invalid={Boolean(errors.text) || undefined} {...register("text")} />
      {errors.text && <p role="alert" className="text-xs text-red-600">{errors.text.message}</p>}
      <div className="flex gap-2">
        <Button type="submit" size="sm" loading={isLoading}>Post answer</Button>
        <Button size="sm" variant="ghost" onClick={onDone}>Cancel</Button>
      </div>
    </form>
  );
}

function QuestionsSection({ product, onSignIn }) {
  const { user } = useAuth();
  const [page, setPage] = useState(1);
  const [answering, setAnswering] = useState(null);
  const { data, isLoading, error, refetch } = useQuestionsQuery({ productId: product._id, page, limit: 5 });
  const [ask, { isLoading: asking }] = useAskQuestionMutation();
  const { register, handleSubmit, reset, formState: { errors } } = useForm({ resolver: zodResolver(askSchema), defaultValues: { question: "" } });

  const submit = handleSubmit(async ({ question }) => {
    try {
      await ask({ productId: product._id, question }).unwrap();
      toast.success("Your question has been posted");
      reset();
      setPage(1);
    } catch (e) {
      toast.error(errMsg(e));
    }
  });

  return (
    <section id="questions" aria-labelledby="qa-h" className="scroll-mt-32">
      <SectionTitle><span id="qa-h">Questions & answers</span></SectionTitle>
      <div className="grid gap-6 lg:grid-cols-[18rem_1fr]">
        <Card className="h-fit">
          {user ? (
            <form onSubmit={submit} className="space-y-2" noValidate>
              <label htmlFor="qa-ask" className="block text-sm font-semibold text-gray-900">Have a question?</label>
              <Textarea id="qa-ask" rows={3} placeholder="e.g. Is this machine washable?" aria-invalid={Boolean(errors.question) || undefined} {...register("question")} />
              {errors.question && <p role="alert" className="text-xs text-red-600">{errors.question.message}</p>}
              <Button type="submit" size="sm" loading={asking} className="w-full">Ask question</Button>
              <p className="text-xs text-gray-500">The seller and other buyers can answer.</p>
            </form>
          ) : (
            <div className="space-y-2 text-sm">
              <p className="font-semibold text-gray-900">Have a question?</p>
              <p className="text-gray-600">Sign in to ask the seller and other buyers.</p>
              <Button size="sm" variant="outline" onClick={() => onSignIn()}>Sign in to ask</Button>
            </div>
          )}
        </Card>
        <div className="min-w-0">
          {error ? (
            <ErrorState error={error} onRetry={refetch} title="Couldn't load questions" />
          ) : isLoading ? (
            <div className="space-y-3">
              {Array.from({ length: 2 }, (_, i) => <Skeleton key={i} className="h-16 w-full" />)}
            </div>
          ) : !data?.items?.length ? (
            <EmptyState icon={FiMessageCircle} title="No questions yet" description="Be the first to ask about this product." className="py-8" />
          ) : (
            <ul className="divide-y divide-gray-100 rounded-xl border border-gray-200 bg-white px-4">
              {data.items.map((q) => (
                <li key={q._id} className="py-4">
                  <p className="text-sm font-semibold text-gray-900"><span className="text-green-700">Q:</span> {q.question}</p>
                  <p className="mt-0.5 text-xs text-gray-500">Asked by {q.user?.fullName || "a customer"} · {timeAgo(q.createdAt)}</p>
                  {q.answers?.length > 0 ? (
                    <ul className="mt-2 space-y-2">
                      {q.answers.map((a, i) => (
                        <li key={a._id || i} className="rounded-lg bg-gray-50 p-2.5 text-sm">
                          <p className="text-gray-800"><span className="font-semibold text-gray-600">A:</span> {a.text}</p>
                          <p className="mt-0.5 flex items-center gap-2 text-xs text-gray-500">
                            {a.user?.fullName || "Customer"}
                            {a.isSeller && <Badge tone="blue">Seller</Badge>}
                            {a.at && <span>· {timeAgo(a.at)}</span>}
                          </p>
                        </li>
                      ))}
                    </ul>
                  ) : (
                    <p className="mt-2 text-xs italic text-gray-500">No answers yet.</p>
                  )}
                  {answering === q._id ? (
                    <AnswerForm questionId={q._id} onDone={() => setAnswering(null)} />
                  ) : (
                    <button type="button" onClick={() => (user ? setAnswering(q._id) : onSignIn("Sign in to answer questions"))} className="mt-2 text-xs font-semibold text-green-700 hover:underline">
                      Answer this question
                    </button>
                  )}
                </li>
              ))}
            </ul>
          )}
          <Pagination page={page} pages={data?.meta?.pages} onChange={setPage} className="mt-4" />
        </div>
      </div>
    </section>
  );
}

// ---------------------------------------------------------------- Related
function RelatedRails({ productId }) {
  const { data, isLoading } = useRelatedQuery(productId);
  return (
    <>
      {(isLoading || data?.frequentlyBoughtTogether?.length > 0) && (
        <section aria-labelledby="fbt-h">
          <SectionTitle><span id="fbt-h">Frequently bought together</span></SectionTitle>
          <ProductRail products={data?.frequentlyBoughtTogether} loading={isLoading} />
        </section>
      )}
      {(isLoading || data?.similar?.length > 0) && (
        <section aria-labelledby="sim-h">
          <SectionTitle><span id="sim-h">Similar products</span></SectionTitle>
          <ProductRail products={data?.similar} loading={isLoading} />
        </section>
      )}
    </>
  );
}

// ---------------------------------------------------------------- JSON-LD
function productJsonLd(product, variant, images) {
  const origin = typeof window !== "undefined" ? window.location.origin : "";
  const url = `${origin}/product/${product.slug}`;
  const price = variant?.price ?? product.priceMin;
  const inStock = variant ? variant.stock > 0 : product.totalStock > 0;
  const node = {
    "@type": "Product",
    "@id": `${url}#product`,
    name: product.name,
    description: product.description?.slice(0, 5000),
    image: images.map((i) => i.url).filter(Boolean),
    url,
    ...(variant?.sku && { sku: variant.sku }),
    ...(product.brand && { brand: { "@type": "Brand", name: product.brand } }),
    ...(product.category?.name && { category: product.category.name }),
    offers: {
      "@type": "Offer",
      url,
      priceCurrency: "INR",
      price: (price / 100).toFixed(2),
      availability: inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      itemCondition: "https://schema.org/NewCondition",
      ...(product.store?.name && { seller: { "@type": "Organization", name: product.store.name } }),
    },
  };
  if (product.rating?.count > 0) {
    node.aggregateRating = { "@type": "AggregateRating", ratingValue: product.rating.avg, reviewCount: product.rating.count, bestRating: 5, worstRating: 1 };
  }
  const crumbs = [{ name: "Home", item: `${origin}/` }, ...(product.breadcrumbs || []).map((b) => ({ name: b.name, item: `${origin}/category/${b.slug}` })), { name: product.name, item: url }];
  return {
    "@context": "https://schema.org",
    "@graph": [
      node,
      { "@type": "BreadcrumbList", itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, name: c.name, item: c.item })) },
    ],
  };
}

// ---------------------------------------------------------------- Main view
function ProductView({ product }) {
  const navigate = useNavigate();
  const location = useLocation();
  const { user } = useAuth();
  const wish = useWishlist();
  const [add, { isLoading: adding }] = useAddToCart();
  const [buying, setBuying] = useState(false);

  useEffect(() => {
    recent.push(product._id);
  }, [product._id]);

  const active = useMemo(() => (product.variants || []).filter((v) => v.isActive !== false), [product.variants]);
  const { keys, values } = useMemo(() => buildOptions(active), [active]);
  const [selection, setSelection] = useState(() => {
    const first = active.find((v) => v.stock > 0) || active[0];
    return first ? attrsOf(first, keys) : {};
  });
  const variant = active.find((v) => keys.every((k) => String(v.attributes?.[k] ?? "") === (selection[k] ?? ""))) || (keys.length === 0 ? active[0] : null);

  const images = useMemo(() => (variant?.images?.length ? variant.images : product.images || []), [variant, product.images]);
  const stock = variant?.stock ?? 0;
  const out = variant ? stock <= 0 : product.totalStock <= 0;
  const maxQty = Math.max(1, Math.min(10, stock));
  const [qtyRaw, setQty] = useState(1);
  const qty = Math.min(qtyRaw, maxQty);
  const saved = wish.has(product._id);
  const needsChoice = keys.length > 0 && !variant;

  const optionState = (keyIdx, value) => {
    // Availability relative to the choices made for the attributes listed before this one.
    const key = keys[keyIdx];
    const prior = Object.fromEntries(keys.slice(0, keyIdx).map((k) => [k, selection[k]]));
    const pool = active.filter((v) => String(v.attributes?.[key] ?? "") === value && matches(v, prior, keys.slice(0, keyIdx)));
    if (!pool.length) return "missing";
    return pool.some((v) => v.stock > 0) ? "ok" : "oos";
  };

  const signIn = (msg) => {
    if (msg) toast.info(msg);
    navigate(`/sign-in?next=${encodeURIComponent(location.pathname + location.search)}`);
  };

  const onAdd = () => add(product, variant, qty);
  const onBuy = async () => {
    setBuying(true);
    const ok = await add(product, variant, qty, { silent: true });
    setBuying(false);
    if (ok) navigate(user ? "/checkout" : "/cart");
  };

  const price = variant?.price ?? product.priceMin;
  const mrp = variant?.mrp ?? product.mrpMax;
  const cat = product.category;
  const jsonLd = useMemo(() => productJsonLd(product, variant, images), [product, variant, images]);
  const description = (product.seoDescription || product.description || "").replace(/\s+/g, " ").slice(0, 160);

  const actionButtons = (compact) => (
    <>
      <Button size={compact ? "md" : "lg"} variant="outline" className={cn("flex-1 border-green-600 text-green-700 hover:bg-green-50", compact && "px-3")} disabled={out || needsChoice} loading={adding && !buying} onClick={onAdd}>
        <FiShoppingCart aria-hidden /> {out ? "Out of stock" : "Add to cart"}
      </Button>
      <Button size={compact ? "md" : "lg"} className={cn("flex-1", compact && "px-3")} disabled={out || needsChoice} loading={buying} onClick={onBuy}>
        <FiZap aria-hidden /> Buy now
      </Button>
    </>
  );

  return (
    <div className="mx-auto max-w-7xl px-4 pb-28 pt-4 sm:pb-10 sm:pt-6">
      <Seo title={product.seoTitle || product.name} description={description} image={images[0]?.url} canonical={`/product/${product.slug}`} type="product" jsonLd={jsonLd} />

      <nav aria-label="Breadcrumb" className="mb-4 overflow-x-auto text-xs text-gray-500 sm:text-sm">
        <ol className="flex items-center gap-1 whitespace-nowrap">
          <li><Link to="/" className="hover:text-green-700">Home</Link></li>
          {(product.breadcrumbs || []).map((b) => (
            <li key={b.slug} className="flex items-center gap-1">
              <FiChevronRight className="h-3.5 w-3.5 text-gray-400" aria-hidden />
              <Link to={`/category/${b.slug}`} className="hover:text-green-700">{b.name}</Link>
            </li>
          ))}
          <li className="flex min-w-0 items-center gap-1">
            <FiChevronRight className="h-3.5 w-3.5 text-gray-400" aria-hidden />
            <span aria-current="page" className="max-w-56 truncate font-medium text-gray-800">{product.name}</span>
          </li>
        </ol>
      </nav>

      <div className="grid gap-6 lg:grid-cols-2 lg:gap-10">
        <div className="lg:sticky lg:top-36 lg:self-start">
          <Gallery key={images.map((i) => i.url).join("|")} images={images} name={product.name} />
        </div>

        <div className="min-w-0 space-y-5">
          <div>
            {product.brand && <p className="text-sm font-semibold uppercase tracking-wide text-gray-500">{product.brand}</p>}
            <div className="flex items-start justify-between gap-3">
              <h1 className="text-xl font-bold leading-snug text-gray-900 sm:text-2xl">{product.name}</h1>
              <button
                type="button"
                onClick={() => wish.toggle(product._id)}
                aria-pressed={saved}
                aria-label={saved ? "Remove from wishlist" : "Save to wishlist"}
                disabled={wish.isLoading}
                className="shrink-0 rounded-full border border-gray-200 p-2.5 hover:bg-gray-50"
              >
                <FiHeart className={cn("h-5 w-5", saved ? "fill-red-500 text-red-500" : "text-gray-600")} />
              </button>
            </div>
            {product.rating?.count > 0 && (
              <a href="#reviews" className="mt-1 inline-flex items-center gap-2 text-sm text-gray-600 hover:text-green-700">
                <Rating value={product.rating.avg} size="md" />
                <span>{product.rating.count.toLocaleString("en-IN")} rating{product.rating.count === 1 ? "" : "s"}</span>
              </a>
            )}
          </div>

          <div>
            <Price price={price} mrp={mrp} size="lg" />
            <p className="mt-0.5 text-xs text-gray-500">Inclusive of all taxes</p>
            <div className="mt-2" aria-live="polite">
              {needsChoice ? (
                <p className="text-sm font-medium text-amber-700">This combination isn't available — please choose another option.</p>
              ) : out ? (
                <Badge tone="red">Out of stock</Badge>
              ) : stock <= 5 ? (
                <p className="text-sm font-semibold text-red-600">Only {stock} left — order soon</p>
              ) : (
                <p className="text-sm font-medium text-green-700">In stock</p>
              )}
            </div>
          </div>

          {keys.map((k, ki) => (
            <fieldset key={k}>
              <legend className="mb-2 text-sm font-semibold text-gray-900">
                {attrLabel(k)}: <span className="font-normal text-gray-600">{selection[k] || "Select"}</span>
              </legend>
              <div className="flex flex-wrap gap-2">
                {values[k].map((val) => {
                  const st = optionState(ki, val);
                  const on = selection[k] === val;
                  const isColor = k === "color";
                  return (
                    <button
                      key={val}
                      type="button"
                      aria-pressed={on}
                      disabled={st === "missing"}
                      aria-label={`${attrLabel(k)} ${val}${st === "oos" ? " (out of stock)" : st === "missing" ? " (unavailable)" : ""}`}
                      title={st === "oos" ? "Out of stock" : st === "missing" ? "Not available in this combination" : undefined}
                      onClick={() => setSelection((cur) => resolveSelection(active, keys, cur, k, val))}
                      className={cn(
                        "relative inline-flex min-w-11 items-center justify-center gap-1.5 rounded-lg border px-3 py-2 text-sm transition",
                        on ? "border-green-600 bg-green-50 font-semibold text-green-800 ring-1 ring-green-600" : "border-gray-300 text-gray-800 hover:border-gray-500",
                        st !== "ok" && "text-gray-400 line-through decoration-gray-400",
                        st === "missing" && "cursor-not-allowed opacity-50"
                      )}
                    >
                      {isColor && <span className="h-4 w-4 rounded-full border border-gray-300" style={{ backgroundColor: val.toLowerCase() }} aria-hidden />}
                      {val}
                    </button>
                  );
                })}
              </div>
            </fieldset>
          ))}

          {!out && !needsChoice && (
            <div className="flex items-center gap-3">
              <span className="text-sm font-semibold text-gray-900" id="qty-label">Quantity</span>
              <div role="group" aria-labelledby="qty-label">
                <QtyStepper value={qty} onChange={setQty} min={1} max={maxQty} />
              </div>
              {maxQty < 10 && <span className="text-xs text-gray-500">Max {maxQty}</span>}
            </div>
          )}

          <div className="hidden gap-3 sm:flex">{actionButtons(false)}</div>

          <Card className="space-y-4">
            <PincodeCheck />
            <ul className="space-y-2 border-t border-gray-100 pt-4 text-sm text-gray-700">
              <li className="flex items-start gap-2">
                <FiRotateCcw className="mt-0.5 shrink-0 text-green-600" aria-hidden />
                {cat?.returnable === false ? (
                  <span>This item is <strong>not returnable</strong>. <Link to="/returns-policy" className="text-green-700 hover:underline">Learn more</Link></span>
                ) : (
                  <span><strong>{cat?.returnWindowDays ?? 7}-day</strong> easy returns from the date of delivery. <Link to="/returns-policy" className="text-green-700 hover:underline">Policy</Link></span>
                )}
              </li>
              <li className="flex items-start gap-2"><FiShield className="mt-0.5 shrink-0 text-green-600" aria-hidden /> Secure payments with UPI, cards, netbanking & COD</li>
            </ul>
          </Card>

          {product.store && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 bg-white p-4">
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-green-50 text-green-700"><FiShoppingBag aria-hidden /></span>
                <div className="min-w-0">
                  <p className="text-xs text-gray-500">Sold by</p>
                  <Link to={`/store/${product.store.slug}`} className="block truncate font-semibold text-gray-900 hover:text-green-700">{product.store.name}</Link>
                </div>
              </div>
              {product.store.rating?.count > 0 && <Rating value={product.store.rating.avg} count={product.store.rating.count} />}
            </div>
          )}

          {product.highlights?.length > 0 && (
            <section aria-labelledby="hl-h">
              <h2 id="hl-h" className="mb-2 text-base font-semibold text-gray-900">Highlights</h2>
              <ul className="space-y-1.5">
                {product.highlights.map((h) => (
                  <li key={h} className="flex items-start gap-2 text-sm text-gray-700"><FiCheck className="mt-0.5 shrink-0 text-green-600" aria-hidden /> {h}</li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </div>

      <div className="mt-10 grid gap-6 lg:grid-cols-2">
        {product.description && (
          <section aria-labelledby="desc-h" className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
            <h2 id="desc-h" className="mb-2 text-lg font-bold text-gray-900">Description</h2>
            <p className="whitespace-pre-line text-sm leading-6 text-gray-700">{product.description}</p>
          </section>
        )}
        {product.specs?.length > 0 && (
          <section aria-labelledby="spec-h" className="rounded-xl border border-gray-200 bg-white p-4 sm:p-5">
            <h2 id="spec-h" className="mb-2 text-lg font-bold text-gray-900">Specifications</h2>
            <table className="w-full text-sm">
              <tbody className="divide-y divide-gray-100">
                {product.specs.map((s, i) => (
                  <tr key={s.key + i}>
                    <th scope="row" className="w-2/5 py-2 pr-3 text-left align-top font-medium text-gray-500">{s.key}</th>
                    <td className="py-2 text-gray-800">{s.value}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
        )}
      </div>

      <div className="mt-10 space-y-10">
        <ReviewsSection product={product} onSignIn={signIn} />
        <QuestionsSection product={product} onSignIn={signIn} />
        <RelatedRails productId={product._id} />
      </div>

      {/* Sticky mobile purchase bar */}
      <div className="fixed inset-x-0 bottom-0 z-40 border-t border-gray-200 bg-white/95 px-3 py-2 shadow-[0_-4px_12px_rgba(0,0,0,0.06)] backdrop-blur sm:hidden">
        <div className="flex items-center gap-2">
          <div className="min-w-0 shrink-0 pr-1">
            <p className="text-base font-bold text-gray-900">{money(price)}</p>
            {mrp > price && <p className="text-xs text-gray-500 line-through">{money(mrp)}</p>}
          </div>
          {actionButtons(true)}
        </div>
      </div>
    </div>
  );
}

function DetailSkeleton() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6" aria-busy="true" aria-label="Loading product">
      <Skeleton className="mb-4 h-4 w-64" />
      <div className="grid gap-8 lg:grid-cols-2">
        <Skeleton className="aspect-square w-full rounded-xl" />
        <div className="space-y-4">
          <Skeleton className="h-4 w-24" />
          <Skeleton className="h-8 w-3/4" />
          <Skeleton className="h-5 w-32" />
          <Skeleton className="h-8 w-40" />
          <div className="flex gap-2">{Array.from({ length: 4 }, (_, i) => <Skeleton key={i} className="h-10 w-12" />)}</div>
          <div className="flex gap-3"><Skeleton className="h-12 flex-1" /><Skeleton className="h-12 flex-1" /></div>
          <Skeleton className="h-32 w-full" />
        </div>
      </div>
    </div>
  );
}

export default function ProductDetail() {
  const { slug } = useParams();
  const { data: product, isLoading, error, refetch } = useProductQuery(slug);

  if (isLoading) return <DetailSkeleton />;
  if (error?.status === 404) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <Seo title="Product not found" noindex />
        <EmptyState
          icon={FiSearch}
          title="This product isn't available"
          description="It may have been removed or is no longer sold. Search for similar items or explore today's deals."
          action={
            <div className="flex flex-wrap justify-center gap-2">
              <Button to="/deals">See today's deals</Button>
              <Button to="/" variant="outline">Back to home</Button>
            </div>
          }
        />
      </div>
    );
  }
  if (error || !product) {
    return (
      <div className="mx-auto max-w-7xl px-4 py-10">
        <ErrorState error={error} onRetry={refetch} title="We couldn't load this product" />
      </div>
    );
  }
  return <ProductView key={product._id} product={product} />;
}
