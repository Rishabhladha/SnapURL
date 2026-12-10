import { generateNanoId } from "../utils/helper.js";
import { getCustomShortUrl, saveShortUrl } from "../dao/short_url.js";
import { BadRequestError, ConflictError } from "../utils/errorHandler.js";

const SLUG_REGEX = /^[a-zA-Z0-9_-]{2,40}$/;
const RESERVED_SLUGS = new Set([
  "api",
  "auth",
  "dashboard",
  "profile",
  "login",
  "register",
  "health",
  "favicon.ico",
]);

export const validateAndNormalizeUrl = (rawUrl) => {
  if (!rawUrl || typeof rawUrl !== "string") {
    throw new BadRequestError("Destination URL is required");
  }
  const trimmed = rawUrl.trim();
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;

  let parsed;
  try {
    parsed = new URL(withScheme);
  } catch {
    throw new BadRequestError("Enter a valid URL (e.g. https://example.com)");
  }

  if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
    throw new BadRequestError("Only HTTP and HTTPS URLs are supported");
  }

  return parsed.toString();
};

export const validateCustomSlug = (rawSlug) => {
  if (rawSlug === undefined || rawSlug === null || rawSlug === "") return null;
  if (typeof rawSlug !== "string") {
    throw new BadRequestError("Invalid custom slug");
  }
  const slug = rawSlug.trim();
  if (!slug) return null;

  if (!SLUG_REGEX.test(slug)) {
    throw new BadRequestError(
      "Custom slug must be 2–40 characters and use only letters, numbers, hyphens, or underscores"
    );
  }

  if (RESERVED_SLUGS.has(slug.toLowerCase())) {
    throw new BadRequestError(`"${slug}" is a reserved path and cannot be used`);
  }

  return slug;
};

export const createShortUrlWithoutUser = async (url) => {
  const normalizedUrl = validateAndNormalizeUrl(url);
  const shortUrl = generateNanoId(7);
  if (!shortUrl) throw new Error("Short URL not generated");
  await saveShortUrl(shortUrl, normalizedUrl);
  return shortUrl;
};

export const createShortUrlWithUser = async (url, userId, slug = null) => {
  const normalizedUrl = validateAndNormalizeUrl(url);
  const cleanSlug = validateCustomSlug(slug);

  if (cleanSlug) {
    const exists = await getCustomShortUrl(cleanSlug);
    if (exists) throw new ConflictError("This custom slug is already taken");
  }

  const shortUrl = cleanSlug || generateNanoId(7);
  await saveShortUrl(shortUrl, normalizedUrl, userId);
  return shortUrl;
};
