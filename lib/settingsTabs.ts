export type Tab = "campaign" | "look" | "design" | "treepage" | "intake" | "gifts" | "sponsors" | "safety" | "team" | "account" | "golive" | "platform";
export const TAB_IDS: Tab[] = ["campaign", "look", "design", "treepage", "intake", "gifts", "sponsors", "safety", "team", "account", "golive", "platform"];
export const isTab = (t: unknown): t is Tab => TAB_IDS.includes(t as Tab);

/** Tabs that define the campaign itself. They stay hidden, and their settings unchangeable, until the code is entered. */
export const LOCKED_TABS: Tab[] = ["campaign", "look", "design", "treepage", "intake", "platform"];
export const isLockedTab = (t: Tab) => LOCKED_TABS.includes(t);
