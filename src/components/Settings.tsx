import { Separator } from "./ui/separator";
import { useEffect, useState } from "react";
import browser from "webextension-polyfill";
import { Label } from "~/components/ui/label";
import { ScrollArea } from "~/components/ui/scroll-area";
import { Switch } from "~/components/ui/switch";
import {
  RESULT_COUNTS,
  ResultCount,
  normalizeResultCount,
} from "~/lib/result-count";
import {
  handleSelectAppearance,
  handleSelectPopupWindow,
  handleSelectScroll,
  handleSelectRecentTabs,
  handleSelectRecentOpenTabs,
  handleSelectRecentOpenTabCount,
  handleSelectShowUrls,
} from "~/lib/storage";
import { EMessageFromScriptType } from "~/type/message.ts";
import { EAppearance, EPopupWindow, EStorage, EScroll } from "~/type/misc";

function Settings() {
  const [theme, setTheme] = useState<EAppearance>(EAppearance.Light);
  const [isFixed, setIsFixed] = useState<EPopupWindow>(EPopupWindow.Fixed);
  const [scroll, setScroll] = useState<EScroll>(EScroll.Default);
  const [showUrls, setShowUrls] = useState(true);
  const [updatingShowUrls, setUpdatingShowUrls] = useState(false);
  const [showUrlsError, setShowUrlsError] = useState("");
  const [recentTabsEnabled, setRecentTabsEnabled] = useState(false);
  const [recentOpenTabsEnabled, setRecentOpenTabsEnabled] = useState(false);
  const [recentOpenTabCount, setRecentOpenTabCount] = useState<ResultCount>(5);
  const [updatingRecentOpenTabs, setUpdatingRecentOpenTabs] = useState(false);
  const [updatingRecentOpenTabCount, setUpdatingRecentOpenTabCount] =
    useState(false);
  const [recentOpenTabsError, setRecentOpenTabsError] = useState("");
  const [updatingRecentTabs, setUpdatingRecentTabs] = useState(false);
  const [resettingVisits, setResettingVisits] = useState(false);
  const [recentTabsStatus, setRecentTabsStatus] = useState<{
    text: string;
    error: boolean;
  } | null>(null);

  useEffect(() => {
    browser.storage.local
      .get([
        EStorage.Appearance,
        EStorage.PopupWindow,
        EStorage.Scroll,
        EStorage.RecentTabs,
        EStorage.RecentOpenTabs,
        EStorage.RecentOpenTabCount,
        EStorage.ShowUrls,
      ])
      .then((storage) => {
        setTheme(
          (storage[EStorage.Appearance] as EAppearance) || EAppearance.Light,
        );
        setIsFixed(
          (storage[EStorage.PopupWindow] as EPopupWindow) ||
            EPopupWindow.UnFixed,
        );
        setScroll((storage[EStorage.Scroll] as EScroll) || EScroll.Default);
        setRecentTabsEnabled(storage[EStorage.RecentTabs] === true);
        setRecentOpenTabsEnabled(storage[EStorage.RecentOpenTabs] === true);
        setRecentOpenTabCount(
          normalizeResultCount(storage[EStorage.RecentOpenTabCount]),
        );
        setShowUrls(storage[EStorage.ShowUrls] !== false);
      });
  }, []);

  const updateTheme = async (value: EAppearance) => {
    setTheme(value);
    await handleSelectAppearance(value);
  };

  const updateIsFixed = async (value: EPopupWindow) => {
    setIsFixed(value);
    await handleSelectPopupWindow(value);
  };

  const updateScroll = async (value: EScroll) => {
    setScroll(value);
    await handleSelectScroll(value);
  };

  const updateRecentTabs = async (enabled: boolean) => {
    setUpdatingRecentTabs(true);
    setRecentTabsStatus(null);
    try {
      await handleSelectRecentTabs(enabled);
      setRecentTabsEnabled(enabled);
    } catch {
      setRecentTabsStatus({
        text: "Couldn’t save the most visited pages setting. Try again.",
        error: true,
      });
    } finally {
      setUpdatingRecentTabs(false);
    }
  };

  const updateShowUrls = async (enabled: boolean) => {
    setUpdatingShowUrls(true);
    setShowUrlsError("");
    try {
      await handleSelectShowUrls(enabled);
      setShowUrls(enabled);
    } catch {
      setShowUrlsError("Couldn’t save the URL display setting. Try again.");
    } finally {
      setUpdatingShowUrls(false);
    }
  };

  const updateRecentOpenTabs = async (enabled: boolean) => {
    setUpdatingRecentOpenTabs(true);
    setRecentOpenTabsError("");
    try {
      await handleSelectRecentOpenTabs(enabled);
      setRecentOpenTabsEnabled(enabled);
    } catch {
      setRecentOpenTabsError(
        "Couldn’t save the recent tabs setting. Try again.",
      );
    } finally {
      setUpdatingRecentOpenTabs(false);
    }
  };

  const resetRecentVisits = async () => {
    setResettingVisits(true);
    setRecentTabsStatus(null);
    try {
      await browser.runtime.sendMessage({
        type: EMessageFromScriptType.REQUEST_RESET_RECENT_VISITS,
      });
      setRecentTabsStatus({ text: "Visits reset.", error: false });
    } catch {
      setRecentTabsStatus({
        text: "Couldn’t reset visits. Try again.",
        error: true,
      });
    } finally {
      setResettingVisits(false);
    }
  };

  const updateRecentOpenTabCount = async (count: ResultCount) => {
    setUpdatingRecentOpenTabCount(true);
    setRecentOpenTabsError("");
    try {
      await handleSelectRecentOpenTabCount(count);
      setRecentOpenTabCount(count);
    } catch {
      setRecentOpenTabsError("Couldn’t save the recent tab count. Try again.");
    } finally {
      setUpdatingRecentOpenTabCount(false);
    }
  };

  return (
    <ScrollArea className="h-full">
      <div className="space-y-6 p-6">
        <h1 className="text-xl font-bold">General</h1>
        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between space-x-4">
            <Label htmlFor="theme-select">Theme</Label>
            <select
              id="theme-select"
              value={theme}
              onChange={(e) => updateTheme(e.target.value as EAppearance)}
              className="border-input bg-background ring-offset-background focus:ring-ring w-[180px] rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
            >
              <option value={EAppearance.Light}>Light</option>
              <option value={EAppearance.Dark}>Dark</option>
              <option value={EAppearance.DeepCharcoal}>Deep Charcoal</option>
              <option value={EAppearance.MidnightBlue}>Midnight Blue</option>
              <option value={EAppearance.VioletAbyss}>Violet Abyss</option>
            </select>
          </div>
          <p className="text-muted-foreground text-sm">
            Choose between light and dark mode for the application interface.
          </p>
        </div>

        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between space-x-4">
            <Label htmlFor="scroll-select">Scroll Behavior</Label>
            <select
              id="scroll-select"
              value={scroll}
              onChange={(e) => updateScroll(e.target.value as EScroll)}
              className="border-input bg-background ring-offset-background focus:ring-ring w-[180px] rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-hidden"
            >
              <option value={EScroll.Default}>Default</option>
              <option value={EScroll.Reversed}>Reversed</option>
            </select>
          </div>
          <p className="text-muted-foreground text-sm">
            Choose the scrolling behavior for the application.
          </p>
        </div>

        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="show-urls">Show URLs</Label>
            <Switch
              id="show-urls"
              checked={showUrls}
              disabled={updatingShowUrls}
              onCheckedChange={updateShowUrls}
              aria-describedby="show-urls-description"
            />
          </div>
          <p
            id="show-urls-description"
            className="text-muted-foreground text-sm"
          >
            Display page URLs next to titles.
          </p>
          {showUrlsError && (
            <p role="alert" className="text-muted-foreground text-sm">
              {showUrlsError}
            </p>
          )}
        </div>

        <Separator />

        <h1 className="text-xl font-bold">Recent tabs</h1>

        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="recent-open-tabs">Recent tabs</Label>
            <Switch
              id="recent-open-tabs"
              checked={recentOpenTabsEnabled}
              disabled={updatingRecentOpenTabs || updatingRecentOpenTabCount}
              onCheckedChange={updateRecentOpenTabs}
              aria-describedby="recent-open-tabs-description"
            />
          </div>
          <p
            id="recent-open-tabs-description"
            className="text-muted-foreground text-sm"
          >
            Show recently viewed open tabs in this window.
          </p>
          <div className="flex items-center justify-between space-x-4">
            <Label htmlFor="recent-open-tab-count">Tabs to show</Label>
            <select
              id="recent-open-tab-count"
              value={recentOpenTabCount}
              disabled={updatingRecentOpenTabs || updatingRecentOpenTabCount}
              onChange={(event) =>
                updateRecentOpenTabCount(
                  normalizeResultCount(Number(event.target.value)),
                )
              }
              className="border-input bg-background ring-offset-background focus:ring-ring w-[80px] rounded-md border px-3 py-2 text-sm focus:ring-2 focus:ring-offset-2 focus:outline-hidden disabled:opacity-50"
            >
              {RESULT_COUNTS.map((count) => (
                <option key={count} value={count}>
                  {count}
                </option>
              ))}
            </select>
          </div>
          {recentOpenTabsError && (
            <p role="alert" className="text-muted-foreground text-sm">
              {recentOpenTabsError}
            </p>
          )}
        </div>

        <Separator />

        <h1 className="text-xl font-bold">Most visited pages</h1>

        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="recent-tabs">Most visited pages</Label>
            <Switch
              id="recent-tabs"
              checked={recentTabsEnabled}
              disabled={updatingRecentTabs}
              onCheckedChange={updateRecentTabs}
              aria-describedby="recent-tabs-description"
            />
          </div>
          <p
            id="recent-tabs-description"
            className="text-muted-foreground text-sm"
          >
            Show up to 5 most visited pages.
          </p>
        </div>

        <div className="flex flex-col space-y-2">
          <button
            type="button"
            className="border-input hover:bg-secondary focus:ring-ring self-start rounded-md border px-3 py-2 text-sm focus:ring-2 focus:outline-none disabled:opacity-50"
            disabled={resettingVisits}
            onClick={resetRecentVisits}
          >
            {resettingVisits ? "Resetting…" : "Reset visits"}
          </button>
          {recentTabsStatus && (
            <p
              role={recentTabsStatus.error ? "alert" : "status"}
              className="text-muted-foreground text-sm"
            >
              {recentTabsStatus.text}
            </p>
          )}
        </div>

        <Separator />

        <h1 className="text-xl font-bold">Popup</h1>

        <div className="flex flex-col space-y-2">
          <div className="flex items-center justify-between">
            <Label htmlFor="fixed-mode">Fixed Popup</Label>
            <Switch
              id="fixed-mode"
              checked={isFixed === EPopupWindow.Fixed}
              onCheckedChange={(checked) => {
                updateIsFixed(
                  checked ? EPopupWindow.Fixed : EPopupWindow.UnFixed,
                );
              }}
            />
          </div>
          <p className="text-muted-foreground text-sm">
            Fixed displays the popup at its maximum size. Floating displays the
            popup at its minimum size.
          </p>
        </div>
      </div>
    </ScrollArea>
  );
}

export default Settings;
