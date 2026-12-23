import { useState } from "react";
import { Link } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { toast } from "react-toastify";
import { FiCheckCircle, FiCornerDownRight, FiEdit2, FiEyeOff, FiHelpCircle, FiMessageSquare, FiStar } from "react-icons/fi";
import { useReplySellerReviewMutation, useSellerQuestionsQuery, useSellerReviewsQuery } from "../../api/seller.js";
import { useAnswerQuestionMutation } from "../../api/catalog.js";
import { Badge, Button, Card, EmptyState, ErrorState, Field, Img, Modal, PageHeader, Pagination, Skeleton, Stars, Tabs, Textarea } from "../../components/ui/index.jsx";
import { applyServerErrors, useParamState } from "../../components/layout/DashboardLayout.jsx";
import { date } from "../../lib/format.js";

const textSchema = z.object({ text: z.string().trim().min(2, "Write at least 2 characters").max(1000, "Keep it under 1000 characters") });

function ReplyModal({ review, onClose }) {
  const [reply] = useReplySellerReviewMutation();
  const {
    register,
    handleSubmit,
    setError,
    control,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(textSchema), defaultValues: { text: review.sellerReply?.text || "" } });
  const len = useWatch({ control, name: "text" })?.length || 0;

  const submit = handleSubmit(async ({ text }) => {
    try {
      await reply({ id: review._id, text }).unwrap();
      toast.success(review.sellerReply?.text ? "Reply updated" : "Reply posted");
      onClose();
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });

  return (
    <Modal
      open
      onClose={onClose}
      title={review.sellerReply?.text ? "Edit your reply" : "Reply to review"}
      footer={
        <>
          <Button variant="outline" onClick={onClose}>
            Cancel
          </Button>
          <Button type="submit" form="reply-form" loading={isSubmitting}>
            {review.sellerReply?.text ? "Update reply" : "Post reply"}
          </Button>
        </>
      }
    >
      <div className="mb-4 rounded-lg bg-gray-50 p-3 text-sm">
        <div className="flex items-center gap-2">
          <Stars value={review.rating} />
          <span className="text-gray-500">{review.user?.fullName || "Customer"}</span>
        </div>
        {review.title && <p className="mt-1 font-medium text-gray-900">{review.title}</p>}
        {review.comment && <p className="mt-1 line-clamp-4 text-gray-700">{review.comment}</p>}
      </div>
      <form id="reply-form" onSubmit={submit} noValidate>
        <Field label="Your public reply" required error={errors.text?.message} hint={`Shown under the review on the product page. ${len}/1000`}>
          {(a) => <Textarea {...a} rows={5} autoFocus placeholder="Thank the buyer and address any concerns politely." {...register("text")} />}
        </Field>
      </form>
    </Modal>
  );
}

function ReviewsTab() {
  const [page, setPage] = useParamState("page", 1);
  const { data, isLoading, isFetching, isError, error, refetch } = useSellerReviewsQuery({ page, limit: 10 });
  const [replying, setReplying] = useState(null);

  if (isLoading)
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading reviews">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-32 rounded-xl" />
        ))}
      </div>
    );
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  if (!data.items.length) return <EmptyState icon={FiStar} title="No reviews yet" description="Reviews buyers leave on your products will show up here." />;

  return (
    <div className={isFetching ? "opacity-60 transition-opacity" : "transition-opacity"}>
      <ul className="space-y-3">
        {data.items.map((r) => (
          <li key={r._id}>
            <Card>
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Stars value={r.rating} />
                    {r.verifiedPurchase && (
                      <Badge tone="green">
                        <FiCheckCircle className="mr-1 h-3 w-3" aria-hidden /> Verified purchase
                      </Badge>
                    )}
                    {r.status === "hidden" && (
                      <Badge tone="gray">
                        <FiEyeOff className="mr-1 h-3 w-3" aria-hidden /> Hidden by moderators
                      </Badge>
                    )}
                  </div>
                  {r.product && (
                    <p className="mt-1 text-sm text-gray-500">
                      on{" "}
                      <Link to={`/product/${r.product.slug}`} className="font-medium text-gray-700 hover:text-green-700 hover:underline">
                        {r.product.name}
                      </Link>
                    </p>
                  )}
                </div>
                <p className="text-xs text-gray-500">
                  {r.user?.fullName || "Customer"} · {date(r.createdAt)}
                </p>
              </div>

              {r.title && <h3 className="mt-3 font-semibold text-gray-900">{r.title}</h3>}
              {r.comment && <p className="mt-1 whitespace-pre-line text-sm text-gray-700">{r.comment}</p>}

              {r.images?.length > 0 && (
                <ul className="mt-3 flex flex-wrap gap-2" aria-label="Review photos">
                  {r.images.map((im, i) => (
                    <li key={im.url + i}>
                      <a href={im.url} target="_blank" rel="noreferrer noopener" className="block overflow-hidden rounded-lg border border-gray-200 hover:border-green-600">
                        <Img src={im.url} alt={im.alt || `Review photo ${i + 1}`} w={160} className="h-16 w-16 object-cover" />
                      </a>
                    </li>
                  ))}
                </ul>
              )}

              {r.sellerReply?.text ? (
                <div className="mt-4 rounded-lg border-l-4 border-green-600 bg-green-50 px-3 py-2 text-sm">
                  <p className="flex items-center gap-1 text-xs font-semibold text-green-800">
                    <FiCornerDownRight aria-hidden /> Your reply · {date(r.sellerReply.at)}
                  </p>
                  <p className="mt-1 whitespace-pre-line text-gray-800">{r.sellerReply.text}</p>
                </div>
              ) : null}

              <div className="mt-3 flex items-center gap-3">
                <Button size="sm" variant={r.sellerReply?.text ? "ghost" : "outline"} onClick={() => setReplying(r)}>
                  {r.sellerReply?.text ? <FiEdit2 aria-hidden /> : <FiMessageSquare aria-hidden />}
                  {r.sellerReply?.text ? "Edit reply" : "Reply"}
                </Button>
                {r.helpfulCount > 0 && <span className="text-xs text-gray-500">{r.helpfulCount} found this helpful</span>}
              </div>
            </Card>
          </li>
        ))}
      </ul>
      <Pagination page={data.meta?.page || page} pages={data.meta?.pages} onChange={setPage} className="mt-6" />
      {replying && <ReplyModal key={replying._id} review={replying} onClose={() => setReplying(null)} />}
    </div>
  );
}

function QuestionItem({ q }) {
  const [answer] = useAnswerQuestionMutation();
  const {
    register,
    handleSubmit,
    setError,
    reset,
    formState: { errors, isSubmitting },
  } = useForm({ resolver: zodResolver(textSchema), defaultValues: { text: "" } });

  const submit = handleSubmit(async ({ text }) => {
    try {
      await answer({ id: q._id, text }).unwrap();
      reset();
      toast.success("Answer posted");
    } catch (e) {
      applyServerErrors(e, setError);
    }
  });

  const fieldId = `answer-${q._id}`;
  return (
    <li>
      <Card>
        <p className="text-xs text-gray-500">
          {q.product ? (
            <>
              on{" "}
              <Link to={`/product/${q.product.slug}`} className="font-medium text-gray-700 hover:text-green-700 hover:underline">
                {q.product.name}
              </Link>{" "}
              ·{" "}
            </>
          ) : null}
          asked {date(q.createdAt)}
        </p>
        <p className="mt-1 flex gap-2 font-medium text-gray-900">
          <FiHelpCircle className="mt-1 h-4 w-4 shrink-0 text-gray-400" aria-hidden /> {q.question}
        </p>
        <form onSubmit={submit} noValidate className="mt-3 space-y-2">
          <Field id={fieldId} label="Your answer" error={errors.text?.message}>
            {(a) => <Textarea {...a} rows={2} placeholder="Answer clearly; it's shown publicly on the product page." {...register("text")} />}
          </Field>
          <div className="flex justify-end">
            <Button type="submit" size="sm" loading={isSubmitting}>
              Post answer
            </Button>
          </div>
        </form>
      </Card>
    </li>
  );
}

function QuestionsTab({ query }) {
  const { data = [], isLoading, isFetching, isError, error, refetch } = query;
  if (isLoading)
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading questions">
        {Array.from({ length: 3 }, (_, i) => (
          <Skeleton key={i} className="h-36 rounded-xl" />
        ))}
      </div>
    );
  if (isError) return <ErrorState error={error} onRetry={refetch} />;
  if (!data.length) return <EmptyState icon={FiHelpCircle} title="All caught up" description="There are no unanswered buyer questions on your products." />;
  return (
    <ul className={isFetching ? "space-y-3 opacity-60 transition-opacity" : "space-y-3 transition-opacity"}>
      {data.map((q) => (
        <QuestionItem key={q._id} q={q} />
      ))}
    </ul>
  );
}

export default function SellerReviews() {
  const [tab, setTab] = useParamState("tab", "reviews");
  const reviewsMeta = useSellerReviewsQuery({ page: 1, limit: 10 });
  const questions = useSellerQuestionsQuery();

  return (
    <div>
      <PageHeader title="Reviews & Q&A" description="Reply to reviews and answer buyer questions. Quick, helpful answers build trust and lift conversion." />
      <Tabs
        className="mb-5"
        value={tab}
        onChange={setTab}
        tabs={[
          { value: "reviews", label: "Reviews", count: reviewsMeta.data?.meta?.total },
          { value: "questions", label: "Unanswered questions", count: questions.data?.length },
        ]}
      />
      {tab === "questions" ? <QuestionsTab query={questions} /> : <ReviewsTab />}
    </div>
  );
}
