import { area } from "../../messages";
import type { Plural } from "../../format";

/** Words every screen uses: the plain buttons, the pickers, relative time. */
export const sharedText = area("shared", {
  cancel: "Cancel",
  close: "Close",
  save: "Save",
  delete: "Delete",
  undo: "Undo",
  search: "Search",
  clearSearch: "Clear search",
  rename: "Rename",
  done: "Done",
  back: "Back",
  next: "Next",
  tryAgain: "Try again",
  unknownError: "Unknown error",
  justNow: "just now",
  /** A progress bar with no better name, for screen readers. */
  progress: "Progress",
  /** A text field with nothing in it, read out by screen readers. */
  empty: "empty",
  clickToEdit: "Click to edit",
  /** For screen readers: the corner toasts appear in, and a toast's ×. */
  notifications: "Notifications",
  closeToast: "Close toast",
  sidebar: "Sidebar",
  sidebarBlurb: "Displays the mobile sidebar.",
  toggleSidebar: "Toggle Sidebar",
  resizePanel: "Resize panel",
  resizeHint: "Drag to resize · double-click to reset",
  resizePanels: "Resize the panels",
  resizePanelsHint: "Drag to resize; double-click to put it back",
  /** The pills over a list, for screen readers: "Model: ACE-Step. Change." */
  changeFilter: "{label}: {value}. Change.",
  filterBy: "Filter by {label}",
  changeSort: "Sort: {current}. Change.",
  clearNamed: "Clear {label}",
  choose: "Choose…",
  nothingMatches: "Nothing matches",
  /** Undo toasts, when the request behind one fails (lib/undo.ts). */
  didNotGoThrough: "That didn't go through",
  couldNotUndo: "Couldn't undo that",
  downloadFailed: "Download failed ({status})",
  sounds: { one: "{count} sound", other: "{count} sounds" } as Plural,
});
