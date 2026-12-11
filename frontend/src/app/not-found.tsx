import Link from "next/link";

import { Header } from "@/components/layout/header";

export default function NotFound() {
  return (
    <>
      <Header />
      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col items-start px-6 py-24">
        <h1 className="text-[40px] font-bold">Oops!</h1>
        <p className="mt-2 text-2xl">
          We can&apos;t seem to find the page you&apos;re looking for.
        </p>
        <Link href="/" className="mt-8 rounded-lg bg-ink px-6 py-3 font-semibold text-white">
          Go home
        </Link>
      </main>
    </>
  );
}
