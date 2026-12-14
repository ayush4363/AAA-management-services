import { Request, Response } from 'express';
import { env } from '../config/env';
import { sendSuccess } from '../utils/response';
import { logger } from '../utils/logger';

export interface NormalizedReview {
  authorName: string;
  authorPhotoUrl?: string;
  authorUrl?: string;
  rating: number;
  relativeTime: string;
  text: string;
}

export interface GoogleReviewsPayload {
  configured: boolean;
  businessName: string;
  rating: number | null;
  totalReviews: number;
  googleMapsUrl: string;
  reviews: NormalizedReview[];
}

const DEFAULT_MAPS_URL = 'https://share.google/wNWe4DxxOp62PBsUo';
const CACHE_TTL_MS = 6 * 60 * 60 * 1000; // 6 hours

let cachedPayload: GoogleReviewsPayload | null = null;
let cacheExpiresAt = 0;

/**
 * Fetches live Google Reviews using Places API (New) first, falling back to
 * legacy Place Details API if needed.
 */
async function fetchFromGooglePlaces(apiKey: string, placeId: string): Promise<GoogleReviewsPayload> {
  // 1. Try Places API (New)
  const newApiUrl = `https://places.googleapis.com/v1/places/${encodeURIComponent(
    placeId
  )}?fields=displayName,rating,userRatingCount,reviews,googleMapsUri`;

  const newRes = await fetch(newApiUrl, {
    headers: {
      'X-Goog-Api-Key': apiKey,
    },
  });

  if (newRes.ok) {
    const data: any = await newRes.json();
    const reviews: NormalizedReview[] = Array.isArray(data.reviews)
      ? data.reviews.map((r: any) => ({
          authorName: r.authorAttribution?.displayName || 'Google User',
          authorPhotoUrl: r.authorAttribution?.photoUri || undefined,
          authorUrl: r.authorAttribution?.uri || undefined,
          rating: Number(r.rating) || 5,
          relativeTime: r.relativePublishTimeDescription || '',
          text: r.text?.text || r.originalText?.text || '',
        }))
      : [];

    return {
      configured: true,
      businessName: data.displayName?.text || 'AAA Management Services',
      rating: typeof data.rating === 'number' ? data.rating : null,
      totalReviews: typeof data.userRatingCount === 'number' ? data.userRatingCount : reviews.length,
      googleMapsUrl: data.googleMapsUri || DEFAULT_MAPS_URL,
      reviews,
    };
  }

  // 2. Fallback to Legacy Places Details API
  const legacyUrl = `https://maps.googleapis.com/maps/api/place/details/json?place_id=${encodeURIComponent(
    placeId
  )}&fields=name,rating,user_ratings_total,reviews,url&key=${encodeURIComponent(apiKey)}`;

  const legacyRes = await fetch(legacyUrl);
  if (!legacyRes.ok) {
    throw new Error(`Google Places API returned HTTP ${legacyRes.status}`);
  }

  const legacyData: any = await legacyRes.json();
  if (legacyData.status !== 'OK' || !legacyData.result) {
    throw new Error(`Google Places API error: ${legacyData.status || 'Unknown'}`);
  }

  const result = legacyData.result;
  const reviews: NormalizedReview[] = Array.isArray(result.reviews)
    ? result.reviews.map((r: any) => ({
        authorName: r.author_name || 'Google User',
        authorPhotoUrl: r.profile_photo_url || undefined,
        authorUrl: r.author_url || undefined,
        rating: Number(r.rating) || 5,
        relativeTime: r.relative_time_description || '',
        text: r.text || '',
      }))
    : [];

  return {
    configured: true,
    businessName: result.name || 'AAA Management Services',
    rating: typeof result.rating === 'number' ? result.rating : null,
    totalReviews: typeof result.user_ratings_total === 'number' ? result.user_ratings_total : reviews.length,
    googleMapsUrl: result.url || DEFAULT_MAPS_URL,
    reviews,
  };
}

export const getGoogleReviews = async (_req: Request, res: Response) => {
  const apiKey = env.GOOGLE_PLACES_API_KEY?.trim();
  const placeId = env.GOOGLE_PLACE_ID?.trim();

  if (!apiKey || !placeId) {
    return sendSuccess<GoogleReviewsPayload>(res, 'Google Places API is not configured yet', {
      configured: false,
      businessName: 'AAA Management Services',
      rating: null,
      totalReviews: 0,
      googleMapsUrl: DEFAULT_MAPS_URL,
      reviews: [],
    });
  }

  const now = Date.now();
  if (cachedPayload && now < cacheExpiresAt) {
    return sendSuccess<GoogleReviewsPayload>(res, 'Google reviews fetched from cache', cachedPayload);
  }

  try {
    const payload = await fetchFromGooglePlaces(apiKey, placeId);
    cachedPayload = payload;
    cacheExpiresAt = now + CACHE_TTL_MS;
    return sendSuccess<GoogleReviewsPayload>(res, 'Google reviews fetched successfully', payload);
  } catch (err: any) {
    logger.error('Failed to fetch Google Places reviews:', err?.message || err);
    // Return stale cache if available, otherwise non-blocking empty state
    if (cachedPayload) {
      return sendSuccess<GoogleReviewsPayload>(res, 'Google reviews fetched from stale cache', cachedPayload);
    }
    return sendSuccess<GoogleReviewsPayload>(res, 'Unable to load Google reviews at this time', {
      configured: false,
      businessName: 'AAA Management Services',
      rating: null,
      totalReviews: 0,
      googleMapsUrl: DEFAULT_MAPS_URL,
      reviews: [],
    });
  }
};
