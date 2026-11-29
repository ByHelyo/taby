export const enum ESelectedGroup {
  Tab,
  Bookmarks,
  History,
  Settings,
}

export enum EStorage {
  Appearance = "appearance",
  PopupWindow = "popup_window",
  Scroll = "scroll",
  RecentTabs = "recent_tabs_enabled",
  RecentOpenTabs = "recent_open_tabs_enabled",
  RecentOpenTabCount = "recent_open_tab_count",
  ShowUrls = "show_urls",
}

export enum EPopupWindow {
  Fixed = "fixed",
  UnFixed = "unfixed",
}

export enum EAppearance {
  Light = "light",
  Dark = "dark",
  MidnightBlue = "midnight-blue",
  VioletAbyss = "violet-abyss",
  DeepCharcoal = "deep-charcoal",
}

export enum EScroll {
  Default = "default",
  Reversed = "reversed",
}
