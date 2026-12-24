"use client";
// Drag things with the pen or a finger. One pointer at a time, so a resting palm does not interfere.
import { useRef, useState, type PointerEvent } from "react";
import { CONFIG } from "@/lib/config";

type Point = { x: number; y: number };

export function useDrag({ onTap, onDrop }: {
  onTap: (id: number) => void;
  /** `at` is the center of the dragged thing on the screen. */
  onDrop: (id: number, at: Point) => void;
}) {
  const active = useRef<{ id: number; pointer: number; from: Point; center: Point; moved: boolean } | null>(null);
  const [drag, setDrag] = useState<{ id: number; dx: number; dy: number } | null>(null);

  const bind = (id: number) => ({
    onPointerDown: (e: PointerEvent<HTMLElement>) => {
      if (active.current) return;
      const r = e.currentTarget.getBoundingClientRect();
      e.currentTarget.setPointerCapture(e.pointerId);
      active.current = { id, pointer: e.pointerId, from: { x: e.clientX, y: e.clientY }, center: { x: r.left + r.width / 2, y: r.top + r.height / 2 }, moved: false };
      setDrag({ id, dx: 0, dy: 0 });
    },
    onPointerMove: (e: PointerEvent<HTMLElement>) => {
      const a = active.current;
      if (!a || a.pointer !== e.pointerId) return;
      const dx = e.clientX - a.from.x, dy = e.clientY - a.from.y;
      if (Math.hypot(dx, dy) >= CONFIG.input.dragMinPx) a.moved = true;
      setDrag({ id: a.id, dx, dy });
    },
    onPointerUp: (e: PointerEvent<HTMLElement>) => {
      const a = active.current;
      if (!a || a.pointer !== e.pointerId) return;
      active.current = null;
      setDrag(null);
      if (a.moved) onDrop(a.id, { x: a.center.x + e.clientX - a.from.x, y: a.center.y + e.clientY - a.from.y });
      else onTap(a.id);
    },
    onPointerCancel: (e: PointerEvent<HTMLElement>) => {
      if (active.current?.pointer !== e.pointerId) return;
      active.current = null;
      setDrag(null);
    },
  });

  /** Follows the pointer while dragged; glides back when let go. */
  const styleOf = (id: number) => drag?.id === id
    ? { transform: `translate(${drag.dx}px, ${drag.dy}px)`, zIndex: 30, touchAction: "none" as const }
    : { transition: "transform 0.25s ease-out", touchAction: "none" as const };

  return { bind, styleOf, dragging: drag?.id ?? null };
}
