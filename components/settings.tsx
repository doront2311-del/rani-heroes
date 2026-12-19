"use client";
// Parent-controlled settings (SPEC S11), saved with the game state.
import { createContext, useContext } from "react";
import { DEFAULT_SETTINGS, type SavedSettings } from "@/lib/store/schema";

export type Settings = SavedSettings;
export const SettingsContext = createContext<Settings>(DEFAULT_SETTINGS);
export const useSettings = () => useContext(SettingsContext);
