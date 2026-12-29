<script lang="ts">
  import { animateIn, ABOVE_FOLD_REVEAL } from "$lib/actions/animateIn";
  import { EYEBROW } from "$lib/styles/eyebrow";

  // Live's `.service-page-title-subtitle-section` / question `.headings-section`
  // (identical treatment): a big cyan museo-slab-thin title on the left, then a
  // cyan museo-slab lede indented to the right ~third (live: title x=80; lede
  // x=502 = 33% into the 1280 content box, max-w 845). Colour forced inline so
  // the global `main h1–h3` primary rule can't recolour the title.
  //   • titleSize "xl" → 140px (service, single-line titles).
  //   • titleSize "lg" → 100px (question, longer wrapping titles).
  // variant "editorial" (questions only; the operator's pick, 2026-11-23,
  // workspace decision 2026-11-23-1947-beachfront-faq-typography-direction):
  // a light deep-teal title on a calmer 36→56→72 scale, and the lede as a
  // deep-teal pull quote with a cyan rule instead of live's right-indented cyan.
  // Deep teal (#0e7799, 5.1:1 on white) because the cyan lede was 3.09:1 at
  // 20px, below AA for normal-size text at 390 and 834.
  // `crumb` (questions only; Tim's Figma, 2026-11-23: "moved it out of the
  // image header and just connected it to the main title", "I used a heading
  // style from the home page"): the "Ask the Doctor / View All Questions"
  // line sits directly above the title in the homepage's "Meet Your Team"
  // eyebrow style ($lib/styles/eyebrow). The category is text; only
  // `linkLabel` is the link, underlined, since it shares the text's colour.
  let {
    title,
    lede,
    titleSize = "xl",
    variant = "live",
    crumb,
  }: {
    title: string;
    lede?: string;
    titleSize?: "xl" | "lg";
    variant?: "live" | "editorial";
    crumb?: { label: string; linkLabel: string; href: string };
  } = $props();

  const editorial = $derived(variant === "editorial");
  // An xl title whose longest word is wider than its column shrinks until the
  // word fits, since a single word cannot wrap: "Reconstruction" ran 35px past
  // a 390 screen and 68px past a 1024 one. `--word` estimates that word's width
  // in ems; the thin slab runs 0.49 to 0.53em a letter in words this long.
  // Words of 11 to 13 letters already fit from 390 up, so they only shrink
  // below it. Every other title keeps live's sizes, and so does a long one
  // wherever it fits (the `min()`).
  const longestWord = $derived(
    Math.max(...title.split(/\s+/).map((word) => word.length)),
  );
  const xlFit = $derived(
    longestWord >= 14
      ? "text-[min(56px,calc((100vw-40px)/var(--word)))] leading-[1.25] md:text-[72px] md:leading-[80px] lg:text-[min(140px,calc((100vw-160px)/var(--word)))] lg:leading-[1.2]"
      : longestWord >= 11
        ? "text-[56px] leading-[70px] max-[389px]:text-[min(56px,calc((100vw-40px)/var(--word)))] max-[389px]:leading-[1.25] md:text-[72px] md:leading-[80px] lg:text-[140px] lg:leading-[168px]"
        : "text-[56px] leading-[70px] md:text-[72px] md:leading-[80px] lg:text-[140px] lg:leading-[168px]",
  );
  const titleClass = $derived(
    editorial
      ? "max-w-[900px] pt-[8px] text-[36px] leading-[44px] font-light text-balance md:text-[56px] md:leading-[64px] lg:text-[72px] lg:leading-[80px]"
      : titleSize === "xl"
        ? `font-thin ${xlFit}`
        : "font-thin pt-[20px] text-[50px] leading-[60px] md:text-[100px] md:leading-[120px] lg:text-[100px] lg:leading-[120px]",
  );
  const ledeClass = $derived(
    editorial
      ? "mt-[24px] max-w-[720px] border-l-4 border-primary pl-4 text-[20px] leading-[32px] font-light md:text-[24px] md:leading-[36px] lg:max-w-[760px] lg:text-[28px] lg:leading-[42px]"
      : "mt-[30px] text-[20px] leading-[30px] font-light md:ml-[33%] md:w-[66%] lg:max-w-[845px] lg:text-[30px] lg:leading-[45px]",
  );
  const ink = $derived(editorial ? "#0e7799" : "#129ecc");
</script>

<!-- Live places a ~20px MARGIN between the hero and this title band (not
     padding), so the section box itself starts 20px below the wave. -->
<section class="mt-5 w-full">
  <div class="mx-auto max-w-[1440px] px-5 md:px-12 lg:px-20">
    <!-- Live title sizes (read off `.hero`+title): xl=56px/70 @390, 72/80
         across 768–991, 140/168 desktop; lg=50px/60 @390, 100/120 from 768 up.
         The lg (question) title also carries live's 20px top padding inside
         the box (the xl service title has none), so its text sits 20px lower
         and the box is one pad taller. -->
    {#if crumb}
      <!-- On white, below the wave, flush on the title's own top padding:
           the eyebrow's 8px gap is the frame's crumb-to-title spacing at 375
           (Figma node 503:83 over the phone screenshot 502:73). -->
      <p
        class="{EYEBROW} mb-2"
        data-detail-crumb
        data-reveal
        use:animateIn={ABOVE_FOLD_REVEAL}
      >
        {crumb.label} <span aria-hidden="true">/</span>
        <a
          href={crumb.href}
          class="underline underline-offset-4 hover:decoration-2"
        >
          {crumb.linkLabel}
        </a>
      </p>
    {/if}
    <h1
      class="font-slab {titleClass}"
      data-reveal
      style="color:{ink};--word:{(longestWord * 0.53).toFixed(2)}"
      use:animateIn={ABOVE_FOLD_REVEAL}
    >
      {title}
    </h1>
    {#if lede}
      <!-- Live's lede is `.text-body-large`: 20px/30 mobile → 30px/45 desktop
           (right-indented ~⅓ at desktop), 30px below the title box. -->
      <p
        class="font-slab {ledeClass}"
        data-reveal
        style="color:{ink}"
        use:animateIn={ABOVE_FOLD_REVEAL}
      >
        {lede}
      </p>
    {/if}
  </div>
</section>
