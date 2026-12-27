import { readFileBytes } from "../api";
import { ext } from "../format";

/** Any picture the app can open, iPhone photos included. */
export async function openPicture(path: string): Promise<ImageBitmap> {
  const data = await readFileBytes(path);
  let blob = new Blob([data as BlobPart]);
  if (["heic", "heif"].includes(ext(path))) {
    const { heicTo } = await import("heic-to/csp");
    blob = await heicTo({ blob, type: "image/jpeg", quality: 0.95 });
  }
  return createImageBitmap(blob).catch(() => {
    throw new Error("That picture could not be opened. Try a JPG or PNG.");
  });
}

/** A picture from disk → a small portrait JPEG (4:5, 300×375) as a data URL, cropped from the middle. */
export async function loadPhoto(path: string): Promise<string> {
  const bmp = await openPicture(path);
  const W = 300;
  const H = 375;
  const want = W / H;
  let sw = bmp.width;
  let sh = bmp.height;
  if (sw / sh > want) sw = sh * want;
  else sh = sw / want;
  const canvas = document.createElement("canvas");
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#fff";
  ctx.fillRect(0, 0, W, H);
  ctx.imageSmoothingQuality = "high";
  ctx.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, W, H);
  return canvas.toDataURL("image/jpeg", 0.85);
}
