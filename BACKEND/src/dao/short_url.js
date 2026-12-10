import mongoose from "mongoose";
import urlSchema from "../models/short_url.model.js";
import Click from "../models/click.model.js";
import { BadRequestError, ConflictError, NotFoundError, UnauthorizedError } from "../utils/errorHandler.js";
import { delCache, getCache, setCache } from "../config/redis.js";

const URL_CACHE_TTL_SECONDS = 86400; // 24 hours
const urlCacheKey = (shortCode) => `url:${shortCode}`;

export const saveShortUrl = async (shortUrl, longUrl, userId) => {
  try {
    const newUrl = new urlSchema({
      full_url: longUrl,
      short_url: shortUrl,
    });
    if (userId) {
      newUrl.user = userId;
    }
    await newUrl.save();
  } catch (err) {
    if (err.code == 11000) {
      throw new ConflictError("Short URL already exists");
    }
    throw new Error(err);
  }
};

export const getShortUrl = async (shortUrl) => {
  const cacheKey = urlCacheKey(shortUrl);
  const cached = await getCache(cacheKey);
  if (cached) {
    return cached;
  }

  const url = await urlSchema
    .findOne({ short_url: shortUrl })
    .select("_id full_url short_url")
    .lean();

  if (url) {
    await setCache(cacheKey, url, URL_CACHE_TTL_SECONDS);
  }
  return url;
};

export const incrementUrlClicks = async (shortUrlId) => {
  await urlSchema.findByIdAndUpdate(shortUrlId, { $inc: { clicks: 1 } });
};

export const getCustomShortUrl = async (slug) => {
  return await urlSchema.findOne({ short_url: slug });
};

export const updateUrlById = async (id, userId, { fullUrl, shortUrl }) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new BadRequestError("Invalid link ID");
  }

  const existing = await urlSchema.findById(id);
  if (!existing) throw new NotFoundError("URL not found");
  if (existing.user?.toString() !== userId.toString()) {
    throw new UnauthorizedError("Not authorized to edit this URL");
  }

  const previousSlug = existing.short_url;

  if (shortUrl && shortUrl !== previousSlug) {
    const conflict = await urlSchema.findOne({
      short_url: shortUrl,
      _id: { $ne: id },
    });
    if (conflict) {
      throw new ConflictError("This custom slug is already taken");
    }
    existing.short_url = shortUrl;
  }

  if (fullUrl) {
    existing.full_url = fullUrl;
  }

  await existing.save();

  await Promise.all([
    delCache(urlCacheKey(previousSlug)),
    delCache(urlCacheKey(existing.short_url)),
  ]);

  return existing;
};

export const deleteUrlById = async (id, userId) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new BadRequestError("Invalid link ID");
  }

  const url = await urlSchema.findById(id);
  if (!url) throw new NotFoundError("URL not found");
  if (url.user?.toString() !== userId.toString()) {
    throw new UnauthorizedError("Not authorized to delete this URL");
  }

  const deleted = await urlSchema.findByIdAndDelete(id);
  await Promise.all([
    Click.deleteMany({ shortUrl: id }),
    delCache(urlCacheKey(url.short_url)),
    delCache(`analytics:${id}`),
  ]);
  return deleted;
};
