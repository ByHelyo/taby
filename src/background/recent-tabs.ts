import { EStorage } from "../type/misc.ts";
import browser from "webextension-polyfill";

const STORAGE_KEY = "recent_pages";
const ACTIVITY_KEY = "page_open_activity";
const MOST_VISITED_LIMIT = 5;

interface RecentVisit {
  url: string;
  title: string;
  favIconUrl: string;
  lastVisited: number;
}

interface RecentVisits {
  visits: RecentVisit[];
  counts: Record<string, number>;
}

interface Activity {
  tabs: Record<string, string>;
}

interface LegacyWindowVisits {
  visits: Array<Omit<RecentVisit, "lastVisited">>;
  counts: Record<string, number>;
}

let pendingUpdate = Promise.resolve();
let fallbackActivity: Activity = { tabs: {} };

function pageFromTab(tab: browser.Tabs.Tab) {
  return {
    url: tab.url || "",
    title: tab.title || tab.url || "",
    favIconUrl: tab.favIconUrl || "",
  };
}

function isWebPage(url: string) {
  return /^https?:\/\//i.test(url);
}

function removeZeroCountPages(state: RecentVisits) {
  const urls = new Set(
    Object.keys(state.counts).filter((url) => state.counts[url] <= 0),
  );
  if (!urls.size) return false;
  state.visits = state.visits.filter((visit) => !urls.has(visit.url));
  for (const url of urls) delete state.counts[url];
  return true;
}

async function readRecentVisits(): Promise<RecentVisits> {
  const storage = await browser.storage.local.get(STORAGE_KEY);
  if (storage[STORAGE_KEY] !== undefined) {
    const state = storage[STORAGE_KEY] as RecentVisits;
    if (removeZeroCountPages(state)) {
      await browser.storage.local.set({ [STORAGE_KEY]: state });
    }
    return state;
  }

  const state: RecentVisits = { visits: [], counts: {} };
  const session = browser.storage.session;
  let hasLegacyData = false;
  if (session) {
    const legacy: Record<string, unknown> = await session
      .get(["recent_visits", "recent_tabs", "tab_visit_counts"])
      .catch(() => ({}));
    hasLegacyData =
      legacy.recent_visits !== undefined || legacy.recent_tabs !== undefined;
    const tabs = hasLegacyData ? await browser.tabs.query({}) : [];
    const normalWindows = new Set(
      tabs.filter((tab) => !tab.incognito).map((tab) => tab.windowId),
    );
    const savedWindows = legacy.recent_visits as
      Record<string, LegacyWindowVisits> | undefined;
    let rank = 0;
    if (savedWindows) {
      for (const [windowId, window] of Object.entries(savedWindows)) {
        if (!normalWindows.has(Number(windowId))) continue;
        for (const [url, count] of Object.entries(window.counts)) {
          state.counts[url] = (state.counts[url] || 0) + count;
        }
        for (const visit of window.visits) {
          if (!isWebPage(visit.url)) continue;
          state.visits.push({
            url: visit.url,
            title: visit.title,
            favIconUrl: visit.favIconUrl,
            lastVisited: Date.now() - rank++,
          });
        }
      }
    } else if (await isRecentTabsEnabled()) {
      const idsByWindow = legacy.recent_tabs as
        Record<string, number[]> | undefined;
      const counts = (legacy.tab_visit_counts as Record<string, number>) || {};
      for (const tab of tabs) {
        if (tab.incognito || tab.id == null || !tab.url || !isWebPage(tab.url))
          continue;
        if (counts[tab.id] !== undefined) {
          state.counts[tab.url] = (state.counts[tab.url] || 0) + counts[tab.id];
        }
      }
      for (const [windowId, ids] of Object.entries(idsByWindow || {})) {
        if (!normalWindows.has(Number(windowId))) continue;
        for (const id of ids) {
          const tab = tabs.find((tab) => tab.id === id && !tab.incognito);
          if (!tab?.url || !isWebPage(tab.url)) continue;
          state.visits.push({
            ...pageFromTab(tab),
            lastVisited: Date.now() - rank++,
          });
          state.counts[tab.url] ??= 1;
        }
      }
    }
    const seen = new Set<string>();
    state.visits = state.visits.filter((visit) => {
      if (seen.has(visit.url)) return false;
      seen.add(visit.url);
      return true;
    });
  }
  const enabled = await isRecentTabsEnabled();
  if (!hasLegacyData && enabled) {
    const history = await browser.history
      .search({ text: "", startTime: 0, maxResults: 10000 })
      .catch(() => []);
    history.sort((a, b) => (b.lastVisitTime ?? 0) - (a.lastVisitTime ?? 0));
    for (const item of history) {
      if (!item.url || !isWebPage(item.url)) continue;
      state.visits.push({
        url: item.url,
        title: item.title || item.url,
        favIconUrl: "",
        lastVisited: item.lastVisitTime ?? 0,
      });
      state.counts[item.url] = item.visitCount ?? 1;
    }
  }
  removeZeroCountPages(state);
  if (
    !enabled &&
    !hasLegacyData &&
    !state.visits.length &&
    !Object.keys(state.counts).length
  )
    return state;
  // A saved empty list also marks an explicit reset; never seed it from open tabs.
  await browser.storage.local.set({ [STORAGE_KEY]: state });
  return state;
}

async function readActivity(): Promise<Activity> {
  const session = browser.storage.session;
  if (!session) return fallbackActivity;
  try {
    const storage = await session.get(ACTIVITY_KEY);
    return (storage[ACTIVITY_KEY] as Activity | undefined) || fallbackActivity;
  } catch {
    return fallbackActivity;
  }
}

function updateRecentVisits(
  update: (
    state: RecentVisits,
    activity: Activity,
  ) => void | false | Promise<void | false>,
) {
  const result = pendingUpdate.then(async () => {
    const state = await readRecentVisits();
    const activity = await readActivity();
    if ((await update(state, activity)) !== false) {
      await browser.storage.local.set({ [STORAGE_KEY]: state });
    }
    fallbackActivity = activity;
    // Only transient IDs live in session storage. Saved history never depends on it.
    if (browser.storage.session) {
      await browser.storage.session
        .set({ [ACTIVITY_KEY]: activity })
        .catch(() => {});
    }
  });
  pendingUpdate = result.catch(() => {});
  return result;
}

function recordPage(state: RecentVisits, tab: browser.Tabs.Tab) {
  const page = pageFromTab(tab);
  if (!isWebPage(page.url)) return false;
  state.visits = [
    { ...page, lastVisited: Date.now() },
    ...state.visits.filter((visit) => visit.url !== page.url),
  ];
  state.counts[page.url] = (state.counts[page.url] || 0) + 1;
}

export async function isRecentTabsEnabled(): Promise<boolean> {
  const storage = await browser.storage.local.get(EStorage.RecentTabs);
  return storage[EStorage.RecentTabs] === true;
}

export function updateRecentTab(tab: browser.Tabs.Tab, navigation: boolean) {
  return updateRecentVisits(async (state, activity) => {
    if (tab.incognito || tab.id == null) return false;
    const previousUrl = activity.tabs[tab.id];
    if (navigation) activity.tabs[tab.id] = tab.url || "";
    if (!(await isRecentTabsEnabled())) return false;
    // Creation and URL-update events can describe the same page opening.
    if (navigation && previousUrl !== tab.url) return recordPage(state, tab);
    const previous = state.visits.find((visit) => visit.url === tab.url);
    if (!previous) return false;
    Object.assign(previous, pageFromTab(tab));
  });
}

export function removeRecentTab(tabId: number) {
  return updateRecentVisits((_state, activity) => {
    delete activity.tabs[tabId];
    return false;
  });
}

export function deleteVisitedPage(url: string) {
  return updateRecentVisits((state) => {
    state.visits = state.visits.filter((visit) => visit.url !== url);
    delete state.counts[url];
  });
}

export function resetRecentVisits() {
  return updateRecentVisits((state) => {
    state.visits = [];
    state.counts = {};
  });
}

export function initializeRecentTabs() {
  return updateRecentVisits(async (_state, activity): Promise<false> => {
    const tabs = await browser.tabs.query({});
    activity.tabs = {};
    for (const tab of tabs) {
      if (!tab.incognito && tab.id != null) {
        activity.tabs[tab.id] = tab.url || "";
      }
    }
    return false;
  });
}

export async function getRecentTabs() {
  let visits: Array<RecentVisit & { visitCount: number }> = [];
  await updateRecentVisits((state) => {
    visits = state.visits
      .filter((visit) => (state.counts[visit.url] ?? 1) > 0)
      .sort(
        (a, b) =>
          (state.counts[b.url] ?? 1) - (state.counts[a.url] ?? 1) ||
          b.lastVisited - a.lastVisited,
      )
      .slice(0, MOST_VISITED_LIMIT)
      .map((visit) => ({
        ...visit,
        visitCount: state.counts[visit.url] ?? 1,
      }));
    return false;
  });
  return visits;
}
