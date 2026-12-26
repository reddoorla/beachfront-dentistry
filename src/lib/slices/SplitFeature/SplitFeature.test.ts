import { describe, expect, it, afterEach } from "vitest";
import { render, cleanup } from "@testing-library/svelte";
import SplitFeature from "./index.svelte";
import type { Presentation } from "$lib/blux/presentation";
import { GRID_GUTTER } from "$lib/blux/presentation";

afterEach(() => cleanup());

const presentation: Presentation = {
  bands: {
    "1": {
      split: {
        mediaSide: "right",
        ratio: 40,
        media: { kind: "image", url: "https://cdn/split.jpg" },
        text: { kind: "body", html: "<p>Manifest text</p>" },
      },
    },
  },
};

const slice = {
  slice_type: "split_feature",
  variation: "default",
  primary: { band: 1, body: [] },
  items: [],
} as never;

describe("SplitFeature slice", () => {
  it("renders media on the token side at the token ratio, text from the manifest tree", () => {
    const { container } = render(SplitFeature, {
      props: { slice, context: { presentation } },
    });
    const cells = container.querySelectorAll("[data-split-cell]");
    expect(cells).toHaveLength(2);
    // mediaSide right → text first, media second
    expect(cells[0]?.textContent).toContain("Manifest text");
    expect(cells[1]?.querySelector("img")?.getAttribute("src")).toBe(
      "https://cdn/split.jpg",
    );
    // The manifest's split.ratio is the media cell's share; the text cell
    // takes the rest. Read from the fixture, not a designer's numbers.
    const ratio = presentation.bands["1"].split!.ratio;
    expect(
      (cells[1] as HTMLElement).style.getPropertyValue("--cell-basis"),
    ).toBe(`${ratio}%`);
    expect(
      (cells[0] as HTMLElement).style.getPropertyValue("--cell-basis"),
    ).toBe(`${100 - ratio}%`);
  });

  it("lays media-left out differently from media-right, keeping text-first DOM order", () => {
    const left: Presentation = {
      bands: {
        "1": {
          split: {
            mediaSide: "left",
            ratio: 40,
            media: { kind: "image", url: "https://cdn/split.jpg" },
            text: { kind: "body", html: "<p>Manifest text</p>" },
          },
        },
      },
    };
    const { container } = render(SplitFeature, {
      props: { slice, context: { presentation: left } },
    });
    const cells = container.querySelectorAll("[data-split-cell]");
    expect(cells).toHaveLength(2);
    // DOM order stays text first, media second (screen readers, mobile stack).
    expect(cells[0]?.textContent).toContain("Manifest text");
    expect(cells[1]?.querySelector("img")).not.toBeNull();
    const { container: right } = render(SplitFeature, {
      props: { slice, context: { presentation } },
    });
    expect(container.innerHTML).not.toBe(right.innerHTML);
  });

  it("renders nothing without a manifest split payload", () => {
    const { container } = render(SplitFeature, {
      props: { slice, context: { presentation: { bands: {} } } },
    });
    expect(container.querySelector("[data-split-cell]")).toBeNull();
  });

  it("reserves the source frame height: media.minHeight → a min-height frame", () => {
    // The source's split media can be a bg-cover block that pins its own box
    // (the-tower band 5's 90vh panel) — a natural-height img would collapse
    // the band by hundreds of px. The source's intrinsic width/aspect must be
    // stripped: Media would emit them as inline styles that fight the cover
    // fill and leave the frame partially uncovered.
    const framed: Presentation = {
      bands: {
        "1": {
          split: {
            mediaSide: "right",
            ratio: 40,
            media: {
              kind: "image",
              url: "https://cdn/split.jpg",
              fit: "cover",
              minHeight: "90vh",
              width: 779,
              aspect: 166.496,
            },
            text: { kind: "body", html: "<p>Manifest text</p>" },
          },
        },
      },
    };
    const { container } = render(SplitFeature, {
      props: { slice, context: { presentation: framed } },
    });
    const mediaCell = container.querySelectorAll("[data-split-cell]")[1];
    const frame = mediaCell?.querySelector("[style*='min-height']");
    expect(frame?.getAttribute("style")).toContain("min-height: 90vh");
    const img = frame?.querySelector("img") as HTMLElement;
    expect(img.getAttribute("src")).toBe("https://cdn/split.jpg");
    // No inline width/aspect fighting the cover fill.
    expect(img.getAttribute("style") ?? "").not.toContain("width: 779px");
    expect(img.getAttribute("style") ?? "").not.toContain("aspect-ratio");
  });

  it("reserves no frame when the source has no frame height", () => {
    const { container } = render(SplitFeature, {
      props: { slice, context: { presentation } },
    });
    const mediaCell = container.querySelectorAll("[data-split-cell]")[1];
    expect(mediaCell?.querySelector("img")).not.toBeNull();
    expect(mediaCell?.querySelector("[style*='min-height']")).toBeNull();
  });

  it("sets the row's --blux-gutter from GRID_GUTTER, which both cell bases reserve", () => {
    const { container } = render(SplitFeature, {
      props: { slice, context: { presentation } },
    });
    const row = container.querySelector("[data-split-cell]")
      ?.parentElement as HTMLElement;
    expect(row.style.getPropertyValue("--blux-gutter")).toBe(`${GRID_GUTTER}%`);
  });
});
