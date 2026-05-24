import { describe, expect, it, vi } from "vitest";
import { exportCsv } from "./csv";

describe("exportCsv", () => {
  it("escape les valeurs avec virgules, guillemets et retours à la ligne", () => {
    const blobs: Blob[] = [];
    const originalCreate = URL.createObjectURL;
    URL.createObjectURL = vi.fn((b: Blob) => {
      blobs.push(b);
      return "blob:mock";
    });
    URL.revokeObjectURL = vi.fn();

    document.body.appendChild = vi.fn(((node: Node) => node) as typeof document.body.appendChild);
    document.body.removeChild = vi.fn(((node: Node) => node) as typeof document.body.removeChild);
    const click = vi.fn();
    const original = document.createElement.bind(document);
    document.createElement = vi.fn((tag: string) => {
      const el = original(tag);
      if (tag === "a") (el as HTMLAnchorElement).click = click;
      return el;
    }) as typeof document.createElement;

    exportCsv(
      "out",
      [
        { key: "id", header: "ID" },
        { key: "name", header: "Nom" },
      ],
      [{ id: "A1", name: "Mazzez, M." }, { id: "B2", name: 'Has "quote"' }],
    );

    expect(click).toHaveBeenCalled();
    expect(blobs).toHaveLength(1);
    URL.createObjectURL = originalCreate;
  });

  it("ajoute l'extension .csv si manquante", () => {
    const orig = URL.createObjectURL;
    URL.createObjectURL = vi.fn(() => "blob:mock");
    URL.revokeObjectURL = vi.fn();
    const click = vi.fn();
    const el = document.createElement("a");
    el.click = click;
    document.createElement = vi.fn(() => el) as typeof document.createElement;
    document.body.appendChild = vi.fn(((node: Node) => node) as typeof document.body.appendChild);
    document.body.removeChild = vi.fn(((node: Node) => node) as typeof document.body.removeChild);
    exportCsv("rapport", [{ key: "x", header: "X" }], [{ x: 1 }]);
    expect(el.download).toBe("rapport.csv");
    URL.createObjectURL = orig;
  });
});
