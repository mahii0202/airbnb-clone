import { ChevronLeft, ChevronRight } from "lucide-react";
import Link from "next/link";

import { cn } from "@/lib/utils";

/** Pages to show: first, last, and the current page with one neighbour each side. */
function pageList(page: number, pages: number): (number | "gap")[] {
  const wanted = new Set([1, pages, page - 1, page, page + 1].filter((p) => p >= 1 && p <= pages));
  const sorted = [...wanted].sort((a, b) => a - b);
  const out: (number | "gap")[] = [];
  sorted.forEach((p, i) => {
    if (i > 0 && p - sorted[i - 1] > 1) out.push("gap");
    out.push(p);
  });
  return out;
}

export function Pagination({
  page,
  pages,
  hrefFor,
}: {
  page: number;
  pages: number;
  hrefFor: (page: number) => string;
}) {
  if (pages <= 1) return null;
  const circle = "flex size-8 items-center justify-center rounded-full text-sm";

  return (
    <nav aria-label="Pages" className="mt-12 flex items-center justify-center gap-2">
      {page > 1 ? (
        <Link
          href={hrefFor(page - 1)}
          aria-label="Previous page"
          className={cn(circle, "hover:bg-wash")}
        >
          <ChevronLeft className="size-4" />
        </Link>
      ) : (
        <span className={cn(circle, "text-line")}>
          <ChevronLeft className="size-4" />
        </span>
      )}
      {pageList(page, pages).map((p, i) =>
        p === "gap" ? (
          <span key={`gap-${i}`} className="px-1">
            …
          </span>
        ) : (
          <Link
            key={p}
            href={hrefFor(p)}
            aria-current={p === page ? "page" : undefined}
            className={cn(circle, p === page ? "bg-ink font-semibold text-white" : "hover:bg-wash")}
          >
            {p}
          </Link>
        ),
      )}
      {page < pages ? (
        <Link
          href={hrefFor(page + 1)}
          aria-label="Next page"
          className={cn(circle, "hover:bg-wash")}
        >
          <ChevronRight className="size-4" />
        </Link>
      ) : (
        <span className={cn(circle, "text-line")}>
          <ChevronRight className="size-4" />
        </span>
      )}
    </nav>
  );
}
