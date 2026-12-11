import Link from "next/link";

import { APP_NAME } from "@/config/site";

/** Our own mark: a rounded map pin with a house cut out of it, plus the wordmark. */
export function Logo() {
  return (
    <Link
      href="/"
      aria-label={`${APP_NAME} home`}
      className="flex items-center gap-1.5 text-rausch"
    >
      <svg viewBox="0 0 32 32" className="size-8" aria-hidden="true">
        <path
          fill="currentColor"
          fillRule="evenodd"
          d="M16 2C9.4 2 4.5 7 4.5 13.3c0 4.4 2.6 8.4 6.1 11.8 1.8 1.8 3.5 3.2 4.5 4a1.5 1.5 0 0 0 1.8 0c1-.8 2.7-2.2 4.5-4 3.5-3.4 6.1-7.4 6.1-11.8C27.5 7 22.6 2 16 2Zm0 6.2-6 5v6.3c0 .6.4 1 1 1h3.4v-4.2h3.2v4.2H21c.6 0 1-.4 1-1v-6.3l-6-5Z"
        />
      </svg>
      <span className="hidden text-[22px] font-extrabold tracking-tight md:inline">
        {APP_NAME.toLowerCase()}
      </span>
    </Link>
  );
}
