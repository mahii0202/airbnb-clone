import { errorMessage } from "@/lib/api/client";

const MAX_EDGE = 2048; // px on the longer side: sharp on large screens, small to upload
const QUALITY = 0.85;

/** Shrink a photo in the browser and re-encode it as WebP (JPEG where WebP isn't supported). */
async function shrink(file: File): Promise<Blob> {
  const bitmap = await createImageBitmap(file);
  const scale = Math.min(1, MAX_EDGE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bitmap.width * scale);
  canvas.height = Math.round(bitmap.height * scale);
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const encode = (type: string) =>
    new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, type, QUALITY));
  const webp = await encode("image/webp");
  const blob = webp?.type === "image/webp" ? webp : await encode("image/jpeg");
  if (!blob) throw new Error("Couldn't read this photo.");
  return blob;
}

/** Upload one photo; resolves to the URL to store on the listing. */
export async function uploadPhoto(file: File): Promise<string> {
  const blob = await shrink(file);
  const body = new FormData();
  body.append("file", blob, file.name);
  // Plain fetch: the generated client doesn't serialise multipart bodies.
  const res = await fetch("/api/v1/uploads", { method: "POST", body });
  const data = await res.json().catch(() => undefined);
  if (!res.ok) throw new Error(errorMessage(data, "Upload failed. Please try again."));
  return (data as { url: string }).url;
}
