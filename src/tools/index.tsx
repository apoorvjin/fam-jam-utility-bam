import type { ComponentType } from "react";
import PdfCompress from "./pdf/Compress";
import FromImages from "./pdf/FromImages";
import Merge from "./pdf/Merge";
import Organize from "./pdf/Organize";
import PageNumbers from "./pdf/PageNumbers";
import Protect from "./pdf/Protect";
import Rotate from "./pdf/Rotate";
import Sign from "./pdf/Sign";
import Split from "./pdf/Split";
import ToImages from "./pdf/ToImages";
import Unlock from "./pdf/Unlock";
import Watermark from "./pdf/Watermark";
import PhotoCompress from "./photo/Compress";
import Barcode from "./create/Barcode";
import Resume from "./create/Resume";
import Qr from "./create/Qr";
import Convert from "./photo/Convert";
import Edit from "./photo/Edit";
import PrintSheet from "./photo/PrintSheet";
import Rename from "./photo/Rename";
import Resize from "./photo/Resize";
import Strip from "./photo/Strip";

export const TOOL_COMPONENTS: Record<string, ComponentType<{ presetId?: string }>> = {
  "pdf.merge": Merge,
  "pdf.split": Split,
  "pdf.compress": PdfCompress,
  "pdf.toImages": ToImages,
  "pdf.fromImages": FromImages,
  "pdf.organize": Organize,
  "pdf.rotate": Rotate,
  "pdf.protect": Protect,
  "pdf.unlock": Unlock,
  "pdf.watermark": Watermark,
  "pdf.pageNumbers": PageNumbers,
  "pdf.sign": Sign,
  "photo.resize": Resize,
  "photo.compress": PhotoCompress,
  "photo.convert": Convert,
  "photo.edit": Edit,
  "photo.printSheet": PrintSheet,
  "photo.strip": Strip,
  "photo.rename": Rename,
  "create.qr": Qr,
  "create.barcode": Barcode,
  "create.resume": Resume,
};
