// Behavioural test for the dev-only matching surface (issue #53). The guard is
// `if (!dev) error(404, "Not found")` as the first statement of load. Nothing
// else in the suite exercised it, so a reorder or a deleted guard would ship
// the fixtures and the Prismic reads to production. Each case drives load() and
// asserts on what it throws and which collaborators it touched.
import { beforeEach, describe, expect, it, vi } from "vitest";

const flags = vi.hoisted(() => ({ dev: false }));

vi.mock("$app/env", () => ({
  get dev() {
    return flags.dev;
  },
}));

const spies = vi.hoisted(() => ({
  assemblies: vi.fn(() => ({ "fixture-uid": [] })),
  createClient: vi.fn(() => ({})),
  loadCollections: vi.fn(async () => ({})),
  collectionTypesOf: vi.fn(() => []),
}));

vi.mock("$lib/beachfront-pages.js", () => ({
  assemblies: spies.assemblies,
}));

vi.mock("$lib/prismicio", () => ({
  createClient: spies.createClient,
}));

vi.mock("$lib/blux-catalog/collections-load", () => ({
  loadCollections: spies.loadCollections,
  collectionTypesOf: spies.collectionTypesOf,
}));

import { load } from "./+page.server";

async function thrownBy(fn: () => unknown): Promise<unknown> {
  try {
    await fn();
  } catch (e) {
    return e;
  }
  return undefined;
}

const event = {
  params: { uid: "fixture-uid" },
  fetch: vi.fn(),
  cookies: {},
} as unknown as Parameters<typeof load>[0];

beforeEach(() => {
  flags.dev = false;
  vi.clearAllMocks();
});

describe("dev/match load: the dev guard", () => {
  it("outside dev, throws a 404 whose message is 'Not found' and touches no fixture or Prismic code", async () => {
    flags.dev = false;
    const err = (await thrownBy(() => load(event))) as {
      status?: number;
      body?: { message?: string };
    };
    expect(err).toBeDefined();
    expect(err.status).toBe(404);
    expect(err.body?.message).toBe("Not found");
    expect(spies.assemblies).not.toHaveBeenCalled();
    expect(spies.createClient).not.toHaveBeenCalled();
    expect(spies.loadCollections).not.toHaveBeenCalled();
  });

  it("control: in dev, the same load reaches the assembly fixtures", async () => {
    flags.dev = true;
    await thrownBy(() => load(event));
    expect(spies.assemblies).toHaveBeenCalledTimes(1);
  });
});
