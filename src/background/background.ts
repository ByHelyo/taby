import { TMessageFromScript, EMessageFromScriptType } from "../type/message.ts";
import { EAppearance, EPopupWindow, EScroll, EStorage } from "../type/misc.ts";
import {
  handleDuplicateTab,
  handleRequestCloseTab,
  handleRequestSearchBookmarks,
  handleRequestSearchHistory,
  handleRequestSearchOpenTabs,
  handleRequestSwitchTab,
  handleRequestUpdateCurrentTab,
} from "./handler.ts";
import {
  recordRecentOpenTab,
  removeRecentOpenTab,
} from "./recent-open-tabs.ts";
import {
  initializeRecentTabs,
  removeRecentTab,
  deleteVisitedPage,
  resetRecentVisits,
  updateRecentTab,
} from "./recent-tabs.ts";
import browser from "webextension-polyfill";

browser.tabs.onActivated.addListener(({ tabId }) => {
  void recordRecentOpenTab(tabId).catch(console.error);
});

browser.tabs.onCreated.addListener((tab) => {
  void updateRecentTab(tab, true).catch(console.error);
});

browser.tabs.onRemoved.addListener((tabId) => {
  void removeRecentTab(tabId).catch(console.error);
  void removeRecentOpenTab(tabId).catch(console.error);
});

browser.tabs.onUpdated.addListener((_tabId, changes, tab) => {
  if (changes.url || changes.title || changes.favIconUrl !== undefined) {
    void updateRecentTab(tab, changes.url !== undefined).catch(console.error);
  }
});

browser.runtime.onStartup.addListener(() => {
  void initializeRecentTabs().catch(console.error);
});

browser.runtime.onInstalled.addListener(async function () {
  await browser.storage.local
    .get([
      EStorage.Appearance,
      EStorage.PopupWindow,
      EStorage.Scroll,
      EStorage.RecentTabs,
    ])
    .then(async function (storage) {
      const promises = [];
      if (!storage[EStorage.Appearance]) {
        promises.push(
          browser.storage.local.set({
            [EStorage.Appearance]: EAppearance.Light,
          }),
        );
      }
      if (!storage[EStorage.PopupWindow]) {
        promises.push(
          browser.storage.local.set({
            [EStorage.PopupWindow]: EPopupWindow.Fixed,
          }),
        );
      }
      if (!storage[EStorage.Scroll]) {
        promises.push(
          browser.storage.local.set({
            [EStorage.Scroll]: EScroll.Default,
          }),
        );
      }
      if (storage[EStorage.RecentTabs] === undefined) {
        promises.push(
          browser.storage.local.set({ [EStorage.RecentTabs]: false }),
        );
      }

      await Promise.all(promises);
    });
  await initializeRecentTabs().catch(console.error);
});

browser.commands.onCommand.addListener(async function (command: string) {
  switch (command) {
    case "DUPLICATE_TAB":
      await handleDuplicateTab();
      break;
  }
});

browser.runtime.onMessage.addListener(async function (message: unknown) {
  const request = message as TMessageFromScript;
  switch (request.type) {
    case EMessageFromScriptType.REQUEST_SWITCH_TAB:
      if (request.element) {
        await handleRequestSwitchTab(request.element);
      }
      break;
    case EMessageFromScriptType.REQUEST_SEARCH_OPEN_TABS:
      if (request.search !== undefined) {
        return await handleRequestSearchOpenTabs(request.search);
      }
      break;
    case EMessageFromScriptType.REQUEST_SEARCH_BOOKMARKS:
      if (request.search !== undefined) {
        return await handleRequestSearchBookmarks(request.search as string);
      }
      break;
    case EMessageFromScriptType.REQUEST_UPDATE_CURRENT_TAB:
      if (request.element) {
        await handleRequestUpdateCurrentTab(request.element, {
          newTab: request.newTab || false,
        });
      }
      break;
    case EMessageFromScriptType.REQUEST_SEARCH_HISTORY:
      if (request.search != undefined) {
        return await handleRequestSearchHistory(request.search);
      }
      break;
    case EMessageFromScriptType.REQUEST_CLOSE_TAB:
      if (request.element) {
        await handleRequestCloseTab(request.element);
      }
      break;
    case EMessageFromScriptType.REQUEST_RESET_TAB_VISIT_COUNT:
      if (request.element?.url) {
        await deleteVisitedPage(request.element.url);
      }
      break;
    case EMessageFromScriptType.REQUEST_RESET_RECENT_VISITS:
      await resetRecentVisits();
      break;
  }
});
