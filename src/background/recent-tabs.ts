import { EStorage } from "../type/misc.ts";
import browser from "webextension-polyfill";

const STORAGE_KEY = "recent_tabs";
const VISIT_COUNTS_KEY = "tab_visit_counts";
const RECENT_TAB_LIMIT = 5;
type RecentTabs = Record<string, number[]>;
type VisitCounts = Record<string, number>;

// Serialize storage updates so rapid tab switches cannot overwrite each other.
let pendingUpdate = Promise.resolve();

function updateRecentTabs(
  update: (
    recent: RecentTabs,
    visitCounts: VisitCounts,
  ) => void | Promise<void>,
) {
  const result = pendingUpdate.then(async () => {
    const storage = await browser.storage.session.get([
      STORAGE_KEY,
      VISIT_COUNTS_KEY,
    ]);
    const recent = (storage[STORAGE_KEY] as RecentTabs | undefined) || {};
    const visitCounts =
      (storage[VISIT_COUNTS_KEY] as VisitCounts | undefined) || {};
    await update(recent, visitCounts);
    await browser.storage.session.set({
      [STORAGE_KEY]: recent,
      [VISIT_COUNTS_KEY]: visitCounts,
    });
  });
  pendingUpdate = result.catch(console.error);
  return result;
}

function addRecentTab(recent: RecentTabs, tabId: number, windowId: number) {
  recent[windowId] = [
    tabId,
    ...(recent[windowId] || []).filter((id) => id !== tabId),
  ].slice(0, RECENT_TAB_LIMIT);
}

export function recordRecentTab(tabId: number, windowId: number) {
  return updateRecentTabs(async (recent, visitCounts) => {
    if (!(await isRecentTabsEnabled())) return;
    addRecentTab(recent, tabId, windowId);
    visitCounts[tabId] = (visitCounts[tabId] || 0) + 1;
  });
}

export async function isRecentTabsEnabled(): Promise<boolean> {
  const storage = await browser.storage.local.get(EStorage.RecentTabs);
  return storage[EStorage.RecentTabs] !== false;
}

export function resetRecentVisits() {
  return updateRecentTabs((recent, visitCounts) => {
    for (const windowId of Object.keys(recent)) delete recent[windowId];
    for (const tabId of Object.keys(visitCounts)) delete visitCounts[tabId];
  });
}

export function resetTabVisitCount(tabId: number) {
  return updateRecentTabs((_recent, visitCounts) => {
    visitCounts[tabId] = 0;
  });
}

export function removeRecentTab(
  tabId: number,
  windowId: number,
  { closed = true } = {},
) {
  return updateRecentTabs((recent, visitCounts) => {
    const remaining = (recent[windowId] || []).filter((id) => id !== tabId);
    if (remaining.length > 0) {
      recent[windowId] = remaining;
    } else {
      delete recent[windowId];
    }
    if (closed) {
      delete visitCounts[tabId];
    }
  });
}

export async function initializeRecentTabs() {
  await updateRecentTabs(async (recent, visitCounts) => {
    if (!(await isRecentTabsEnabled())) return;
    const tabs = await browser.tabs.query({ active: true });
    for (const tab of tabs) {
      if (tab.id != null && tab.windowId != null) {
        addRecentTab(recent, tab.id, tab.windowId);
        visitCounts[tab.id] ??= 1;
      }
    }
  });
}

export async function getRecentTabs(windowId: number) {
  await pendingUpdate;
  const storage = await browser.storage.session.get([
    STORAGE_KEY,
    VISIT_COUNTS_KEY,
  ]);
  const recent = storage[STORAGE_KEY] as RecentTabs | undefined;
  return {
    ids: recent?.[windowId] || [],
    visitCounts: (storage[VISIT_COUNTS_KEY] as VisitCounts | undefined) || {},
  };
}
