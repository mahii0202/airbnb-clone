import { Tag } from "lucide-react";
import Link from "next/link";

import { FeesPill } from "@/components/home/fees-pill";
import { ListingRow } from "@/components/home/listing-row";
import { Header } from "@/components/layout/header";
import { FilterBar } from "@/components/search/filters";
import { Pagination } from "@/components/search/pagination";
import { ResultsGrid } from "@/components/search/results-grid";
import { serverApi } from "@/lib/api/server";
import { nextWeekend } from "@/lib/dates";
import {
  apiQuery,
  isSearching,
  parseSearch,
  stayQuery,
  toQuery,
  type SearchState,
} from "@/lib/search";

const PAGE_SIZE = 20;
const ROW_TITLES = [
  (city: string) => `Available in ${city} this weekend`,
  (city: string) => `Popular homes in ${city}`,
  (city: string) => `Stay in ${city}`,
];

/** No search yet: rows of homes per destination, priced for the coming weekend. */
async function HomeRows() {
  const api = await serverApi();
  const weekend = nextWeekend();
  const { data: destinations } = await api.GET("/api/v1/destinations");

  // One row per Indian state or foreign country, biggest first, so rows have enough homes.
  const areas = new Map<string, number>();
  for (const d of destinations ?? []) {
    const area = d.country === "India" ? d.region : d.country;
    areas.set(area, (areas.get(area) ?? 0) + d.listing_count);
  }
  const top = [...areas.entries()]
    .sort((a, b) => b[1] - a[1])
    .slice(0, 8)
    .map(([area]) => area);

  const rows = await Promise.all(
    top.map(async (area) => {
      const { data } = await api.GET("/api/v1/listings", {
        params: { query: { location: area, ...weekend, adults: 1, page_size: 12 } },
      });
      return { city: area, listings: data?.items ?? [] };
    }),
  );

  const stay = stayQuery({ ...weekend, adults: 1 });
  return (
    <main className="mx-auto w-full max-w-[1920px] flex-1 px-6 pt-8 pb-24 md:px-10 xl:px-20">
      {rows
        .filter((row) => row.listings.length > 0)
        .map((row, i) => (
          <ListingRow
            key={row.city}
            title={ROW_TITLES[i % ROW_TITLES.length](row.city)}
            href={`/?${toQuery({ location: row.city, ...weekend, adults: 1 })}`}
            stay={stay}
            listings={row.listings}
          />
        ))}
      <FeesPill />
    </main>
  );
}

async function SearchResults({ search }: { search: SearchState }) {
  const api = await serverApi();
  const [{ data, error }, { data: amenities }] = await Promise.all([
    api.GET("/api/v1/listings", { params: { query: apiQuery(search, PAGE_SIZE) } }),
    api.GET("/api/v1/amenities"),
  ]);
  const total = data?.total ?? 0;
  const pages = Math.ceil(total / PAGE_SIZE);
  const where = search.location ? ` in ${search.location}` : "";
  const heading =
    total === 0
      ? "No exact matches"
      : `${total > 1000 ? "Over 1,000" : total} home${total === 1 ? "" : "s"}${where}`;

  return (
    <main className="mx-auto w-full max-w-[1920px] flex-1 px-6 pt-6 pb-16 md:px-10 xl:px-20">
      <FilterBar amenities={amenities ?? []} />
      <div className="mt-6 mb-6 flex items-center justify-between gap-4">
        <h1 className="text-[22px] font-semibold">{heading}</h1>
        <p className="hidden items-center gap-2 text-base font-semibold sm:flex">
          <Tag className="size-5 -rotate-12 fill-rausch text-rausch" /> Prices include all fees
        </p>
      </div>
      {error ? (
        <p className="text-grey">
          {(error as { error?: { message?: string } }).error?.message ?? "Search failed."}
        </p>
      ) : total === 0 ? (
        <div className="py-10">
          <p className="mb-6 text-base text-grey">
            Try changing or removing some of your filters or adjusting your search area.
          </p>
          <Link
            href="/"
            className="rounded-lg border border-ink px-6 py-3 font-semibold hover:bg-wash"
          >
            Remove all filters
          </Link>
        </div>
      ) : (
        <ResultsGrid
          listings={data!.items}
          stay={stayQuery(search)}
          checkIn={search.check_in}
          checkOut={search.check_out}
        />
      )}
      <Pagination
        page={search.page}
        pages={pages}
        hrefFor={(page) => `/?${toQuery({ ...search, page })}`}
      />
    </main>
  );
}

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const search = parseSearch(await searchParams);
  return (
    <>
      <Header mode="expanded" />
      {isSearching(search) ? <SearchResults search={search} /> : <HomeRows />}
    </>
  );
}
