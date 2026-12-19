// SEO address rules (no network): node --test tests/seo-paths.test.ts
import { test } from "node:test";
import assert from "node:assert/strict";
import { isFilteredVariant, listingHeading, listingPath, parseListingPath, slug, TYPES } from "../lib/seoPaths.ts";

const apt = TYPES.find((t) => t.value === "apartment")!;
const land = TYPES.find((t) => t.value === "land")!;

test("valid landing addresses parse", () => {
  assert.deepEqual(parseListingPath("for-rent", []), { listedIn: "for-rent", type: null, beds: null, stateSlug: null, areaSlug: null });
  assert.equal(parseListingPath("for-rent", ["lagos"])?.stateSlug, "lagos");
  assert.equal(parseListingPath("for-rent", ["lagos", "lekki-phase-1"])?.areaSlug, "lekki-phase-1");
  const p = parseListingPath("for-rent", ["2-bedroom-apartments", "lagos", "yaba"])!;
  assert.equal(p.type?.value, "apartment"); assert.equal(p.beds, 2); assert.equal(p.areaSlug, "yaba");
  assert.equal(parseListingPath("for-sale", ["land", "lagos"])?.type?.value, "land");
});

test("crawl traps and nonsense addresses are rejected (404)", () => {
  for (const segs of [["a", "b", "c", "d"], ["Lagos"], ["lagos", "lekki", "extra"], ["2-bedroom-land"], ["9-bedroom-apartments"], ["apartments", "lagos", "yaba", "x"], ["../etc"], ["lagos%2F..%2Fadmin"], ["lagos_"]])
    assert.equal(parseListingPath("for-rent", segs), null, segs.join("/"));
});

test("addresses round-trip and match the slug rules", () => {
  assert.equal(listingPath({ listedIn: "for-rent", type: apt, beds: 2, state: "Lagos", area: "Ikeja GRA" }), "/for-rent/2-bedroom-apartments/lagos/ikeja-gra");
  assert.equal(listingPath({ listedIn: "short-let", state: "FCT", area: "Wuse 2" }), "/short-let/fct/wuse-2");
  assert.equal(slug("Lekki Phase 1"), "lekki-phase-1"); assert.equal(slug("Ìkòyí & V.I."), "ikoyi-and-v-i");
  const p = parseListingPath("for-rent", listingPath({ listedIn: "for-rent", type: apt, beds: 3, state: "Lagos", area: "Yaba" }).split("/").slice(2))!;
  assert.deepEqual([p.type?.slug, p.beds, p.stateSlug, p.areaSlug], ["apartments", 3, "lagos", "yaba"]);
});

test("headings say exactly what the page lists", () => {
  assert.equal(listingHeading({ listedIn: "for-rent", type: apt, beds: 2, state: "Lagos", area: "Lekki Phase 1" }), "2 bedroom apartments for rent in Lekki Phase 1, Lagos");
  assert.equal(listingHeading({ listedIn: "for-sale", type: land, state: "Lagos" }), "Land for sale in Lagos");
  assert.equal(listingHeading({ listedIn: "short-let", state: "Lagos" }), "Short-let apartments in Lagos");
  assert.equal(listingHeading({ listedIn: "for-rent" }), "Houses and apartments for rent in Nigeria");
});

test("filtered variants are detected (noindex + canonical to the clean page)", () => {
  assert.equal(isFilteredVariant({}), false);
  assert.equal(isFilteredVariant({ page: "2", sortBy: "price_asc" }), false);
  assert.equal(isFilteredVariant({ min: "500000" }), true);
  assert.equal(isFilteredVariant({ bedrooms: "2", page: "1" }), true);
});
