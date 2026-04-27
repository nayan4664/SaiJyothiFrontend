import React, { useMemo, useState } from 'react';
import { MessageSquareText, Pencil, Star, Trash2 } from 'lucide-react';
import { toast } from 'sonner';
import { useNavigate } from 'react-router';
import { accountApi } from '../../lib/account-api';
import { validateReview, type ReviewField } from '../../lib/validation';
import { formatDate } from '../../lib/formatters';
import type { Review, ReviewPayload } from '../../types/account';

interface ReviewSectionProps {
  authToken: string | null;
  isAuthenticated: boolean;
  locale: string;
  userId?: number;
  bookId: number;
  initialReviews: Review[];
  isLoading: boolean;
  setReviews: React.Dispatch<React.SetStateAction<Review[]>>;
  copy: {
    reviews: string;
    reviewsHelp: string;
    writeReview: string;
    loginToReview: string;
    reviewedHint: string;
    rating: string;
    comment: string;
    reviewPlaceholder: string;
    submitReview: string;
    updateReview: string;
    cancelEdit: string;
    noReviews: string;
    noReviewsText: string;
    editReview: string;
    deleteReview: string;
    reviewSaved: string;
    reviewDeleted: string;
    reviewError: string;
  };
}

export const ReviewSection: React.FC<ReviewSectionProps> = ({
  authToken,
  isAuthenticated,
  locale,
  userId,
  bookId,
  initialReviews,
  isLoading,
  setReviews,
  copy,
}) => {
  const navigate = useNavigate();
  const [reviewForm, setReviewForm] = useState<ReviewPayload>({ rating: 5, comment: '' });
  const [errors, setErrors] = useState<Partial<Record<ReviewField, string>>>({});
  const [editingReviewId, setEditingReviewId] = useState<number | null>(null);
  const [isSubmittingReview, setIsSubmittingReview] = useState(false);

  const myReview = useMemo(
    () => initialReviews.find((review) => review.userId === userId) ?? null,
    [initialReviews, userId]
  );

  const resetForm = () => {
    setEditingReviewId(null);
    setReviewForm({ rating: 5, comment: '' });
    setErrors({});
  };

  const handleReviewSubmit = async (event: React.FormEvent) => {
    event.preventDefault();

    if (!authToken) {
      toast.info(copy.loginToReview);
      navigate('/login', { state: { from: { pathname: `/book/${bookId}` } } });
      return;
    }

    const validation = validateReview(reviewForm);
    if (!validation.isValid) {
      setErrors(validation.errors);
      return;
    }

    setIsSubmittingReview(true);
    try {
      const savedReview = editingReviewId
        ? await accountApi.updateReview(authToken, bookId, editingReviewId, reviewForm)
        : await accountApi.createReview(authToken, bookId, reviewForm);

      setReviews((current) => {
        const others = current.filter((review) => review.id !== savedReview.id);
        return [savedReview, ...others].sort(
          (left, right) => new Date(right.createdAt).getTime() - new Date(left.createdAt).getTime()
        );
      });
      resetForm();
      toast.success(copy.reviewSaved);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : copy.reviewError);
    } finally {
      setIsSubmittingReview(false);
    }
  };

  const startEditingReview = (review: Review) => {
    setEditingReviewId(review.id);
    setReviewForm({ rating: review.rating, comment: review.comment });
    setErrors({});
  };

  const handleReviewDelete = async (reviewId: number) => {
    if (!authToken) return;

    try {
      await accountApi.deleteReview(authToken, bookId, reviewId);
      setReviews((current) => current.filter((review) => review.id !== reviewId));
      if (editingReviewId === reviewId) {
        resetForm();
      }
      toast.success(copy.reviewDeleted);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : copy.reviewError);
    }
  };

  return (
    <section className="mt-8 rounded-3xl border border-slate-200 bg-white p-6 shadow-lg">
      <div className="flex items-center gap-3">
        <MessageSquareText className="h-5 w-5 text-blue-600" />
        <div>
          <h2 className="text-2xl font-black text-slate-900">{copy.reviews}</h2>
          <p className="text-sm text-slate-500">{copy.reviewsHelp}</p>
        </div>
      </div>

      <div className="mt-6 grid gap-8 lg:grid-cols-[1fr_1.2fr]">
        <div className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
          <h3 className="text-xl font-bold text-slate-900">{copy.writeReview}</h3>
          {!isAuthenticated && <p className="mt-2 text-sm text-slate-500">{copy.loginToReview}</p>}
          {myReview && editingReviewId === null && <p className="mt-2 text-sm text-blue-600">{copy.reviewedHint}</p>}

          <form onSubmit={handleReviewSubmit} className="mt-5 space-y-4">
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">{copy.rating}</label>
              <select
                value={reviewForm.rating}
                onChange={(event) => {
                  const rating = Number(event.target.value);
                  setReviewForm((current) => ({ ...current, rating }));
                  setErrors((current) => ({ ...current, rating: undefined }));
                }}
                className="w-full rounded-2xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
              >
                {[5, 4, 3, 2, 1].map((value) => (
                  <option key={value} value={value}>
                    {value} / 5
                  </option>
                ))}
              </select>
              {errors.rating && <p className="mt-2 text-sm text-rose-600">{errors.rating}</p>}
            </div>
            <div>
              <label className="mb-2 block text-sm font-semibold text-slate-700">{copy.comment}</label>
              <textarea
                value={reviewForm.comment}
                onChange={(event) => {
                  const comment = event.target.value;
                  setReviewForm((current) => ({ ...current, comment }));
                  setErrors((current) => ({ ...current, comment: undefined }));
                }}
                rows={5}
                maxLength={2000}
                placeholder={copy.reviewPlaceholder}
                className="w-full rounded-3xl border border-slate-200 bg-white px-4 py-3 text-slate-900 outline-none focus:border-blue-500"
              />
              <div className="mt-2 flex items-center justify-between text-xs text-slate-500">
                <span>{errors.comment ? <span className="text-rose-600">{errors.comment}</span> : ' '}</span>
                <span>{reviewForm.comment.length}/2000</span>
              </div>
            </div>
            <div className="flex flex-wrap gap-3">
              <button
                type="submit"
                disabled={!isAuthenticated || isSubmittingReview}
                className="inline-flex items-center justify-center rounded-2xl bg-blue-600 px-5 py-3 font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-70"
              >
                {isSubmittingReview ? 'Saving...' : editingReviewId ? copy.updateReview : copy.submitReview}
              </button>
              {editingReviewId !== null && (
                <button
                  type="button"
                  onClick={resetForm}
                  className="rounded-2xl border border-slate-300 bg-white px-5 py-3 font-semibold text-slate-700 transition hover:border-slate-400"
                >
                  {copy.cancelEdit}
                </button>
              )}
            </div>
          </form>
        </div>

        <div>
          {isLoading ? (
            <div className="rounded-3xl border border-slate-200 bg-slate-50 px-6 py-10 text-slate-500">
              Loading...
            </div>
          ) : initialReviews.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-slate-300 bg-slate-50 px-6 py-12 text-center">
              <h3 className="text-lg font-bold text-slate-900">{copy.noReviews}</h3>
              <p className="mt-2 text-sm text-slate-500">{copy.noReviewsText}</p>
            </div>
          ) : (
            <div className="space-y-4">
              {initialReviews.map((review) => {
                const isMine = review.userId === userId;
                return (
                  <article key={review.id} className="rounded-3xl border border-slate-200 bg-slate-50 p-5">
                    <div className="flex items-start justify-between gap-4">
                      <div>
                        <h3 className="text-lg font-bold text-slate-900">{review.userName}</h3>
                        <p className="text-sm text-slate-500">{formatDate(review.createdAt, locale)}</p>
                      </div>
                      <div className="inline-flex items-center rounded-full bg-yellow-100 px-3 py-1 text-sm font-semibold text-yellow-800">
                        <Star className="mr-1 h-4 w-4 fill-current" />
                        {review.rating}
                      </div>
                    </div>
                    <p className="mt-4 leading-relaxed text-slate-700">{review.comment}</p>
                    {isMine && (
                      <div className="mt-4 flex gap-3">
                        <button
                          type="button"
                          onClick={() => startEditingReview(review)}
                          className="inline-flex items-center text-sm font-semibold text-blue-600 hover:text-blue-700"
                        >
                          <Pencil className="mr-1 h-4 w-4" />
                          {copy.editReview}
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleReviewDelete(review.id)}
                          className="inline-flex items-center text-sm font-semibold text-rose-600 hover:text-rose-700"
                        >
                          <Trash2 className="mr-1 h-4 w-4" />
                          {copy.deleteReview}
                        </button>
                      </div>
                    )}
                  </article>
                );
              })}
            </div>
          )}
        </div>
      </div>
    </section>
  );
};
