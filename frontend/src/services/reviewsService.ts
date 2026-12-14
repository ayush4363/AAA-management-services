import { apiClient } from './api';
import { GoogleReviewsData } from '../types';

export const reviewsService = {
  getGoogleReviews: async () => {
    return apiClient<GoogleReviewsData>('/reviews');
  },
};
