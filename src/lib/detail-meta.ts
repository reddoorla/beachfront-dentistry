// The SEO & Metadata tab's fallbacks for the Prismic detail types
// (news_article, collection_item, person), mirroring the `page` type's tab
// and Vineyard Custom Homes' (Tim's ask, 2026-11-20). One function so the
// three routes cannot drift apart.
//
// - Meta Title: the tab's field, then news_article's older `meta_title`
//   override (still filled on nine published articles), then the layout's own
//   fallback to the page title.
// - Meta Description: the tab's field, then the authored card excerpt
//   (news_article `summary`, person `teaser`), then the body's opening text.
// - Meta Image: the tab's image, then the document's main image (`media`),
//   then the layout's site default (DEFAULT_OG_IMAGE). Prismic assets are
//   cropped to the card canvas in resolveOgImage; an Unsplash URL passes
//   through as-is.

import {
  asText,
  isFilled,
  type ImageField,
  type RichTextField,
} from "@prismicio/client";

/** Search-result snippets cut around here. Authored text (the Meta
 *  Description, a summary or teaser) is never cut: a search engine shortens it
 *  at a word. The body-text fallback cuts at the last whitespace at or before
 *  this index (see truncateAtWord), so it never ends mid-word; it hard-cuts at
 *  this index only when the text has no whitespace in the second half. */
export const META_DESCRIPTION_MAX = 155;

/** Returns `text` unchanged when it fits in `max`. Otherwise cuts at the last
 *  whitespace at or before index `max` (whitespace AT `max` keeps all `max`
 *  chars) and trims trailing whitespace. Hard-cuts at `max` when the second
 *  half of the range has no whitespace, so a long URL cannot leave a
 *  description of one word. No ellipsis is added. */
export function truncateAtWord(text: string, max: number): string {
  if (text.length <= max) return text;
  for (let i = max; i > max / 2; i--) {
    if (/\s/.test(text[i])) return text.slice(0, i).trimEnd();
  }
  return text.slice(0, max);
}

export interface DetailMetaInput {
  /** The tab's Meta Title (`seo_title` on news_article, `meta_title` elsewhere). */
  seoTitle?: string | null;
  /** news_article's older Main-tab `meta_title` override. */
  legacyMetaTitle?: string | null;
  metaDescription?: string | null;
  metaImage?: ImageField | null;
  /** Authored card excerpt: news_article `summary`, person `teaser`. */
  excerpt?: string | null;
  body?: RichTextField | null;
  /** The document's main image. */
  media?: ImageField | null;
}

export interface DetailMeta {
  meta_title?: string;
  meta_description?: string;
  meta_image?: string;
  meta_image_alt?: string;
}

const text = (value: string | null | undefined): string | undefined =>
  value?.trim() || undefined;

export function detailMeta(input: DetailMetaInput): DetailMeta {
  const metaImage = isFilled.image(input.metaImage)
    ? input.metaImage
    : undefined;
  const image =
    metaImage ?? (isFilled.image(input.media) ? input.media : undefined);
  const bodyText = text(asText(input.body ?? []));
  const bodyDescription =
    bodyText === undefined
      ? undefined
      : truncateAtWord(bodyText, META_DESCRIPTION_MAX);
  return {
    meta_title: text(input.seoTitle) ?? text(input.legacyMetaTitle),
    meta_description:
      text(input.metaDescription) ?? text(input.excerpt) ?? bodyDescription,
    meta_image: image?.url ?? undefined,
    // Only the tab's own image brings its alt. A main image's alt is often
    // another page's name, because the library's photos are shared (an
    // article's media alt read "Dental Exams"), so the fallback card keeps
    // the layout's default alt, the page title.
    meta_image_alt: text(metaImage?.alt),
  };
}
