import { Router } from 'express';
import { getGoogleReviews } from '../controllers/reviewsController';

const router = Router();

router.get('/', getGoogleReviews);

export default router;
