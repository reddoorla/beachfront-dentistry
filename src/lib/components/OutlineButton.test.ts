import { render, cleanup } from "@testing-library/svelte";
import { afterEach, describe, expect, it } from "vitest";
import { labelContrast, type Rgb } from "$lib/test-utils/label-contrast";
import OutlineButton, {
  PILL_VARIANTS,
  type PillVariant,
} from "./OutlineButton.svelte";

afterEach(() => cleanup());

const WHITE: Rgb = [255, 255, 255];
const FOOTER: Rgb = [0xe7, 0xf5, 0xfa];
const MENU_WASH: Rgb = [0x0e, 0x77, 0x99];

/** The flat grounds each colourway is placed on. `white` sits on photography,
 *  which a unit test cannot see; its ink is the same at rest and on hover. */
const GROUNDS: Record<PillVariant, Rgb[] | "photography"> = {
  teal: [WHITE, FOOTER],
  cyan: [WHITE],
  "white-deep": [MENU_WASH],
  white: "photography",
};

const pill = (variant: PillVariant) =>
  render(OutlineButton, {
    props: { variant, label: "Book", link: "#appointment" },
  }).getByRole("link").className;

describe("OutlineButton colourways", () => {
  it("measures every colourway the component ships", () => {
    expect(Object.keys(GROUNDS).sort()).toEqual([...PILL_VARIANTS].sort());
  });

  for (const [variant, grounds] of Object.entries(GROUNDS)) {
    if (grounds === "photography") continue;
    for (const ground of grounds) {
      it(`${variant} clears AA on rgb(${ground}) at rest and on hover`, () => {
        const { rest, hover } = labelContrast(
          pill(variant as PillVariant),
          ground,
        );
        expect(rest, "at rest").toBeGreaterThanOrEqual(4.5);
        expect(hover, "on hover").toBeGreaterThanOrEqual(4.5);
      });
    }
  }
});
