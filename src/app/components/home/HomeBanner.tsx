import type { PostItem } from "@/lib/posts";
import { siteConfig } from "@/lib/site";
import { buildStarAtlas } from "@/lib/star-atlas";
import { renderStarAtlasSvg } from "@/lib/star-atlas-svg";
import Tr from "../Tr";

export default function HomeBanner({ posts }: { posts: PostItem[] }) {
  const atlas = buildStarAtlas(posts);
  return (
    <section className="star-atlas home-banner">
      <div dangerouslySetInnerHTML={{ __html: renderStarAtlasSvg(atlas) }} />
      <div className="home-banner__veil" aria-hidden="true" />
      <div className="pointer-events-none absolute inset-0 mx-auto flex max-w-6xl flex-col justify-center px-4 sm:px-6 lg:px-8">
        <h1 className="text-4xl font-bold tracking-tight sm:text-5xl">{siteConfig.name}</h1>
        <p className="mt-4 text-lg font-medium sm:text-xl"><Tr id="about.heroTitle" /></p>
        <p className="atlas-muted mt-2 max-w-md text-sm leading-6 [word-break:keep-all]"><Tr id="landing.heroDescription" /></p>
        <p className="sr-only"><Tr id="landing.atlasSummary" params={{ n: atlas.stars.length }} /></p>
      </div>
    </section>
  );
}
