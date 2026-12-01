import type { Response } from "express";

import { asyncHandler } from "../../utils/asyncHandler";
import { ApiError } from "../../utils/ApiError";
import { signUploadParams } from "./cloudinarySignature";

const VIDEO_FOLDER = "skillforge/lesson-videos";

/**
 * Gives the browser a short-lived, signed permission to upload ONE video
 * straight to Cloudinary. The API secret never leaves the server.
 */
export const getVideoUploadSignature = asyncHandler(async (_req, res: Response) => {
  const cloudName = process.env.CLOUDINARY_CLOUD_NAME;
  const apiKey = process.env.CLOUDINARY_API_KEY;
  const apiSecret = process.env.CLOUDINARY_API_SECRET;

  if (!cloudName || !apiKey || !apiSecret) {
    throw new ApiError(
      503,
      "Video upload is not set up on the server yet. Paste a video link instead, or add the Cloudinary keys to server/.env."
    );
  }

  const timestamp = Math.floor(Date.now() / 1000);
  const signature = signUploadParams({ folder: VIDEO_FOLDER, timestamp }, apiSecret);

  res.status(200).json({
    success: true,
    data: {
      cloudName,
      apiKey,
      timestamp,
      folder: VIDEO_FOLDER,
      signature,
      uploadUrl: `https://api.cloudinary.com/v1_1/${cloudName}/video/upload`,
    },
  });
});