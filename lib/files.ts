import fs from "fs/promises";
import path from "path";
import crypto from "crypto";

const FILE_STORAGE_DIR = process.env.FILE_STORAGE_DIR || path.join(process.cwd(), "data", "files");
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15MB

const ALLOWED_MIME_TYPES = [
  "application/pdf",
  "image/jpeg",
  "image/png",
  "image/webp",
];

interface UploadResult {
  success: boolean;
  relativePath?: string;
  fileName?: string;
  mimeType?: string;
  fileSize?: number;
  error?: string;
}

/**
 * Saves a file to the local disk under FILE_STORAGE_DIR/patient/{patientId}/{year}/{uuid}-{fileName}.
 * Returns the relative path to be stored in the database.
 */
export async function saveFileLocal(
  file: File,
  patientId: string
): Promise<UploadResult> {
  try {
    // 1. Validate MIME type
    if (!ALLOWED_MIME_TYPES.includes(file.type)) {
      return {
        success: false,
        error: "Invalid file type. Only PDF, JPEG, PNG, and WebP are allowed.",
      };
    }

    // 2. Validate file size
    if (file.size > MAX_FILE_SIZE) {
      return {
        success: false,
        error: "File size exceeds 15 MB limit.",
      };
    }

    // 3. Set up directory paths
    const year = new Date().getFullYear().toString();
    const relativeDir = path.join("patient", patientId, year);
    const absoluteDir = path.join(FILE_STORAGE_DIR, relativeDir);

    // Asynchronously create directory tree if missing
    await fs.mkdir(absoluteDir, { recursive: true });

    // 4. Create collision-safe safe name
    const fileUuid = crypto.randomUUID();
    const safeName = file.name.replace(/[^a-zA-Z0-9.-]/g, "_");
    const uniqueFileName = `${fileUuid}-${safeName}`;
    const relativePath = path.join(relativeDir, uniqueFileName);
    const absolutePath = path.join(FILE_STORAGE_DIR, relativePath);

    // 5. Convert and write bytes atomically via temp file
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);
    const tempPath = absolutePath + ".tmp";
    await fs.writeFile(tempPath, buffer);
    await fs.rename(tempPath, absolutePath);

    return {
      success: true,
      relativePath: relativePath.replace(/\\/g, "/"), // Force URL-safe slashes
      fileName: file.name,
      mimeType: file.type,
      fileSize: file.size,
    };
  } catch (err: any) {
    console.error("Local file save error:", err);
    return {
      success: false,
      error: err?.message || "Internal error saving file to disk.",
    };
  }
}

function validatePathSafety(relativePath: string): string {
  const absolutePath = path.resolve(FILE_STORAGE_DIR, relativePath);
  const normalizedBase = path.resolve(FILE_STORAGE_DIR);
  if (!absolutePath.startsWith(normalizedBase + path.sep) && absolutePath !== normalizedBase) {
    throw new Error("Invalid file path: path traversal detected");
  }
  return absolutePath;
}

/**
 * Deletes a file from the local disk using its relative database path.
 */
export async function deleteFileLocal(relativePath: string): Promise<boolean> {
  try {
    const absolutePath = validatePathSafety(relativePath);
    await fs.unlink(absolutePath);
    return true;
  } catch (err) {
    if ((err as NodeJS.ErrnoException).code === 'ENOENT') {
      return false;
    }
    console.error("Failed to delete local file from disk:", err);
    return false;
  }
}

/**
 * Resolves the absolute path on disk for a stored relative path.
 */
export function getAbsoluteFilePath(relativePath: string): string {
  return validatePathSafety(relativePath);
}
