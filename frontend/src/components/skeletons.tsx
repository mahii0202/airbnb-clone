// Grey placeholder shapes shown while a page's data loads.

const block = "animate-pulse rounded-xl bg-wash";

export function CardGridSkeleton({ count = 10 }: { count?: number }) {
  return (
    <div className="grid grid-cols-1 gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className={`${block} aspect-[20/19]`} />
          <div className={`${block} mt-3 h-4 w-3/4`} />
          <div className={`${block} mt-2 h-4 w-1/2`} />
        </div>
      ))}
    </div>
  );
}

export function RoomSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1120px] px-6 pt-6 md:px-10 xl:px-0">
      <div className={`${block} mb-6 h-8 w-2/3`} />
      <div className={`${block} h-[300px] md:h-[min(560px,45vw)]`} />
      <div className="mt-8 grid gap-16 md:grid-cols-[1fr_372px]">
        <div className="space-y-3">
          <div className={`${block} h-6 w-1/2`} />
          <div className={`${block} h-4 w-1/3`} />
          <div className={`${block} mt-8 h-24`} />
        </div>
        <div className={`${block} hidden h-80 md:block`} />
      </div>
    </div>
  );
}

export function ListSkeleton() {
  return (
    <div className="mx-auto w-full max-w-[1280px] space-y-4 px-6 py-10 md:px-10">
      <div className={`${block} h-9 w-60`} />
      {Array.from({ length: 4 }, (_, i) => (
        <div key={i} className={`${block} h-20`} />
      ))}
    </div>
  );
}
