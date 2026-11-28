import { describe, expect, it } from "vitest";
import { containsProfanity } from "@/lib/profanity";
import { normalizeName, slugify } from "@/lib/text";

describe("slugify", () => {
  it("lowercases, strips accents and joins words with dashes", () => {
    expect(slugify("Plataforma Ágil")).toBe("plataforma-agil");
    expect(slugify("  Time #1 — São Paulo ")).toBe("time-1-sao-paulo");
  });
});

describe("normalizeName", () => {
  it("trims and collapses whitespace", () => {
    expect(normalizeName("  Ana   Maria ")).toBe("Ana Maria");
  });
});

describe("containsProfanity", () => {
  it.each(["porra", "Merda!", "seu CARALHO", "f.u.c.k", "sh1t", "merdaaa", "xXcaralhoXx", "puta"])(
    "flags %s",
    (input) => {
      expect(containsProfanity(input)).toBe(true);
    },
  );

  it.each(["wes", "Plataforma", "Cuiabá", "Scunthorpe", "Assis", "Pauline", "Passos", "Class"])(
    "allows %s",
    (input) => {
      expect(containsProfanity(input)).toBe(false);
    },
  );
});
