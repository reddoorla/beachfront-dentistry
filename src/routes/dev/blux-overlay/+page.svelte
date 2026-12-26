<script lang="ts">
  import Grid from "$lib/blux/Grid.svelte";
  import type { RenderCell, RenderNode } from "$lib/blux/presentation";

  // Inline SVG rects keep the fixture hermetic (no external hosts), the same
  // data-URI approach as dev/blux-page/fixtures.ts.
  const rect = (fill: string) =>
    `data:image/svg+xml,${encodeURIComponent(
      `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="900"><rect width="100%" height="100%" fill="${fill}"/></svg>`,
    )}`;

  const tile = (fill: string, captionHtml: string): RenderCell => ({
    token: { cols: 2 },
    node: {
      kind: "stack",
      style: { _overlay: "1:1" },
      children: [
        { kind: "media", media: { kind: "image", url: rect(fill), alt: "" } },
        { kind: "body", html: captionHtml },
      ],
    },
  });

  const node: RenderNode = {
    kind: "row",
    cells: [
      tile("#2a6f97", "<p>Plain caption on the first tile.</p>"),
      tile(
        "#c2652a",
        '<p>Caption with a <a href="#overlay-target">focusable link</a>.</p>',
      ),
    ],
  };
</script>

<main>
  <h1>Overlay tile fixture</h1>
  <Grid {node} />
</main>
