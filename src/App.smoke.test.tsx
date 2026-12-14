// @vitest-environment happy-dom
import { act } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, describe, expect, it } from "vitest";
import { App } from "./App";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const roots: Root[] = [];

function mount(opts: { builder?: boolean } = { builder: true }) {
  const el = document.createElement("div");
  document.body.appendChild(el);
  const root = createRoot(el);
  roots.push(root);
  act(() => root.render(<App />));
  // the encyclopedia is the landing page; most tests start from the builder
  if (opts.builder) act(() => (([...el.querySelectorAll("nav.tabs button")].find((b) => b.textContent === "Outfit Builder") as HTMLElement).click()));
  return { el, root };
}
const click = (el: Element) => act(() => (el as HTMLElement).click());
const tab = (el: HTMLElement, label: string) => [...el.querySelectorAll("nav.tabs button")].find((b) => b.textContent === label)!;

afterEach(async () => {
  // Let pending hashchange events fire, then unmount so no update outlives the test environment.
  await act(async () => {
    await new Promise((r) => setTimeout(r, 0));
  });
  act(() => roots.splice(0).forEach((r) => r.unmount()));
  document.body.innerHTML = "";
  localStorage.clear();
  window.location.hash = "";
});

describe("app smoke test", () => {
  it("renders the builder with a verdict, meter and suggestions", () => {
    const { el } = mount();
    expect(el.querySelector(".verdict strong")?.textContent).toBeTruthy();
    expect(el.querySelectorAll(".meter-track .seg").length).toBeGreaterThan(0);
    expect(el.querySelectorAll(".suggestions li")).toHaveLength(3);
    // default outfit (base + fleece, no shell) at 20 km/h should warn about wind
    expect(el.textContent).toContain("Fleece without a wind barrier");
  });

  it("applies a suggestion", () => {
    const { el } = mount();
    click(el.querySelector(".suggestions li button")!);
    expect(el.querySelectorAll(".breakdown tbody tr").length).toBeGreaterThanOrEqual(4);
  });

  it("stacks a second insulator", () => {
    const { el } = mount();
    const add = [...el.querySelectorAll("button")].find((b) => b.textContent?.startsWith("+ Add a second insulator"))!;
    click(add);
    expect(el.querySelectorAll(".slots .slot")[1].querySelectorAll("select").length).toBe(2);
    expect(el.querySelectorAll(".meter-track .seg-insulator").length).toBe(2);
  });

  it("lands on the encyclopedia", () => {
    const { el } = mount({ builder: false });
    expect(el.querySelector("nav.tabs button.active")?.textContent).toBe("Encyclopedia");
    expect(el.querySelector(".article h2")?.textContent).toBe("Reading warmth points");
  });

  it("navigates every tab without crashing", () => {
    const { el } = mount();
    click(tab(el, "Encyclopedia"));
    expect(el.querySelector(".article h2")?.textContent).toBe("Reading warmth points");
    click([...el.querySelectorAll(".toc-link")].find((b) => b.textContent?.includes("stacking fleeces"))!);
    expect(el.querySelector(".article h2")?.textContent).toContain("stacking fleeces");

    // every entry renders, each with at least one figure
    for (const link of [...el.querySelectorAll(".toc-link")]) {
      click(link);
      expect(el.querySelectorAll(".article .enc-figure").length).toBeGreaterThan(0);
    }
    click([...el.querySelectorAll(".toc-link")].find((b) => b.textContent?.includes("stacking fleeces"))!);
    expect(el.querySelector(".enc-figure input[type=range]")).toBeTruthy();
    expect(el.querySelector(".enc-figure svg")?.textContent).toContain("of 8 pts");

    click(tab(el, "Catalog"));
    expect(el.querySelectorAll(".catalog-table tbody tr").length).toBeGreaterThan(40);

    click(tab(el, "Auto-Tagger"));
    expect(el.querySelector(".tag-result")?.textContent).toContain("7");

    click(tab(el, "Data Sources"));
    expect(el.querySelectorAll(".source").length).toBe(4);
  });

  it("adds a tagged product to the catalog", () => {
    const { el } = mount();
    click(tab(el, "Auto-Tagger"));
    click([...el.querySelectorAll("button")].find((b) => b.textContent === "Add to catalog")!);
    expect(el.querySelector(".catalog-table")?.textContent).toContain("Alpine Down Hoody");
  });
});
