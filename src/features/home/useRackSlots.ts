"use client";

import { useEffect, type RefObject } from "react";

interface RackTray {
  label: string;
  tag: string;
  kind: "compute" | "switch" | "cooling" | "mgmt" | "psu";
  active: boolean;
}

const RACK_TRAYS: RackTray[] = [
  { label: "GB200·T00", tag: "9×GPU", kind: "compute", active: true },
  { label: "GB200·T01", tag: "9×GPU", kind: "compute", active: true },
  { label: "GB200·T02", tag: "9×GPU", kind: "compute", active: true },
  { label: "GB200·T03", tag: "9×GPU", kind: "compute", active: true },
  { label: "GB200·T04", tag: "9×GPU", kind: "compute", active: true },
  { label: "GB200·T05", tag: "9×GPU", kind: "compute", active: true },
  { label: "GB200·T06", tag: "9×GPU", kind: "compute", active: true },
  { label: "GB200·T07", tag: "9×GPU", kind: "compute", active: true },
  { label: "NVSwitch·00", tag: "FABRIC", kind: "switch", active: true },
  { label: "NVSwitch·01", tag: "FABRIC", kind: "switch", active: true },
  { label: "IB·HCA·00", tag: "400G", kind: "switch", active: true },
  { label: "IB·HCA·01", tag: "400G", kind: "switch", active: true },
  { label: "CDU·LOOP", tag: "LIQUID", kind: "cooling", active: true },
  { label: "BMC·IPMI", tag: "OOB", kind: "mgmt", active: false },
  { label: "PSU·48V·A", tag: "N+1", kind: "psu", active: false },
  { label: "PSU·48V·B", tag: "N+1", kind: "psu", active: false },
];

const SLOT_DELAYS = [
  "0s", "0.28s", "0.56s", "0.84s", "1.12s", "1.4s", "1.68s", "1.96s",
  "0.18s", "0.48s", "0.78s", "1.08s", "1.38s", "1.66s", "1.94s", "2.22s",
];

export function useRackSlots(frontRef: RefObject<HTMLDivElement | null>) {
  useEffect(() => {
    const front = frontRef.current;
    if (!front) return;
    front.innerHTML = "";

    RACK_TRAYS.forEach((tray, i) => {
      const slot = document.createElement("div");
      slot.className = `rack-slot rack-kind-${tray.kind}${tray.active ? " active" : ""}`;
      slot.style.setProperty("--d", SLOT_DELAYS[i % SLOT_DELAYS.length]);

      const label = document.createElement("span");
      label.className = "rack-slot-label";
      label.textContent = tray.label;

      const meta = document.createElement("span");
      meta.className = "rack-slot-meta";

      const tag = document.createElement("span");
      tag.className = "rack-slot-tag";
      tag.textContent = tray.tag;

      const led = document.createElement("span");
      led.className = "rack-slot-led";
      led.setAttribute("aria-hidden", "true");

      meta.appendChild(tag);
      meta.appendChild(led);
      slot.appendChild(label);
      slot.appendChild(meta);
      front.appendChild(slot);
    });

    const id = window.setInterval(() => {
      const leds = front.querySelectorAll<HTMLSpanElement>(".rack-slot.active .rack-slot-led");
      leds.forEach((led) => {
        if (Math.random() < 0.22) {
          led.dataset.blink = "1";
          window.setTimeout(() => {
            delete led.dataset.blink;
          }, 90 + Math.random() * 140);
        }
      });
    }, 900);

    return () => {
      window.clearInterval(id);
      front.innerHTML = "";
    };
  }, [frontRef]);
}
