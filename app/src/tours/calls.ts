/** Calls: the hub, where you pick who to talk to. */

import type { Tour } from "./types";

export const callsTour: Tour = {
  id: "calls",
  title: "Call Santa",
  summary: "Live voice calls with characters. Find it under Tools.",
  since: "0.11.0",
  at: (pathname) => pathname === "/calls",
  start: "/calls",
  needs: "Open Calls from Tools to take this tour.",
  steps: [
    {
      target: "calls-status",
      title: "Set up once",
      body: "Calls need Windows and an NVIDIA GPU. The first time, press Set up calls to download the models.",
      side: "bottom",
    },
    {
      target: "calls-characters",
      title: "Pick who to call",
      body: "Santa is built in. Press the phone on a card to call, and wear headphones so they don't hear themselves.",
      side: "top",
    },
    {
      target: "calls-new",
      title: "Make your own",
      body: "Write who they are and pick one of your voices.",
      side: "bottom",
    },
  ],
};
