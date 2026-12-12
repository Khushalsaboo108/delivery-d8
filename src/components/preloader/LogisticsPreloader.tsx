"use client";

import { useEffect, useRef, useState } from "react";
import TruckIllustration from "./TruckIllustration";
import LocationPin from "./LocationPin";

export const INTRO_SESSION_KEY = "sbe-intro-shown";

// Runs inline in <head>, before the first paint, so returning visitors and
// reduced-motion users never see the overlay flash. It also acts as a
// failsafe: if the JS bundle never hydrates, the overlay is released anyway.
export const introBootScript = `(function(){try{var d=document.documentElement;var skip=sessionStorage.getItem("${INTRO_SESSION_KEY}")==="1"||matchMedia("(prefers-reduced-motion: reduce)").matches;d.setAttribute("data-intro",skip?"done":"play");if(!skip){setTimeout(function(){if(d.getAttribute("data-intro")!=="done"){d.setAttribute("data-intro","done");}},9000);}}catch(e){document.documentElement.setAttribute("data-intro","done");}})();`;

// Must match the CSS drive duration (--intro-drive in globals.css).
const DRIVE_MS = 2600;
// Small beat after arrival so the "Delivered" moment registers.
const ARRIVAL_HOLD_MS = 450;
// Never keep visitors waiting on slow third-party assets beyond this.
const MAX_LOAD_WAIT_MS = 2500;
const REVEAL_MS = 1100;

type Phase = "playing" | "revealing" | "done";

function waitForPageLoad() {
  if (document.readyState === "complete") return Promise.resolve();
  return new Promise<void>((resolve) => {
    window.addEventListener("load", () => resolve(), { once: true });
    setTimeout(resolve, MAX_LOAD_WAIT_MS);
  });
}

function waitForDrive(track: HTMLElement | null) {
  // The drive is a CSS animation that started at first paint — possibly long
  // before React hydrated. `finished` resolves immediately if it already ended.
  const animations = track?.getAnimations?.() ?? [];
  if (animations.length) {
    return Promise.all(animations.map((a) => a.finished)).then(() => undefined);
  }
  const remaining = Math.max(0, DRIVE_MS - performance.now());
  return new Promise<void>((resolve) => setTimeout(resolve, remaining));
}

const STATUS_STEPS = [
  "Picking up your parcel",
  "On the highway",
  "Arriving at destination",
];

export default function LogisticsPreloader() {
  // Initial state matches the server render, so the overlay is in the HTML
  // from the very first byte — no "page first, loader later" flash.
  const [phase, setPhase] = useState<Phase>("playing");
  const trackRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const root = document.documentElement;
    if (root.getAttribute("data-intro") !== "play") {
      setPhase("done");
      return;
    }

    let cancelled = false;
    const timers: ReturnType<typeof setTimeout>[] = [];

    Promise.all([waitForDrive(trackRef.current), waitForPageLoad()]).then(() => {
      if (cancelled) return;
      timers.push(
        setTimeout(() => {
          setPhase("revealing");
          timers.push(
            setTimeout(() => {
              window.sessionStorage.setItem(INTRO_SESSION_KEY, "1");
              root.setAttribute("data-intro", "done");
              setPhase("done");
            }, REVEAL_MS)
          );
        }, ARRIVAL_HOLD_MS)
      );
    });

    return () => {
      cancelled = true;
      timers.forEach(clearTimeout);
    };
  }, []);

  if (phase === "done") return null;

  return (
    <div
      className={`preloader-overlay${phase === "revealing" ? " is-revealing" : ""}`}
      role="presentation"
      aria-hidden="true"
    >
      <div className="preloader-panel preloader-panel-top" />
      <div className="preloader-panel preloader-panel-bottom" />
      <span className="preloader-seam" />

      <div className="preloader-scene">
        <div className="preloader-brand">
          <span className="preloader-brand-name">
            Shree Balaji <strong>Enterprises</strong>
          </span>
          <span className="preloader-brand-tag">Courier · Cargo · Transport</span>
        </div>

        <div className="preloader-lane">
          <div className="preloader-road">
            <span className="preloader-road-dashes" />
            <span className="preloader-road-trail" />
          </div>

          <div className="preloader-truck-track" ref={trackRef}>
            <span className="preloader-speed-lines">
              <i />
              <i />
              <i />
            </span>
            <div className="preloader-truck-body">
              <TruckIllustration className="preloader-truck-img" />
            </div>
          </div>

          <LocationPin className="preloader-pin-position" />
        </div>

        <div className="preloader-status">
          <div className="preloader-counter" />
          <div className="preloader-progress-track">
            <span className="preloader-progress-fill" />
          </div>
          <div className="preloader-steps">
            {STATUS_STEPS.map((step, index) => (
              <span key={step} style={{ animationDelay: `${index * 0.8}s` }}>
                {step}
              </span>
            ))}
            <span className="preloader-step-final">Delivered — welcome!</span>
          </div>
        </div>
      </div>
    </div>
  );
}
