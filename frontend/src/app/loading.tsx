import { Header } from "@/components/layout/header";
import { CardGridSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      {/* Looks like the real header but takes no input: anything typed here would be lost when the page arrives. */}
      <div inert>
        <Header mode="expanded" />
      </div>
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-6 pt-8 md:px-10 xl:px-20">
        <CardGridSkeleton />
      </main>
    </>
  );
}
