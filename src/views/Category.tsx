import { ToolCard } from "../components/ToolCard";
import { CATEGORY_LABEL, TOOLS, type Category as Cat } from "../tools/registry";

const INTRO: Record<Cat, string> = {
  pdf: "Merge, split, shrink and protect PDFs — bills, school forms, tax papers, tickets.",
  photo: "Resize photos for any form or website, make passport photo sheets, convert iPhone photos and more.",
  create: "Make QR codes, barcodes and labels, and build a resume, with nothing sent anywhere.",
};

export default function Category({ category }: { category: Cat }) {
  return (
    <div className="h-full overflow-y-auto">
      <div className="mx-auto max-w-5xl px-10 pb-16 pt-9">
        <h1 className="text-[34px] font-bold tracking-tight">{CATEGORY_LABEL[category]}</h1>
        <p className="mt-1 text-[15px] text-muted">{INTRO[category]}</p>
        <div className="mt-8 grid grid-cols-2 gap-3 lg:grid-cols-3 xl:grid-cols-4">
          {TOOLS.filter((t) => t.category === category).map((t) => (
            <ToolCard key={t.id} tool={t} />
          ))}
        </div>
      </div>
    </div>
  );
}
