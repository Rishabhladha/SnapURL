import mongoose from "mongoose";

const clickSchema = new mongoose.Schema({
  shortUrl: {
    type: mongoose.Schema.Types.ObjectId,
    ref: "shortUrl",
    required: true,
  },
  ipAddress: {
    type: String,
  },
  country: {
    type: String,
    default: "Unknown",
  },
  city: {
    type: String,
    default: "Unknown",
  },
  browser: {
    type: String,
    default: "Unknown",
  },
  os: {
    type: String,
    default: "Unknown",
  },
  timestamp: {
    type: Date,
    default: Date.now,
  },
});

// Compound indexes for fast analytics aggregations, recent clicks, and unique IP counts
clickSchema.index({ shortUrl: 1, timestamp: -1 });
clickSchema.index({ shortUrl: 1, ipAddress: 1 });

const Click = mongoose.model("Click", clickSchema);

export default Click;
