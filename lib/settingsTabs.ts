export type Tab = "campaign" | "look" | "design" | "treepage" | "intake" | "gifts" | "sponsors" | "safety" | "team" | "account" | "golive" | "platform";
export const TAB_IDS: Tab[] = ["campaign", "look", "design", "treepage", "intake", "gifts", "sponsors", "safety", "team", "account", "golive", "platform"];
export const isTab = (t: unknown): t is Tab => TAB_IDS.includes(t as Tab);
