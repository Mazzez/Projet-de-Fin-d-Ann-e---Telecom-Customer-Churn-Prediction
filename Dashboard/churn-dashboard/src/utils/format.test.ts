import { describe, expect, it } from "vitest";
import { fmtCurrency, fmtDelta, fmtNum, fmtPct, fmtScore, scoreTone } from "./format";

describe("format helpers", () => {
  it("fmtNum utilise le séparateur français", () => {
    expect(fmtNum(89133)).toMatch(/89.133|89\s133/);
  });

  it("fmtCurrency arrondit + ajoute €", () => {
    expect(fmtCurrency(412.7)).toMatch(/413.*€/);
  });

  it("fmtPct utilise virgule décimale", () => {
    expect(fmtPct(49.56)).toBe("49,6 %");
    expect(fmtPct(49.56, 2)).toBe("49,56 %");
  });

  it("fmtScore arrondit à 2 décimales avec virgule", () => {
    expect(fmtScore(0.329)).toBe("0,33");
  });

  it("fmtDelta gère les positifs et négatifs", () => {
    expect(fmtDelta(2.4)).toMatch(/\+.*2,4/);
    expect(fmtDelta(-1.1)).toMatch(/−.*1,1/);
  });

  it("scoreTone classe correctement", () => {
    expect(scoreTone(0.85)).toBe("high");
    expect(scoreTone(0.5)).toBe("med");
    expect(scoreTone(0.2)).toBe("low");
  });
});
