"use client";
// Parent-controlled settings (SPEC S11). Defaults here; the store persists them from phase 4.
import { createContext, useContext } from "react";
import { GAME } from "@/config/game";

export interface Settings {
  /** First tap speaks the button's name, second enters. Off = one tap enters. */
  voiceOnButtons: boolean;
  reduceMotion: boolean;
  allowFingerInWriting: boolean;
  muted: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  voiceOnButtons: true,
  reduceMotion: false,
  allowFingerInWriting: GAME.input.allowFingerInWriting,
  muted: false,
};

export const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);
export const useSettings = () => useContext(SettingsContext);
