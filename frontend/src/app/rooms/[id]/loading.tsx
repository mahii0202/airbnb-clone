import { Header } from "@/components/layout/header";
import { RoomSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      {/* Looks like the real header but takes no input: anything typed here would be lost when the page arrives. */}
      <div inert>
        <Header />
      </div>
      <RoomSkeleton />
    </>
  );
}
