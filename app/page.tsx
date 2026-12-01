import type { Metadata } from "next";
import { getContentRepository } from "@/content/repository";
import { buildMetadata } from "@/lib/seo";
import { AmbientBackground } from "@/components/home/AmbientBackground";
import { HomeSmoothScroll } from "@/components/home/HomeSmoothScroll";
import { ScrollJourneyLine } from "@/components/home/ScrollJourneyLine";
import { CinematicHero } from "@/components/home/CinematicHero";
import { ManifestoReveal } from "@/components/home/ManifestoReveal";
import { JourneySteps } from "@/components/home/JourneySteps";
import { ServicesList } from "@/components/home/ServicesList";
import { StatsBand } from "@/components/home/StatsBand";
import { PortfolioParallax } from "@/components/home/PortfolioParallax";
import { BusinessPartners } from "@/components/home/BusinessPartners";
import { LatestPosts } from "@/components/home/LatestPosts";
import { FinalCta } from "@/components/home/FinalCta";

export async function generateMetadata(): Promise<Metadata> {
  const repo = getContentRepository();
  const page = await repo.getPage("home");
  return page ? buildMetadata(page.seo) : {};
}

export default async function Page() {
  const repo = getContentRepository();
  const [page, services, portfolio, blog] = await Promise.all([
    repo.getPage("home"),
    repo.listServices(),
    repo.listPortfolio(),
    repo.listPosts({ page: 1, perPage: 4 }),
  ]);

  // The newest published posts from the CMS (one featured + up to three more);
  // LatestPosts leaves the section out when there are none.
  const latestPosts = blog.posts.slice(0, 4);

  return (
    <>
      {page?.seo.jsonLd && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(page.seo.jsonLd) }}
        />
      )}
      <AmbientBackground />
      <HomeSmoothScroll />
      <div className="relative">
        <ScrollJourneyLine />
        <CinematicHero hero={page!.hero} />
        <ManifestoReveal />
        <JourneySteps />
        <ServicesList services={services} />
        <StatsBand />
        <PortfolioParallax portfolio={portfolio} />
        <BusinessPartners />
        <LatestPosts posts={latestPosts} />
        <FinalCta />
      </div>
    </>
  );
}
