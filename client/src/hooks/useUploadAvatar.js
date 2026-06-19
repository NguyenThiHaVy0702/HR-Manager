import { useState } from "react";
import { uploadAvatar } from "../services/upload.service.js";

/**
 * Encapsulates the avatar upload submit lifecycle.
 *
 * Returns:
 *  - submit(file): Promise<string|null>  — uploads and returns the URL, or null on error
 *  - uploading: boolean
 *  - error: string ("" when none)
 *  - reset(): clear error
 */
export default function useUploadAvatar() {
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState("");

  const submit = async (file) => {
    if (!file) return null;
    setError("");
    setUploading(true);
    try {
      const url = await uploadAvatar(file);
      return url;
    } catch (err) {
      setError(err?.message || "Upload failed");
      return null;
    } finally {
      setUploading(false);
    }
  };

  const reset = () => setError("");

  return { submit, uploading, error, reset };
}
