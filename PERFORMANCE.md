# Performance maintenance

Search and mobile-menu chunks download on first open and remain mounted for exit animations and focus/scroll-lock cleanup. Lenis loads only for desktop fine-pointer users without reduced-motion preferences. Journey and portfolio raster artwork uses responsive WebP instead of bypassing optimization.

Content raster assets belong in WebP. SVG logos/icons remain vector. Keep source images below 250 KiB; prefer below 80 KiB for cards and below 180 KiB for large photographs. Keep explicit image dimensions or existing aspect-ratio/container sizing to avoid layout shifts. Avoid re-encoding an already small source merely to change its quality.

Render raster images with next/image (`getImageProps` only for art direction) and an accurate `sizes` prop; `canOptimizeImage()` in `lib/imageSource.ts` marks sources the optimizer must not fetch (localhost CMS, other hosts, SVG/GIF) as `unoptimized`. All four image optimizers emit WebP. Photographs and rendered illustrations use the default quality 75; reserve 90 for flat line art. Give a route's single LCP image `preload` plus `fetchPriority="high"`, other above-the-fold images `loading="eager"`, and leave the rest lazy. Do not wrap images, or cards built around one, in entrance reveals (opacity 0/translate waiting for hydration, IntersectionObserver or scroll); reveal the copy instead. Optimized images are cached for 31 days (`minimumCacheTTL`), so replace a public image under a new filename.

Set `NEXT_PUBLIC_PAYLOAD_URL` to the public CMS origin. It is the image optimizer's explicit remote host allowlist. Unconfigured third-party embeds, SVG/GIF and localhost CMS previews keep original URLs. No private-network image access is enabled. CMS media URLs carry updatedAt as a version so replacing an image refreshes the image cache after normal content revalidation.

Import named icons or specific icon modules. Do not import a complete icon namespace or a dynamic catalog. Lucide's named imports are optimized by Next; finite registries hold explicitly imported project icons. Keep content server rendered; defer optional engines/dialogs rather than replacing entire sections with blank placeholders.

Run `pnpm run audit:performance` after adding assets/icons. It checks public content-image formats, a 250 KiB per-image source budget and whole-catalog icon imports. Run `pnpm run build` and inspect a production preview after client-code changes. Development bundles/timings are not production measurements.

On this Windows/Node 24 environment the existing Turbopack build also crashed during finalization before these changes. Compilation, types and page generation succeeded; `node node_modules/next/dist/bin/next build --webpack` completed successfully. The existing deployment-specific Turbopack worker-thread configuration is preserved.
