// Shape of audio/manifest.json: every voice key → its text, mp3 file and origin.
export interface ManifestEntry {
  text: string;
  file: string;
  source: "recorded" | "generated";
}
export type VoiceManifest = Record<string, ManifestEntry>;

/** Keys the content needs that the manifest (or the files on disk) do not have. */
export function missingKeys(
  needed: Record<string, string>,
  manifest: VoiceManifest,
  fileExists: (file: string) => boolean,
): string[] {
  return Object.keys(needed).filter((k) => !manifest[k] || !fileExists(manifest[k].file));
}
