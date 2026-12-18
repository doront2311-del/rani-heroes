export const TIME_ZONE = "Asia/Jerusalem";

/** Local calendar day (YYYY-MM-DD) in Israel for a given instant. */
export function localDay(at: Date): string {
  return new Intl.DateTimeFormat("en-CA", { timeZone: TIME_ZONE }).format(at);
}
