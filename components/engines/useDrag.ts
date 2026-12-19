"use client";
// Pointer drag for any input (finger or pen): the element follows the pointer with a transform;
// on release `onDrop` decides whether it stays, otherwise it slides back.
import { useRef, useState } from "react";

export function useDrag(onDrop: (x: number, y: number) => boolean, disabled = false) {
  const [off, setOff] = useState<[number, number]>([0, 0]);
  const [dragging, setDragging] = useState(false);
  const start = useRef<[number, number] | null>(null);
  const pid = useRef<number | null>(null);

  const handlers = {
    onPointerDown: (e: React.PointerEvent) => {
      if (disabled || pid.current !== null) return;
      pid.current = e.pointerId;
      try {
        (e.currentTarget as Element).setPointerCapture(e.pointerId);
      } catch {
        /* synthetic or lost pointer */
      }
      start.current = [e.clientX, e.clientY];
      setDragging(true);
    },
    onPointerMove: (e: React.PointerEvent) => {
      if (pid.current !== e.pointerId || !start.current) return;
      setOff([e.clientX - start.current[0], e.clientY - start.current[1]]);
    },
    onPointerUp: (e: React.PointerEvent) => {
      if (pid.current !== e.pointerId) return;
      pid.current = null;
      start.current = null;
      setDragging(false);
      if (!onDrop(e.clientX, e.clientY)) setOff([0, 0]);
    },
    onPointerCancel: () => {
      pid.current = null;
      start.current = null;
      setDragging(false);
      setOff([0, 0]);
    },
  };
  const style = {
    transform: `translate(${off[0]}px, ${off[1]}px)`,
    transition: dragging ? "none" : "transform 250ms ease-out",
    touchAction: "none" as const,
    zIndex: dragging ? 20 : undefined,
  };
  return { handlers, style, dragging };
}

/** Is a screen point inside an element? */
export function hit(el: Element | null, x: number, y: number): boolean {
  if (!el) return false;
  const r = el.getBoundingClientRect();
  return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}
