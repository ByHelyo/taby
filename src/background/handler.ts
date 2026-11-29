import { TTab } from "../type/tab.tsx";
import { flattenBookmarkTreeNode } from "./misc.ts";
import { getRecentOpenTabs } from "./recent-open-tabs.ts";
import {
  getRecentTabs as getMostVisitedPages,
  isRecentTabsEnabled as isMostVisitedEnabled,
} from "./recent-tabs.ts";
import Fuse from "fuse.js";
import browser from "webextension-polyfill";

export const handleDuplicateTab = async function () {
  const [currentTab] = await browser.tabs.query({ active: true });
  await browser.tabs.create({ url: currentTab.url });
};

export const handleRequestSwitchTab = async function (tab: TTab) {
  if (tab.id == null) {
    await browser.tabs.create({ url: tab.url });
    return;
  }
  await browser.tabs.update(tab.id, { active: true });
};

export const handleRequestCloseTab = async function (tab: TTab) {
  if (tab.id != null) {
    await browser.tabs.remove(tab.id);
  }
};

export interface THandleRequestUpdateCurrentTab {
  newTab: boolean;
}

export const handleRequestUpdateCurrentTab = async function (
  tab: TTab,
  options: THandleRequestUpdateCurrentTab,
) {
  if (options.newTab) {
    await browser.tabs.create({
      url: tab.url,
    });
  } else {
    await browser.tabs.update(tab.id || undefined, { url: tab.url });
  }
};

export const handleRequestSearchOpenTabs = async function (
  content: string,
): Promise<TTab[]> {
  const tabs = (await browser.tabs.query({ lastFocusedWindow: true })).filter(
    (tab) => tab.url !== "about:firefoxview" && tab.title !== "Firefox View",
  );
  const openTabs = tabs.map(TTab.fromTab);
  const [recentResult, mostVisitedResult] = await Promise.allSettled([
    getRecentOpenTabs(tabs),
    isMostVisitedEnabled().then((enabled) =>
      enabled ? getMostVisitedPages() : [],
    ),
  ]);
  if (recentResult.status === "rejected") {
    console.warn("Could not load recent tabs", recentResult.reason);
  }
  if (mostVisitedResult.status === "rejected") {
    console.warn("Could not load most visited pages", mostVisitedResult.reason);
  }

  const recentTabs: TTab[] = (
    recentResult.status === "fulfilled" ? recentResult.value : []
  ).map((tab, idx) => ({
    ...TTab.fromTab(tab, idx),
    key: openTabs.find((open) => open.id === tab.id)?.key ?? null,
    section: "recent",
  }));
  const mostVisitedTabs: TTab[] = (
    mostVisitedResult.status === "fulfilled" ? mostVisitedResult.value : []
  ).map((visit, idx) => ({
    ...new TTab(visit.title, visit.url, idx, null, null, visit.favIconUrl),
    section: "most-visited",
    visitCount: visit.visitCount,
  }));

  if (content === "") {
    if (!recentTabs.length && !mostVisitedTabs.length) return openTabs;
    return [
      ...recentTabs,
      ...mostVisitedTabs,
      ...openTabs.map((tab) => ({ ...tab, section: "open" as const })),
    ].map((tab, idx) => ({ ...tab, idx }));
  }

  const options = {
    keys: ["title", "url", "key"],
  };
  // Search saved history too, without duplicating URLs already in open tabs.
  const closedMostVisitedTabs = mostVisitedTabs
    .filter((tab) => !openTabs.some((open) => open.url === tab.url))
    .map((tab) => ({ ...tab, section: undefined }));
  const fuse = new Fuse([...openTabs, ...closedMostVisitedTabs], options);

  return fuse.search(content).map(function (tab, idx) {
    return {
      ...tab.item,
      idx,
    };
  });
};

export const handleRequestSearchBookmarks = async function (
  content: string,
): Promise<TTab[]> {
  const bookmarks = flattenBookmarkTreeNode(await browser.bookmarks.getTree());

  if (content === "") {
    return bookmarks.map((bookmark, idx) => TTab.fromBookmark(bookmark, idx));
  }

  const options = {
    keys: ["title", "url"],
  };
  const fuse = new Fuse(bookmarks, options);

  return fuse.search(content).map(function (bookmark, idx): TTab {
    return TTab.fromBookmark(bookmark.item, idx);
  });
};

export const handleRequestSearchHistory = async function (
  content: string,
): Promise<TTab[]> {
  const history = await browser.history.search({
    text: "",
    maxResults: 10000,
    startTime: 0,
  });

  if (content === "") {
    return history.map((history, idx) => TTab.fromHistory(history, idx));
  }

  const options = {
    keys: ["title", "url"],
  };
  const fuse = new Fuse(history, options);

  return fuse.search(content).map(function (history, idx): TTab {
    return TTab.fromHistory(history.item, idx);
  });
};
