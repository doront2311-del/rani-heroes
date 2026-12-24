"use client";
// The whole game runs on the tablet; nothing is rendered on the server.
import dynamic from "next/dynamic";

export const ClientGame = dynamic(() => import("./Game").then((m) => m.Game), {
  ssr: false,
  loading: () => <div className="flex h-dvh items-center justify-center text-6xl">⚡</div>,
});
