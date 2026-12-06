import clsx from "clsx";
import { FileText, Image as ImageIcon, Lock } from "lucide-react";
import { useEffect, useState } from "react";
import { call, fileUrl, isDesktop } from "../lib/api";
import { webviewCanShow, type FileItem } from "../lib/files";
import { pageThumb } from "../lib/pdfjs";

export function Thumb({ item, size = 48, page = 1, className }: { item: FileItem; size?: number; page?: number; className?: string }) {
  const [src, setSrc] = useState<string | null>(null);
  const locked = item.encrypted && !item.password;

  useEffect(() => {
    let alive = true;
    setSrc(null);
    if (item.error || locked) return;
    if (item.kind === "image") {
      if (webviewCanShow(item.path) || !isDesktop) setSrc(fileUrl(item.path));
      else
        call<ArrayBuffer>("thumbnail", { path: item.path, max: 300 })
          .then((buf) => alive && setSrc(URL.createObjectURL(new Blob([buf], { type: "image/jpeg" }))))
          .catch(() => {});
    } else if (item.kind === "pdf" && isDesktop) {
      pageThumb(item.path, page, Math.max(120, size * 2), item.password)
        .then((s) => alive && setSrc(s))
        .catch(() => {});
    }
    return () => {
      alive = false;
    };
  }, [item.path, item.password, item.kind, page, size, locked, item.error]);

  return (
    <div
      className={clsx("relative flex shrink-0 items-center justify-center overflow-hidden rounded-lg border border-line bg-bg", className)}
      style={{ width: size, height: size }}
    >
      {src ? (
        <img src={src} alt="" className={clsx("h-full w-full", item.kind === "pdf" ? "object-contain bg-white" : "object-cover")} draggable={false} />
      ) : item.kind === "pdf" ? (
        <FileText size={size * 0.42} className="text-tag-pdf" />
      ) : (
        <ImageIcon size={size * 0.42} className="text-tag-photo" />
      )}
      {locked && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/40">
          <Lock size={size * 0.36} className="text-white" />
        </div>
      )}
    </div>
  );
}
