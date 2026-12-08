import express from 'express';
import { createShortUrl } from '../controller/short_url.controller.js';
import { createUrlLimiter } from '../middleware/rateLimiter.js';
const router = express.Router();

router.post("/", createUrlLimiter, createShortUrl);

export default router;