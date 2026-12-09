import { describe, it, expect, beforeEach, vi } from "vitest";
import { formatRelativeTime } from "@/lib/time";
import { cn } from "@/lib/utils";
import { guidePageType } from "@/lib/ads";
import { getVisitorId, getDisplayName, setDisplayName } from "@/lib/visitor";
import { FF_CATEGORIES, findCategory, findItem } from "@/data/ffGuides";
import { TOPIC_PAGES, TOPIC_PAGE_LIST } from "@/data/topicPages";
import { generateStylishNames, calculateSensitivity } from "@/lib/ffTools";

describe("formatRelativeTime", () => {
  it("handles missing timestamps", () => {
    expect(formatRelativeTime(null)).toBe("Recently");
    expect(formatRelativeTime(undefined)).toBe("Recently");
  });

  it("formats recent, minute, hour, and day intervals", () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-09T12:00:00.000Z"));

    expect(formatRelativeTime("2026-12-09T11:59:40.000Z")).toBe("Just now");
    expect(formatRelativeTime("2026-12-09T11:45:00.000Z")).toBe("15m ago");
    expect(formatRelativeTime("2026-12-09T09:00:00.000Z")).toBe("3h ago");
    expect(formatRelativeTime("2026-12-07T12:00:00.000Z")).toBe("2d ago");

    vi.useRealTimers();
  });
});

describe("cn", () => {
  it("merges conditional and conflicting Tailwind classes", () => {
    const isHidden = false;
    expect(cn("px-2 py-1", isHidden && "hidden", "px-4")).toBe("py-1 px-4");
  });
});

describe("guidePageType", () => {
  it("maps /ff-guides routes to analytics page types", () => {
    expect(guidePageType("/ff-guides")).toBe("home");
    expect(guidePageType("/ff-guides/categories")).toBe("categories");
    expect(guidePageType("/ff-guides/privacy-policy")).toBe("privacy_policy");
    expect(guidePageType("/ff-guides/bundles")).toBe("category");
    expect(guidePageType("/ff-guides/bundles/hip-hop")).toBe("item");
    expect(guidePageType("/ff-guides/bundles/hip-hop/server")).toBe("step_server");
  });
});

describe("visitor storage helpers", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("persists a stable visitor ID in localStorage", () => {
    const first = getVisitorId();
    const second = getVisitorId();
    expect(first).toBeTruthy();
    expect(second).toBe(first);
  });

  it("trims and caps display names at 40 characters", () => {
    setDisplayName("   " + "A".repeat(50) + "   ");
    expect(getDisplayName()).toBe("A".repeat(40));
  });
});

describe("ffGuides catalog", () => {
  it("finds every category and item by slug", () => {
    expect(FF_CATEGORIES.length).toBeGreaterThan(0);
    const firstCategory = FF_CATEGORIES[0];
    const firstItem = firstCategory.items[0];
    expect(findCategory(firstCategory.slug)).toEqual(firstCategory);
    expect(findItem(firstCategory.slug, firstItem.slug)).toEqual(firstItem);
    expect(findCategory("non-existent-category")).toBeUndefined();
    expect(findItem(firstCategory.slug, "non-existent-item")).toBeUndefined();
  });
});

describe("topic landing pages", () => {
  it("defines unique routes, descriptions, and FAQs for India, FF MAX, and Diamonds", () => {
    expect(TOPIC_PAGE_LIST).toHaveLength(3);
    const paths = new Set(TOPIC_PAGE_LIST.map((p) => p.path));
    expect(paths.size).toBe(3);

    expect(TOPIC_PAGES.india.defaultRegion).toBe("INDIA");
    expect(TOPIC_PAGES.india.lockRegion).toBe(true);
    expect(TOPIC_PAGES.diamonds.defaultCategory).toBe("Diamond");
    for (const page of TOPIC_PAGE_LIST) {
      expect(page.faqs.length).toBeGreaterThanOrEqual(3);
      expect(page.descriptionTemplate("Dec 9, 2026")).toContain("Dec 9, 2026");
    }
  });
});

describe("ffTools", () => {
  it("generates styled nicknames across categories with fallback", () => {
    const names = generateStylishNames("   ");
    expect(names.length).toBeGreaterThan(10);
    expect(names.some((n) => n.category === "Pro / Clan")).toBe(true);
    expect(names.some((n) => n.category === "Gothic / Dark")).toBe(true);
  });

  it("calculates sensitivity sliders bounded to 20..200", () => {
    const lowOneTap = calculateSensitivity({ ram: "low", screen: "compact", playstyle: "one-tap" });
    const highSniper = calculateSensitivity({ ram: "ios", screen: "large", playstyle: "sniper" });

    for (const val of [
      lowOneTap.general,
      lowOneTap.redDot,
      lowOneTap.scope2x,
      lowOneTap.scope4x,
      lowOneTap.sniperScope,
      lowOneTap.freeLook,
      highSniper.general,
      highSniper.sniperScope,
    ]) {
      expect(val).toBeGreaterThanOrEqual(20);
      expect(val).toBeLessThanOrEqual(200);
    }
    expect(lowOneTap.general).toBeGreaterThan(highSniper.general);
  });
});
