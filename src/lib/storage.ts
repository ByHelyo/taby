import browser from "webextension-polyfill";
import { ResultCount } from "~/lib/result-count";
import { EAppearance, EPopupWindow, EScroll, EStorage } from "~/type/misc";

export const handleSelectAppearance = async function (theme: EAppearance) {
  await browser.storage.local.set({ [EStorage.Appearance]: theme });
};

export const handleSelectPopupWindow = async function (variant: EPopupWindow) {
  await browser.storage.local.set({ [EStorage.PopupWindow]: variant });
};

export const handleSelectScroll = async function (value: EScroll) {
  await browser.storage.local.set({ [EStorage.Scroll]: value });
};

export const handleSelectRecentTabs = async function (enabled: boolean) {
  await browser.storage.local.set({ [EStorage.RecentTabs]: enabled });
};

export const handleSelectRecentOpenTabs = async function (enabled: boolean) {
  await browser.storage.local.set({ [EStorage.RecentOpenTabs]: enabled });
};

export const handleSelectRecentOpenTabCount = async function (
  count: ResultCount,
) {
  await browser.storage.local.set({ [EStorage.RecentOpenTabCount]: count });
};

export const handleSelectShowUrls = async function (enabled: boolean) {
  await browser.storage.local.set({ [EStorage.ShowUrls]: enabled });
};
