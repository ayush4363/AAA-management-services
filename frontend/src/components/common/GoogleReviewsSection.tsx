import React, { useEffect, useState } from 'react';
import { Star, ArrowUpRight, MessageSquareQuote } from 'lucide-react';
import { reviewsService } from '../../services/reviewsService';
import { GoogleReviewsData } from '../../types';

const DEFAULT_MAPS_URL = 'https://share.google/wNWe4DxxOp62PBsUo';

const GoogleGIcon: React.FC<{ className?: string }> = ({ className = 'w-5 h-5' }) => (
  <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
    <path
      fill="#4285F4"
      d="M23.745 12.27c0-.7-.06-1.4-.19-2.07H12v4.51h6.6c-.29 1.52-1.14 2.82-2.4 3.68v3.05h3.88c2.27-2.09 3.665-5.17 3.665-9.17Z"
    />
    <path
      fill="#34A853"
      d="M12 24c3.3 0 6.08-1.09 8.1-2.96l-3.88-3.05c-1.09.73-2.49 1.16-4.22 1.16-3.24 0-5.99-2.19-6.97-5.13H1.03v3.14C3.04 21.14 7.21 24 12 24Z"
    />
    <path
      fill="#FBBC05"
      d="M5.03 14.02c-.25-.73-.39-1.51-.39-2.32s.14-1.59.39-2.32V6.24H1.03A11.98 11.98 0 0 0 0 11.7c0 1.93.46 3.76 1.03 5.46l4-3.14Z"
    />
    <path
      fill="#EA4335"
      d="M12 4.75c1.8 0 3.41.62 4.68 1.84l3.51-3.51C18.07 1.19 15.3 0 12 0 7.21 0 3.04 2.86 1.03 6.24l4 3.14C6.01 6.94 8.76 4.75 12 4.75Z"
    />
  </svg>
);

const StarRow: React.FC<{ rating: number }> = ({ rating }) => (
  <div className="flex items-center gap-0.5" aria-label={`${rating} out of 5 stars`}>
    {Array.from({ length: 5 }).map((_, i) => (
      <Star
        key={i}
        className={`w-4 h-4 ${
          i < Math.round(rating)
            ? 'fill-[#F59E0B] text-[#F59E0B]'
            : 'fill-[#E6E3DA] text-[#E6E3DA]'
        }`}
      />
    ))}
  </div>
);

export const GoogleReviewsSection: React.FC = () => {
  const [data, setData] = useState<GoogleReviewsData | null>(null);

  useEffect(() => {
    let mounted = true;
    reviewsService
      .getGoogleReviews()
      .then((res) => {
        if (mounted && res.success && res.data) {
          setData(res.data);
        }
      })
      .catch(() => {
        // Non-blocking: falls back to direct Google Maps reviews bar
      });
    return () => {
      mounted = false;
    };
  }, []);

  const mapsUrl = data?.googleMapsUrl || DEFAULT_MAPS_URL;
  const hasLiveReviews = Boolean(data?.configured && data.reviews && data.reviews.length > 0);

  return (
    <section className="w-full bg-[#FAF9F5] border-t border-[#E6E3DA] py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        {/* Header Card */}
        <div className="bg-white border border-[#E6E3DA] rounded-3xl p-6 sm:p-8 shadow-card flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start sm:items-center gap-4">
            <div className="w-12 h-12 rounded-2xl bg-[#FAF9F5] border border-[#E6E3DA] flex items-center justify-center shrink-0">
              <GoogleGIcon className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-[#141518] tracking-tight">
                  Google Reviews
                </h2>
                {hasLiveReviews && data?.rating !== null && (
                  <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FAF9F5] border border-[#E6E3DA]">
                    <span className="text-sm font-bold text-[#141518]">{data!.rating.toFixed(1)}</span>
                    <StarRow rating={data!.rating} />
                    <span className="text-xs text-[#686873]">({data!.totalReviews})</span>
                  </div>
                )}
              </div>
              <p className="text-sm text-[#686873]">
                {hasLiveReviews
                  ? 'Verified client feedback for AAA Management Services on Google Maps.'
                  : 'See what clients say about AAA Management Services on Google Maps or share your feedback.'}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#141518] text-white hover:bg-[#26272B] text-xs sm:text-sm font-semibold transition-all shadow-sm"
            >
              <span>View on Google</span>
              <ArrowUpRight className="w-4 h-4" />
            </a>
            <a
              href={mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-[#F3F1EB] text-[#141518] hover:bg-[#EBE8E0] text-xs sm:text-sm font-semibold border border-[#E6E3DA] transition-all"
            >
              <MessageSquareQuote className="w-4 h-4 text-[#C44D2B]" />
              <span>Write a Review</span>
            </a>
          </div>
        </div>

        {/* Live Google Reviews Grid */}
        {hasLiveReviews && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {data!.reviews.slice(0, 6).map((review, idx) => (
              <div
                key={`${review.authorName}-${idx}`}
                className="bg-white border border-[#E6E3DA] rounded-2xl p-6 shadow-card flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      {review.authorPhotoUrl ? (
                        <img
                          src={review.authorPhotoUrl}
                          alt={review.authorName}
                          referrerPolicy="no-referrer"
                          className="w-10 h-10 rounded-full object-cover border border-[#E6E3DA] shrink-0"
                        />
                      ) : (
                        <div className="w-10 h-10 rounded-full bg-[#F3F1EB] border border-[#E6E3DA] flex items-center justify-center text-sm font-bold text-[#141518] shrink-0">
                          {review.authorName.charAt(0).toUpperCase()}
                        </div>
                      )}
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-[#141518] truncate">
                          {review.authorName}
                        </p>
                        {review.relativeTime && (
                          <p className="text-xs text-[#8C8C96]">{review.relativeTime}</p>
                        )}
                      </div>
                    </div>
                    <GoogleGIcon className="w-4 h-4 shrink-0" />
                  </div>

                  <StarRow rating={review.rating} />

                  {review.text && (
                    <p className="text-sm text-[#4A4B53] leading-relaxed line-clamp-4">
                      {review.text}
                    </p>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
