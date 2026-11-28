import { TTab } from "../type/tab.tsx";
import { flattenBookmarkTreeNode } from "./misc.ts";
import { getRecentTabs, isRecentTabsEnabled } from "./recent-tabs.ts";
import Fuse from "fuse.js";
import browser from "webextension-polyfill";

export const handleDuplicateTab = async function () {
  const [currentTab] = await browser.tabs.query({ active: true });
  await browser.tabs.create({ url: currentTab.url });
};

export const handleRequestSwitchTab = async function (tab: TTab) {
  await browser.tabs.update(tab.id || undefined, { active: true });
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

  if (content === "") {
    const openTabs = tabs.map(TTab.fromTab);
    const windowId = tabs[0]?.windowId;
    if (windowId == null || !(await isRecentTabsEnabled())) {
      return openTabs;
    }

    const { ids: recentIds, visitCounts } = await getRecentTabs(windowId);
    const recentTabs = recentIds.flatMap((id) => {
      const tab = openTabs.find((tab) => tab.id === id);
      return tab
        ? [
            {
              ...tab,
              section: "recent" as const,
              visitCount: visitCounts[id] ?? 1,
            },
          ]
        : [];
    });

    return [
      ...recentTabs,
      ...openTabs.map((tab) => ({ ...tab, section: "open" as const })),
    ].map((tab, idx) => ({ ...tab, idx }));
  }

  const options = {
    keys: ["title", "url", "key"],
  };
  const fuse = new Fuse(tabs.map(TTab.fromTab), options);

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
