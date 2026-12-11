import {
  Combine, Crop, FileDown, FileUser, Hash, ImageDown, Images, LayoutGrid, Lock, LockOpen, MapPinOff, PenLine, Printer,
  QrCode, RefreshCw, RotateCw, Scaling, ScanBarcode, Scissors, Shrink, Stamp, TextCursorInput, type LucideIcon,
} from "lucide-react";
import type { FileKind } from "../lib/files";

export type Category = "pdf" | "photo" | "create";

export const categoryColor = (c: Category) => (c === "pdf" ? "var(--tag-pdf)" : c === "photo" ? "var(--tag-photo)" : "var(--tag-more)");
export const categoryTag = (c: Category) => (c === "pdf" ? "pdf" : c === "photo" ? "photo" : "more") as "pdf" | "photo" | "more";

export type ToolMeta = {
  id: string;
  name: string;
  /** Short, plain-words description shown on cards. */
  blurb: string;
  category: Category;
  icon: LucideIcon;
  keywords: string[];
  accepts: FileKind[];
  multiple: boolean;
};

export const TOOLS: ToolMeta[] = [
  // ---------------------------------------------------------------- PDF
  { id: "pdf.merge", name: "Merge PDFs", blurb: "Join several PDFs into one file, in the order you choose.", category: "pdf", icon: Combine, keywords: ["combine", "join", "together", "append"], accepts: ["pdf"], multiple: true },
  { id: "pdf.split", name: "Split PDF", blurb: "Break a PDF into parts, single pages or pick out pages.", category: "pdf", icon: Scissors, keywords: ["separate", "extract", "pages", "cut"], accepts: ["pdf"], multiple: false },
  { id: "pdf.compress", name: "Compress PDF", blurb: "Make PDFs smaller for email and online forms.", category: "pdf", icon: FileDown, keywords: ["smaller", "reduce", "size", "shrink", "kb", "mb", "email"], accepts: ["pdf"], multiple: true },
  { id: "pdf.toImages", name: "PDF to images", blurb: "Save every page as a JPG or PNG picture.", category: "pdf", icon: ImageDown, keywords: ["jpg", "png", "picture", "convert", "export"], accepts: ["pdf"], multiple: false },
  { id: "pdf.fromImages", name: "Photos to PDF", blurb: "Turn photos or phone scans into a single PDF.", category: "pdf", icon: Images, keywords: ["scan", "jpg to pdf", "image to pdf", "convert"], accepts: ["image"], multiple: true },
  { id: "pdf.organize", name: "Organize pages", blurb: "Re-order, rotate, delete or duplicate pages visually.", category: "pdf", icon: LayoutGrid, keywords: ["reorder", "arrange", "delete pages", "remove", "move", "sort"], accepts: ["pdf"], multiple: false },
  { id: "pdf.rotate", name: "Rotate PDF", blurb: "Turn sideways or upside-down pages the right way up.", category: "pdf", icon: RotateCw, keywords: ["turn", "landscape", "portrait", "upside"], accepts: ["pdf"], multiple: true },
  { id: "pdf.protect", name: "Add password", blurb: "Lock a PDF so only people with the password can open it.", category: "pdf", icon: Lock, keywords: ["protect", "encrypt", "secure", "lock"], accepts: ["pdf"], multiple: true },
  { id: "pdf.unlock", name: "Remove password", blurb: "Remove the password from a PDF you know the password of.", category: "pdf", icon: LockOpen, keywords: ["unlock", "decrypt", "open", "password"], accepts: ["pdf"], multiple: true },
  { id: "pdf.watermark", name: "Watermark", blurb: "Stamp text like “COPY” or “CONFIDENTIAL” across pages.", category: "pdf", icon: Stamp, keywords: ["stamp", "draft", "confidential", "copy", "text"], accepts: ["pdf"], multiple: true },
  { id: "pdf.pageNumbers", name: "Page numbers", blurb: "Add “Page 1 of 10” style numbers to every page.", category: "pdf", icon: Hash, keywords: ["number", "paginate", "footer"], accepts: ["pdf"], multiple: true },
  { id: "pdf.sign", name: "Sign PDF", blurb: "Place a picture of your signature on the page.", category: "pdf", icon: PenLine, keywords: ["signature", "sign", "fill", "stamp", "initials"], accepts: ["pdf"], multiple: true },
  // ---------------------------------------------------------------- Photos
  { id: "photo.resize", name: "Resize photo", blurb: "Any size in px, mm, cm or inches — or under a file size like 50 KB.", category: "photo", icon: Scaling, keywords: ["size", "dimensions", "passport", "visa", "kb", "pixels", "exam", "form", "instagram", "crop"], accepts: ["image"], multiple: true },
  { id: "photo.compress", name: "Compress photos", blurb: "Make photos much smaller while they still look great.", category: "photo", icon: Shrink, keywords: ["smaller", "reduce", "kb", "mb", "optimize"], accepts: ["image"], multiple: true },
  { id: "photo.convert", name: "Convert photos", blurb: "iPhone HEIC, PNG, WebP, JPG — switch between formats.", category: "photo", icon: RefreshCw, keywords: ["heic", "jpg", "png", "webp", "format", "iphone"], accepts: ["image"], multiple: true },
  { id: "photo.edit", name: "Crop & rotate", blurb: "Straighten, flip and crop photos.", category: "photo", icon: Crop, keywords: ["crop", "rotate", "flip", "mirror", "trim"], accepts: ["image"], multiple: true },
  { id: "photo.printSheet", name: "Passport photo sheet", blurb: "Many passport photos on one 4×6 print, ready to cut.", category: "photo", icon: Printer, keywords: ["print", "passport", "sheet", "copies", "studio", "visa"], accepts: ["image"], multiple: false },
  { id: "photo.strip", name: "Remove location", blurb: "Remove GPS location and hidden details before sharing.", category: "photo", icon: MapPinOff, keywords: ["privacy", "gps", "exif", "metadata", "location"], accepts: ["image"], multiple: true },
  { id: "photo.rename", name: "Rename photos", blurb: "Give many photos tidy names like Goa_2026_001.", category: "photo", icon: TextCursorInput, keywords: ["batch", "rename", "names", "organize"], accepts: ["image"], multiple: true },
  // ---------------------------------------------------------------- Create
  { id: "create.qr", name: "QR code maker", blurb: "Wi-Fi, web links, contacts, UPI payments and more, as a picture or print sheet.", category: "create", icon: QrCode, keywords: ["qr", "wifi", "scan", "link", "upi", "vcard", "whatsapp", "barcode"], accepts: [], multiple: false },
  { id: "create.barcode", name: "Barcode maker", blurb: "Labels and stickers: Code 128, EAN, UPC, ISBN and more.", category: "create", icon: ScanBarcode, keywords: ["barcode", "label", "ean", "upc", "isbn", "code128", "sticker", "inventory"], accepts: [], multiple: false },
  { id: "create.resume", name: "Resume builder", blurb: "A clean, one-column resume that employers' software reads correctly. Checks your dates and wording.", category: "create", icon: FileUser, keywords: ["cv", "curriculum vitae", "job", "career", "biodata", "profile"], accepts: [], multiple: false },
];

export const toolById = (id: string) => TOOLS.find((t) => t.id === id);

export const CATEGORY_LABEL: Record<Category, string> = { pdf: "PDF tools", photo: "Photo tools", create: "Create" };

/** Tools that make sense for a set of dropped files (most useful first). */
export function suggestTools(kinds: FileKind[]): ToolMeta[] {
  const hasPdf = kinds.includes("pdf");
  const hasImg = kinds.includes("image");
  const many = kinds.length > 1;
  const order: string[] = [];
  if (hasPdf && !hasImg) order.push(...(many ? ["pdf.merge", "pdf.compress"] : ["pdf.compress", "pdf.split", "pdf.organize", "pdf.toImages"]), "pdf.watermark", "pdf.pageNumbers", "pdf.protect", "pdf.sign", "pdf.rotate");
  if (hasImg && !hasPdf) order.push("photo.resize", "pdf.fromImages", "photo.compress", "photo.convert", "photo.printSheet", "photo.edit", "photo.strip", "photo.rename");
  return [...new Set(order)].map((id) => toolById(id)!).filter(Boolean);
}
