import { normalizeResultCount } from "../lib/result-count.ts";
import { EStorage } from "../type/misc.ts";
import browser from "webextension-polyfill";

const STORAGE_KEY = "recent_open_tab_activity";

interface Activity {
  tabs: Record<string, number>;
  lastViewed: number;
}

type AccessedTab = browser.Tabs.Tab & { lastAccessed?: number };

let fallbackActivity: Activity = { tabs: {}, lastViewed: 0 };
let pendingUpdate = Promise.resolve();

async function isEnabled() {
  const storage = await browser.storage.local.get(EStorage.RecentOpenTabs);
  return storage[EStorage.RecentOpenTabs] === true;
}

function updateActivity(
  update: (activity: Activity) => void | false | Promise<void | false>,
) {
  const result = pendingUpdate.then(async () => {
    let activity = fallbackActivity;
    const session = browser.storage.session;
    if (session) {
      const storage: Record<string, unknown> = await session
        .get(STORAGE_KEY)
        .catch(() => ({}));
      activity = (storage[STORAGE_KEY] as Activity | undefined) || activity;
    }
    const changed = (await update(activity)) !== false;
    fallbackActivity = activity;
    if (changed && session) {
      await session.set({ [STORAGE_KEY]: activity }).catch(() => {});
    }
  });
  pendingUpdate = result.catch(() => {});
  return result;
}

export function recordRecentOpenTab(tabId: number) {
  const snapshot = browser.tabs.get(tabId).catch(() => undefined);
  return updateActivity(async (activity) => {
    const tab = await snapshot;
    if (!tab || tab.incognito || !(await isEnabled())) return false;
    activity.lastViewed = Math.max(Date.now(), activity.lastViewed + 1);
    activity.tabs[tabId] = activity.lastViewed;
  });
}

export function removeRecentOpenTab(tabId: number) {
  return updateActivity((activity) => {
    if (!(tabId in activity.tabs)) return false;
    delete activity.tabs[tabId];
  });
}

export async function getRecentOpenTabs(tabs: AccessedTab[]) {
  const storage = await browser.storage.local.get([
    EStorage.RecentOpenTabs,
    EStorage.RecentOpenTabCount,
  ]);
  if (storage[EStorage.RecentOpenTabs] !== true) return [];
  const count = normalizeResultCount(storage[EStorage.RecentOpenTabCount]);
  let recent: AccessedTab[] = [];
  await updateActivity((activity) => {
    const lastViewed = (tab: AccessedTab) =>
      Math.max(
        tab.id != null ? (activity.tabs[tab.id] ?? 0) : 0,
        tab.lastAccessed ?? 0,
      );
    recent = tabs
      .filter(
        (tab) =>
          tab.id != null &&
          !tab.incognito &&
          (tab.active || lastViewed(tab) > 0),
      )
      .sort(
        (a, b) =>
          Number(b.active) - Number(a.active) || lastViewed(b) - lastViewed(a),
      )
      .slice(0, count);
    return false;
  });
  return recent;
}
