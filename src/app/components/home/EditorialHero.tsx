import Link from "next/link";
import Tr from "../Tr";

const focusRing =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-4 focus-visible:ring-offset-background";

export default function EditorialHero() {
  return (
    <section className="bg-background">
      <div className="mx-auto max-w-6xl border-b px-4 pb-10 pt-14 sm:px-6 sm:pb-12 sm:pt-20 lg:px-8 lg:pb-14 lg:pt-24">
        <div className="max-w-2xl">
          <h1 className="font-display text-[clamp(2rem,4.6vw,3.5rem)] font-semibold leading-[1.22] tracking-[-0.04em] text-foreground [word-break:keep-all]">
            <Tr id="landing.heroLead" />
            <br />
            <Tr id="landing.heroEnd" />
          </h1>
          <p className="mt-6 max-w-md text-sm leading-7 text-muted-foreground sm:text-base">
            <Tr id="landing.heroDescription" />
          </p>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
            <Link
              href="/blog"
              className={`inline-flex min-h-11 items-center rounded-sm bg-foreground px-4 text-sm font-semibold text-background transition-opacity hover:opacity-85 ${focusRing}`}
            >
              <Tr id="landing.blogCta" />
            </Link>
            <Link
              href="/notes"
              className={`inline-flex min-h-11 items-center border-b border-foreground/30 text-sm font-medium text-foreground transition-colors hover:border-foreground focus-visible:rounded-sm ${focusRing}`}
            >
              <Tr id="landing.notesCta" />
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
