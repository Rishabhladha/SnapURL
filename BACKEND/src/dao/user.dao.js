import User from "../models/user.model.js";
import UrlModel from "../models/short_url.model.js";
import Click from "../models/click.model.js";
import bcrypt from "bcryptjs";
import { delCache } from "../config/redis.js";

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

export const findUserByEmail = async (email) => {
  return await User.findOne({ email });
};

export const findUserByEmailByPassword = async (email) => {
  return await User.findOne({ email }).select("+password");
};

export const findUserByEmailWithOtp = async (email) => {
  return await User.findOne({ email }).select("+password +otp +otpExpiry");
};

export const findUserById = async (id) => {
  return await User.findById(id);
};

export const findUserByIdWithPassword = async (id) => {
  return await User.findById(id).select("+password");
};

export const createUser = async (name, email, password) => {
  const newUser = new User({ name, email, password });
  await newUser.save();
  return newUser;
};

export const getUserUrlsPaginated = async (
  id,
  page = 1,
  limit = 10,
  search = "",
  sort = "newest"
) => {
  const skip = (page - 1) * limit;
  const baseQuery = { user: id };
  const trimmedSearch = typeof search === "string" ? search.trim() : "";

  const listQuery = { ...baseQuery };
  if (trimmedSearch) {
    const regex = new RegExp(escapeRegex(trimmedSearch), "i");
    listQuery.$or = [{ full_url: regex }, { short_url: regex }];
  }

  const sortOrder = sort === "clicks" ? { clicks: -1, createdAt: -1 } : { createdAt: -1 };

  const [urls, total, allStats, topLink] = await Promise.all([
    UrlModel.find(listQuery).sort(sortOrder).skip(skip).limit(limit),
    UrlModel.countDocuments(listQuery),
    UrlModel.aggregate([
      { $match: baseQuery },
      {
        $group: {
          _id: null,
          totalLinks: { $sum: 1 },
          totalClicks: { $sum: "$clicks" },
        },
      },
    ]),
    UrlModel.findOne(baseQuery)
      .sort({ clicks: -1, createdAt: -1 })
      .select("_id short_url full_url clicks")
      .lean(),
  ]);

  const totalLinks = allStats[0]?.totalLinks ?? 0;
  const totalClicks = allStats[0]?.totalClicks ?? 0;

  return {
    urls,
    total,
    totalLinks,
    totalClicks,
    topLink: topLink || null,
    page,
    limit,
    hasMore: skip + urls.length < total,
  };
};

export const updateUserName = async (id, name) => {
  return await User.findByIdAndUpdate(id, { name }, { new: true });
};

export const changeUserPassword = async (id, newPassword) => {
  const hashed = await bcrypt.hash(newPassword, 10);
  return await User.findByIdAndUpdate(id, { password: hashed }, { new: true });
};

export const deleteUserById = async (id) => {
  return await User.findByIdAndDelete(id);
};

export const deleteAllUserUrls = async (userId) => {
  const userUrls = await UrlModel.find({ user: userId }).select("_id short_url").lean();
  const urlIds = userUrls.map((u) => u._id);

  if (urlIds.length > 0) {
    await Promise.all([
      Click.deleteMany({ shortUrl: { $in: urlIds } }),
      ...userUrls.map((u) => delCache(`url:${u.short_url}`)),
      ...userUrls.map((u) => delCache(`analytics:${u._id}`)),
    ]);
  }

  return await UrlModel.deleteMany({ user: userId });
};

export const saveOtp = async (email, otp, expiry) => {
  return await User.findOneAndUpdate(
    { email },
    { otp, otpExpiry: expiry },
    { new: true }
  );
};

export const clearOtp = async (email) => {
  return await User.findOneAndUpdate(
    { email },
    { $unset: { otp: 1, otpExpiry: 1 } },
    { new: true }
  );
};
