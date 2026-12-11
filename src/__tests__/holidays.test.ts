import { describe, expect, it } from "vitest";
import { holidayEvents, holidayYears, listCountries, listStates } from "../lib/holidays";

const find = (evs: { title: string; start: string }[], re: RegExp) => evs.filter((e) => re.test(e.title)).map((e) => e.start);

describe("holiday packs", () => {
  it("lists countries and states", async () => {
    const c = await listCountries();
    expect(c.length).toBeGreaterThan(150);
    expect(c.find((x) => x.code === "IN")?.name).toBe("India");
    expect((await listStates("IN")).some((s) => s.name === "Maharashtra")).toBe(true);
    expect(await listStates("SG")).toEqual([]);
  });
  it("gets well-known dates right", async () => {
    const us = await holidayEvents({ country: "US", state: "", types: ["public"] }, [2026]);
    expect(find(us, /Thanksgiving/)).toEqual(["2026-11-26"]);
    expect(find(us, /Independence Day/)).toEqual(["2026-07-03", "2026-07-04"]); // the 3rd is the day off in lieu (the 4th is a Saturday)
    const gb = await holidayEvents({ country: "GB", state: "ENG", types: ["public", "bank", "observance"] }, [2026, 2027]);
    expect(find(gb, /Easter Sunday/)).toEqual(["2026-04-05", "2027-03-28"]);
    expect(find(gb, /Good Friday/)).toEqual(["2026-04-03", "2027-03-26"]);
    const india = await holidayEvents({ country: "IN", state: "", types: ["public"] }, [2026]);
    expect(find(india, /Republic Day/)).toEqual(["2026-01-26"]);
    expect(find(india, /Independence Day/)).toEqual(["2026-08-15"]);
    expect(find(india, /Christmas/)).toEqual(["2026-12-25"]);
  });
  it("makes read-friendly all-day events with unique ids and filters by type", async () => {
    const all = await holidayEvents({ country: "DE", state: "", types: ["public", "bank", "observance"] }, holidayYears("2026-06-01"));
    expect(new Set(all.map((e) => e.uid)).size).toBe(all.length);
    expect(all.every((e) => e.allDay && e.kind === "holiday")).toBe(true);
    expect(all[0].start < all[all.length - 1].start).toBe(true);
    const pub = await holidayEvents({ country: "DE", state: "", types: ["public"] }, [2026]);
    expect(pub.length).toBeLessThan(all.length);
    expect(holidayYears("2026-06-01")).toEqual([2025, 2026, 2027, 2028]);
  });
});
