import cloudinary from "../config/cloudinary.config.js";

/**
 * Uploads an in-memory buffer to Cloudinary as an image.
 * @param {Buffer} buffer - the file bytes
 * @param {string} mimetype - e.g. "image/png"
 * @returns {Promise<string>} the secure URL
 */
export function uploadAvatarBuffer(buffer, mimetype) {
  return new Promise((resolve, reject) => {
    if (!buffer || !buffer.length) {
      reject(new Error("Empty file buffer"));
      return;
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "hr-manager/profile",
        resource_type: "image",
      },
      (err, result) => {
        if (err) {
          reject(err);
          return;
        }
        if (!result?.secure_url) {
          reject(new Error("Cloudinary returned no URL"));
          return;
        }
        resolve(result.secure_url);
      },
    );

    stream.end(buffer);
  });
}

/**
 * Uploads an in-memory buffer to Cloudinary as a raw asset (PDF, DOCX, etc.).
 * @param {Buffer} buffer - the file bytes
 * @param {string} folder - cloudinary folder, e.g. "hr-manager/cv"
 * @param {string} publicId - desired public_id (no extension)
 * @returns {Promise<{secureUrl: string, publicId: string}>}
 */
export function uploadRawBuffer(buffer, folder, publicId) {
  return new Promise((resolve, reject) => {
    if (!buffer?.length) {
      reject(new Error("Empty file buffer"));
      return;
    }

    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "raw",
        public_id: publicId,
        type: "upload",
        use_filename: false,
        unique_filename: false,
      },
      (err, result) => {
        if (err) {
          reject(err);
          return;
        }
        if (!result?.secure_url) {
          reject(new Error("Cloudinary returned no URL"));
          return;
        }
        resolve({ secureUrl: result.secure_url, publicId: result.public_id });
      },
    );

    stream.end(buffer);
  });
}

/**
 * Best-effort destroy of a raw Cloudinary asset by public_id.
 * Logs and resolves on failure (caller should not abort their flow).
 */
export async function destroyRawAsset(publicId) {
  if (!publicId) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: "raw", invalidate: true });
  } catch (err) {
    console.warn("[Cloudinary] destroyRawAsset failed:", err?.message);
  }
}
