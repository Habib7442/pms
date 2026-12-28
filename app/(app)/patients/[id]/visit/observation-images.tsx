"use client";

import { useCallback, useEffect, useState } from "react";
import { ImagePlus, X } from "lucide-react";
import { toast } from "sonner";
import { deletePatientFile, uploadPatientFile } from "@/actions/patients";

// Four images is the most that fits beside the findings on a single A4 prescription
const MAX_IMAGES = 4;
const MAX_FILE_SIZE = 15 * 1024 * 1024; // 15 MB
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];

interface PendingImage {
  id: string;
  file: File;
  url: string;
}

export interface SavedImage {
  id: string;
  file_name: string;
  canDelete: boolean;
}

/**
 * Collects images pasted anywhere on the visit form. Nothing is uploaded or deleted until
 * saveImages() runs, so cancelling the form leaves the record untouched.
 */
export function useObservationImages(patientId: string, savedImages: SavedImage[], disabled: boolean) {
  const [pending, setPending] = useState<PendingImage[]>([]);
  const [removedIds, setRemovedIds] = useState<string[]>([]);

  const existing = savedImages.filter((image) => !removedIds.includes(image.id));
  const remainingSlots = MAX_IMAGES - existing.length - pending.length;

  useEffect(() => {
    const handlePaste = (e: ClipboardEvent) => {
      const files = Array.from(e.clipboardData?.files ?? []);
      // Text copied from Word or Excel also carries a picture of itself: let it paste as text
      if (files.length === 0 || e.clipboardData?.types.includes("text/plain")) return;

      e.preventDefault();
      if (disabled) return;

      const valid = files.filter((file) => IMAGE_TYPES.includes(file.type) && file.size <= MAX_FILE_SIZE);
      if (valid.length < files.length) {
        toast.error("Only JPEG, PNG or WebP images up to 15 MB can be pasted.");
      }
      if (valid.length > remainingSlots) {
        toast.error(`A visit can have up to ${MAX_IMAGES} images.`);
      }

      const added = valid.slice(0, Math.max(remainingSlots, 0)).map((file) => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
        const extension = file.type.split("/")[1];
        return {
          id,
          file: new File([file], `observation-${id}.${extension}`, { type: file.type }),
          url: URL.createObjectURL(file),
        };
      });
      if (added.length > 0) setPending((prev) => [...prev, ...added]);
    };

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [disabled, remainingSlots]);

  const removePending = useCallback((image: PendingImage) => {
    URL.revokeObjectURL(image.url);
    setPending((prev) => prev.filter((p) => p.id !== image.id));
  }, []);

  const removeExisting = useCallback((id: string) => {
    setRemovedIds((prev) => [...prev, id]);
  }, []);

  /** Applies changes after the visit is saved. Returns an error message, or null on success. */
  const saveImages = async (visitId: string): Promise<string | null> => {
    // Skip images already deleted by an earlier, partly failed attempt
    for (const id of removedIds.filter((r) => savedImages.some((image) => image.id === r))) {
      const result = await deletePatientFile(id);
      if (!result.success) return result.error ?? "Failed to remove an image.";
    }
    for (const image of pending) {
      const formData = new FormData();
      formData.append("file", image.file);
      formData.append("category", "observation");
      formData.append("visitId", visitId);
      const result = await uploadPatientFile(patientId, formData);
      if (!result.success) return result.error ?? "Failed to upload an image.";
      // Drop each image once stored so that a retry does not upload it twice
      removePending(image);
    }
    return null;
  };

  return { pending, existing, removePending, removeExisting, saveImages };
}

type ObservationImagesProps = Omit<ReturnType<typeof useObservationImages>, "saveImages"> & {
  disabled: boolean;
};

export function ObservationImages({
  pending,
  existing,
  removePending,
  removeExisting,
  disabled,
}: ObservationImagesProps) {
  const images = [
    ...existing.map((image) => ({
      id: image.id,
      src: `/api/files/${image.id}`,
      onRemove: image.canDelete ? () => removeExisting(image.id) : null,
    })),
    ...pending.map((image) => ({
      id: image.id,
      src: image.url,
      onRemove: () => removePending(image),
    })),
  ];

  return (
    <div>
      <span className="block text-xs font-bold text-[#64748B] mb-1.5 font-sans">
        Observation Images ({images.length}/{MAX_IMAGES})
      </span>
      <div className="border border-dashed border-input rounded-xl p-4 space-y-3">
        {images.length > 0 && (
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
            {images.map((image, index) => (
              <div key={image.id} className="relative h-24 bg-slate-50 border border-[#E2E8F0] rounded-lg overflow-hidden">
                <img
                  src={image.src}
                  alt={`Observation image ${index + 1}`}
                  className="h-full w-full object-contain"
                />
                {image.onRemove && (
                  <button
                    type="button"
                    onClick={image.onRemove}
                    disabled={disabled}
                    aria-label={`Remove observation image ${index + 1}`}
                    className="absolute top-1 right-1 p-1 rounded-md bg-white border border-[#E2E8F0] text-[#64748B] hover:text-red-500 cursor-pointer disabled:opacity-50"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
              </div>
            ))}
          </div>
        )}
        <p className="flex items-center gap-2 text-xs text-[#64748B]">
          <ImagePlus className="h-4 w-4 text-primary flex-shrink-0" />
          <span>Copy an image, then press Ctrl+V anywhere on this page. Images print on the left side of the Rx.</span>
        </p>
      </div>
    </div>
  );
}
