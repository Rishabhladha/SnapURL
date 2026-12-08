import urlSchema from "../models/short_url.model.js";
import { ConflictError, NotFoundError, UnauthorizedError } from "../utils/errorHandler.js";
import { delCache, getCache, setCache } from "../config/redis.js";

const URL_CACHE_TTL_SECONDS = 86400; // 24 hours
const urlCacheKey = (shortCode) => `url:${shortCode}`;

export const saveShortUrl = async (shortUrl, longUrl, userId) => {
    try{
        const newUrl = new urlSchema({
            full_url:longUrl,
            short_url:shortUrl
        })
        if(userId){
            newUrl.user = userId
        }
        await newUrl.save()
    }catch(err){
        if(err.code == 11000){
            throw new ConflictError("Short URL already exists")
        }
        throw new Error(err)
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
}

export const incrementUrlClicks = async (shortUrlId) => {
    await urlSchema.findByIdAndUpdate(shortUrlId, { $inc: { clicks: 1 } });
}

export const getCustomShortUrl = async (slug) => {
    return await urlSchema.findOne({short_url:slug});
}

export const deleteUrlById = async (id, userId) => {
    const url = await urlSchema.findById(id)
    if (!url) throw new NotFoundError("URL not found")
    if (url.user?.toString() !== userId.toString()) throw new UnauthorizedError("Not authorized to delete this URL")
    const deleted = await urlSchema.findByIdAndDelete(id)
    await delCache(urlCacheKey(url.short_url));
    return deleted
}