import { Header } from "@/components/layout/header";
import { RoomSkeleton } from "@/components/skeletons";

export default function Loading() {
  return (
    <>
      <Header />
      <RoomSkeleton />
    </>
  );
}
