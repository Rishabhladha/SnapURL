import Click from "../models/click.model.js";
import shortUrl from "../models/short_url.model.js";
import wrapAsync from "../utils/tryCatchWrapper.js";
import mongoose from "mongoose";
import { getCache, setCache } from "../config/redis.js";
import { BadRequestError, NotFoundError, UnauthorizedError } from "../utils/errorHandler.js";

const ANALYTICS_CACHE_TTL_SECONDS = 15;

export const getUrlAnalytics = wrapAsync(async (req, res) => {
  const { id } = req.params;
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new BadRequestError("Invalid link ID");
  }

  const urlDoc = await shortUrl.findById(id).select("user clicks").lean();
  if (!urlDoc) {
    throw new NotFoundError("Link not found");
  }
  if (urlDoc.user?.toString() !== req.user._id.toString()) {
    throw new UnauthorizedError("Not authorized to view analytics for this link");
  }

  const cacheKey = `analytics:${id}`;
  const cached = await getCache(cacheKey);
  if (cached) {
    return res.status(200).json(cached);
  }

  const objectId = new mongoose.Types.ObjectId(id);

  const [
    clickDocCount,
    uniqueVisitors,
    clicksByCountry,
    clicksByCity,
    clicksByBrowser,
    clicksByOS,
    clicksByDate,
    recentClicks,
  ] = await Promise.all([
    Click.countDocuments({ shortUrl: objectId }),
    Click.distinct("ipAddress", { shortUrl: objectId }),
    Click.aggregate([
      { $match: { shortUrl: objectId } },
      { $group: { _id: "$country", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Click.aggregate([
      { $match: { shortUrl: objectId } },
      { $group: { _id: "$city", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Click.aggregate([
      { $match: { shortUrl: objectId } },
      { $group: { _id: "$browser", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    Click.aggregate([
      { $match: { shortUrl: objectId } },
      { $group: { _id: "$os", count: { $sum: 1 } } },
      { $sort: { count: -1 } },
      { $limit: 10 },
    ]),
    (() => {
      const thirtyDaysAgo = new Date();
      thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);
      return Click.aggregate([
        { $match: { shortUrl: objectId, timestamp: { $gte: thirtyDaysAgo } } },
        {
          $group: {
            _id: {
              $dateToString: { format: "%Y-%m-%d", date: "$timestamp" },
            },
            count: { $sum: 1 },
          },
        },
        { $sort: { _id: 1 } },
      ]);
    })(),
    Click.find({ shortUrl: objectId })
      .sort({ timestamp: -1 })
      .limit(20)
      .select("country city browser os timestamp -_id")
      .lean(),
  ]);

  const payload = {
    totalClicks: Math.max(clickDocCount, urlDoc.clicks || 0),
    uniqueVisitors: uniqueVisitors.length,
    clicksByCountry,
    clicksByCity,
    clicksByBrowser,
    clicksByOS,
    clicksByDate,
    recentClicks,
  };

  await setCache(cacheKey, payload, ANALYTICS_CACHE_TTL_SECONDS);
  res.status(200).json(payload);
});
