import { driver, type DriveStep } from "driver.js";
import "driver.js/dist/driver.css";
import "./tour.css";

const STEPS: DriveStep[] = [
  {
    element: '[data-tour="prompt"]',
    popover: {
      title: "Describe your app",
      description: "Say what it's for and who uses it. Doth plans it, builds it and runs it next to the chat.",
      side: "bottom",
      align: "center",
      showButtons: ["next", "close"],
    },
  },
  {
    element: '[data-tour="mode"]',
    popover: {
      title: "Plan first, or start now",
      description: "Strategize shows you the plan before anything is built. Work starts building straight away.",
      side: "bottom",
      align: "start",
    },
  },
  {
    element: '[data-tour="projects"]',
    popover: {
      title: "Your apps and templates",
      description: "Every app you build lands here. Open one to keep refining it, or start from a template.",
      side: "top",
      align: "start",
    },
  },
  {
    element: '[data-tour="workspace"]',
    popover: {
      title: "Workspace and credits",
      description: "Keep clients or teams in separate workspaces and invite people to them. Credits show how much AI you have left today.",
      side: "right",
      align: "start",
    },
  },
  {
    element: '[data-tour="account"]',
    popover: {
      title: "Settings and help",
      description: "Your account settings live here. You can take this tour again from this menu at any time.",
      side: "right",
      align: "end",
    },
  },
];

// ponytail: "seen" lives in this browser only, so the tour shows again on a new device. Move it to the
// user's profile once the API stores onboarding state.
const seenKey = (userId: string) => `doth_tour_seen:${userId}`;
const REPLAY_KEY = "doth_tour_replay";

/** "Take the tour" from another page: the dashboard plays it on arrival. */
export const requestTourReplay = () => sessionStorage.setItem(REPLAY_KEY, "1");
export const shouldShowTour = (userId: string) =>
  sessionStorage.getItem(REPLAY_KEY) !== null || localStorage.getItem(seenKey(userId)) === null;

// The phone sidebar is slid off-canvas rather than removed, so "on screen" means inside the viewport.
const onScreen = (el: Element | null) => {
  const r = el?.getBoundingClientRect();
  return !!r && r.width > 0 && r.right > 0 && r.left < window.innerWidth;
};

/** Walks the dashboard, skipping anchors that are not on screen (the sidebar on phones). */
export function startDashboardTour(userId: string) {
  const steps = STEPS.filter((s) => onScreen(document.querySelector(s.element as string)));
  sessionStorage.removeItem(REPLAY_KEY);
  if (!steps.length) return;
  const tour = driver({
    steps,
    showProgress: true,
    progressText: "{{current}} of {{total}}",
    nextBtnText: "Next",
    prevBtnText: "Back",
    doneBtnText: "Start building",
    popoverClass: "doth-tour",
    stagePadding: 6,
    stageRadius: 12,
    onDestroyed: () => localStorage.setItem(seenKey(userId), new Date().toISOString()),
  });
  tour.drive();
}
