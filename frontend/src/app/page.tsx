import { Header } from "@/components/layout/header";

export default function HomePage() {
  return (
    <>
      <Header />
      <main className="mx-auto w-full max-w-[1920px] flex-1 px-6 py-10 md:px-10 xl:px-20">
        <h1 className="text-2xl font-semibold">Find your next stay</h1>
      </main>
    </>
  );
}
