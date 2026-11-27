import { describe, expect, it } from "vitest";
import {
  type PresentationImage,
  resolveCollectionPresentation,
  selectFeaturedItems,
  validateEditorialPresentation,
} from "./collection-presentation";

const image = (sourceId: string, file: string, kind = "webpage") =>
  ({ image: { file }, source: { id: sourceId, kind } }) satisfies PresentationImage;

describe("collection presentation", () => {
  it("orders photograph sources first, then source ID and file", () => {
    const gallery = [
      image("z-source", "z.jpg", "webpage"),
      image("b-photo", "z.jpg", "photograph"),
      image("a-photo", "z.jpg", "photograph"),
      image("a-photo", "a.jpg", "photograph"),
    ];

    const resolved = resolveCollectionPresentation(
      {},
      ["object-a"],
      new Map([["object-a", gallery]]),
    );

    expect(resolved.imagesByObjectId.get("object-a")).toEqual([
      gallery[3],
      gallery[2],
      gallery[1],
      gallery[0],
    ]);
  });

  it("moves a configured lead image to the start of its depicting gallery", () => {
    const gallery = [
      image("b-photo", "back.jpg", "photograph"),
      image("a-photo", "front.jpg", "photograph"),
    ];

    const resolved = resolveCollectionPresentation(
      {
        leadImages: { "object-a": { sourceId: "b-photo", file: "back.jpg" } },
      },
      ["object-a"],
      new Map([["object-a", gallery]]),
    );

    expect(resolved.imagesByObjectId.get("object-a")?.[0]).toBe(gallery[0]);
  });

  it("rejects lead image keys that do not identify collection objects", () => {
    expect(() =>
      resolveCollectionPresentation(
        { leadImages: { missing: { sourceId: "photo", file: "a.jpg" } } },
        ["object-a"],
        new Map(),
      ),
    ).toThrow(/leadImages contains unknown object "missing"/);
  });

  it("rejects a lead image that is not in the object's depicting gallery", () => {
    expect(() =>
      resolveCollectionPresentation(
        {
          leadImages: { "object-a": { sourceId: "other-photo", file: "other.jpg" } },
        },
        ["object-a"],
        new Map([["object-a", [image("photo", "actual.jpg", "photograph")]]]),
      ),
    ).toThrow(/is not in that object's depicting gallery/);
  });
});

describe("editorial reading references", () => {
  it("rejects broken featured and contextual destinations", () => {
    expect(() =>
      validateEditorialPresentation(
        { contextualArticles: { essay: ["missing"] } },
        ["item"],
        ["essay"],
      ),
    ).toThrow("Unknown presentation item");
    expect(() =>
      validateEditorialPresentation(
        { featuredItems: [{ objectId: "item", articleId: "missing" }] },
        ["item"],
        ["essay"],
      ),
    ).toThrow("Unknown presentation article");
    expect(() =>
      validateEditorialPresentation(
        {
          contextualArticles: { essay: ["item"] },
          featuredItems: [{ objectId: "item", articleId: "essay" }],
        },
        ["item"],
        ["essay"],
      ),
    ).not.toThrow();
  });
});

it("features directly authored items once, preserving the editorial opening order", () => {
  expect(
    selectFeaturedItems(
      [{ objectId: "opening", articleId: "context" }],
      [
        {
          id: "b",
          subjects: [
            { type: "object", id: "next" },
            { type: "source", id: "document" },
          ],
        },
        {
          id: "a",
          subjects: [
            { type: "object", id: "opening" },
            { type: "object", id: "next" },
          ],
        },
        { id: "general", subjects: [] },
      ],
    ),
  ).toEqual([
    { objectId: "opening", articleId: "context" },
    { objectId: "next", articleId: "a" },
  ]);
});
