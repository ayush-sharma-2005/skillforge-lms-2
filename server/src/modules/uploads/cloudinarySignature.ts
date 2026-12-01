import crypto from "crypto";

export const signUploadParams = (
  params: Record<string, string | number>,
  apiSecret: string
): string => {
  const toSign = Object.keys(params)
    .sort()
    .map((key) => `${key}=${params[key]}`)
    .join("&");

  return crypto.createHash("sha1").update(toSign + apiSecret).digest("hex");
};