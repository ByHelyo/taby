import { TTab } from "./tab.tsx";

export enum EMessageFromScriptType {
  REQUEST_SWITCH_TAB,
  REQUEST_UPDATE_CURRENT_TAB,
  REQUEST_SEARCH_OPEN_TABS,
  REQUEST_SEARCH_BOOKMARKS,
  REQUEST_SEARCH_HISTORY,
  REQUEST_CLOSE_TAB,
  REQUEST_RESET_TAB_VISIT_COUNT,
  REQUEST_RESET_RECENT_VISITS,
}

export interface TMessageFromScript {
  type: EMessageFromScriptType;
  element?: TTab;
  search?: string;
  newTab?: boolean;
}
