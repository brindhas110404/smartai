"use client";

// Formats a timestamp in the viewer's own time zone (the server runs in UTC).
export const LocalTime = ({ iso }: { iso: string }) => (
  <span suppressHydrationWarning>
    {new Date(iso).toLocaleString(undefined, { dateStyle: "short", timeStyle: "short" })}
  </span>
);
