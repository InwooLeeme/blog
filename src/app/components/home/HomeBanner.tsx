import type { PostItem } from "@/lib/posts";
import { siteConfig } from "@/lib/site";
import { buildStarAtlas } from "@/lib/star-atlas";
import { renderStarAtlasSvg } from "@/lib/star-atlas-svg";
import { getCoverHue } from "@/lib/post-cover";
import type { SkyData } from "@/lib/living-sky";
import Tr from "../Tr";
import LivingSky from "./LivingSky";

export default function HomeBanner({ posts }: { posts: PostItem[] }) {
  const atlas = buildStarAtlas(posts);
  const names = atlas.constellations.map((c) => c.name);
  const sky: SkyData = {
    stars: atlas.stars.map((s) => [s.x, s.y, s.bright ? 1 : 0, s.series ? names.indexOf(s.series) : -1]),
    series: names.map((name) => ({ name, hue: getCoverHue({ series: name }) })),
  };
  return (
    <section className="star-atlas home-banner">
      <LivingSky data={sky} />
      <div className="relative" dangerouslySetInnerHTML={{ __html: renderStarAtlasSvg(atlas) }} />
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
