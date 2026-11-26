import assert from "node:assert/strict";
import { signUploadParams } from "../src/modules/uploads/cloudinarySignature";

// Example from Cloudinary's own documentation for signed uploads.
const docExample = signUploadParams(
  {
    timestamp: 1315060510,
    public_id: "sample_image",
    eager: "w_400,h_300,c_pad|w_260,h_200,c_crop",
  },
  "abcd"
);
assert.equal(docExample, "bfd09f95f331f558cbd1320e67aa8d488770583e");

// The order the keys are given in must not matter (they are sorted before signing).
assert.equal(
  signUploadParams({ timestamp: 1, folder: "a" }, "secret"),
  signUploadParams({ folder: "a", timestamp: 1 }, "secret")
);

// A different secret must give a different signature.
assert.notEqual(
  signUploadParams({ timestamp: 1 }, "secret-one"),
  signUploadParams({ timestamp: 1 }, "secret-two")
);

console.log("uploadSignature: 3 checks passed");