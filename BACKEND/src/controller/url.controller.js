import wrapAsync from "../utils/tryCatchWrapper.js";
import { deleteUrlById, updateUrlById } from "../dao/short_url.js";
import { validateAndNormalizeUrl, validateCustomSlug } from "../services/short_url.service.js";
import { BadRequestError } from "../utils/errorHandler.js";

export const updateUrl = wrapAsync(async (req, res) => {
  const { id } = req.params;
  const { _id } = req.user;
  const { full_url: rawUrl, short_url: rawSlug } = req.body;

  if (rawUrl === undefined && rawSlug === undefined) {
    throw new BadRequestError("Provide a destination URL or slug to update");
  }

  const fullUrl = rawUrl !== undefined ? validateAndNormalizeUrl(rawUrl) : undefined;
  let shortUrl;
  if (rawSlug !== undefined) {
    shortUrl = validateCustomSlug(rawSlug);
    if (!shortUrl) {
      throw new BadRequestError("Slug cannot be empty");
    }
  }

  const updated = await updateUrlById(id, _id, { fullUrl, shortUrl });
  res.status(200).json({ message: "URL updated successfully", url: updated });
});

export const deleteUrl = wrapAsync(async (req, res) => {
  const { id } = req.params;
  const { _id } = req.user;
  await deleteUrlById(id, _id);
  res.status(200).json({ message: "URL deleted successfully" });
});
