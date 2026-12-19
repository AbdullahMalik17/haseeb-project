export function formatPKR(amount: number | string | null | undefined): string {
  const num =
    typeof amount === "number"
      ? amount
      : amount
        ? Number.parseFloat(amount)
        : 0;
  const safe = Number.isFinite(num) ? num : 0;
  const hasDecimals = Math.abs(safe % 1) > 0.005;
  return `Rs. ${safe.toLocaleString("en-PK", {
    minimumFractionDigits: hasDecimals ? 2 : 0,
    maximumFractionDigits: hasDecimals ? 2 : 0,
  })}`;
}

export function formatDuration(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`;
}

export function calculateTableCharge(
  startTimeIso: string,
  endTimeIso: string | null,
  hourlyRate: number,
  nowMs?: number
): { elapsedMs: number; elapsedHours: number; tableCharge: number } {
  const startMs = new Date(startTimeIso).getTime();
  const endMs = endTimeIso ? new Date(endTimeIso).getTime() : (nowMs ?? Date.now());
  const elapsedMs = Math.max(0, endMs - startMs);
  const elapsedHours = elapsedMs / 3_600_000;
  const tableCharge = Math.round(elapsedHours * hourlyRate);
  return { elapsedMs, elapsedHours, tableCharge };
}

/**
 * Formats a PostgreSQL timetz string like "18:00:00+05" or "18:00:00-08" into "18:00"
 */
export function toTimeInputValue(timetz: string | null | undefined): string {
  if (!timetz) return "";
  const match = timetz.match(/^(\d{2}:\d{2})/);
  return match ? match[1] : timetz;
}

/**
 * Formats a PostgreSQL timetz string into 12-hour display like "6:00 PM"
 */
export function formatTimeDisplay(timetz: string | null | undefined): string {
  const hhmm = toTimeInputValue(timetz);
  if (!hhmm) return "—";
  const [hStr, mStr] = hhmm.split(":");
  const h = Number.parseInt(hStr, 10);
  if (Number.isNaN(h)) return timetz ?? "—";
  const period = h >= 12 ? "PM" : "AM";
  const hour12 = h % 12 === 0 ? 12 : h % 12;
  return `${hour12}:${mStr} ${period}`;
}

/**
 * Normalizes HTML <input type="time"> ("18:30") into PostgreSQL timetz literal ("18:30:00+05:00")
 */
export function toPgTimeTz(timeInput: string, offset = "+05:00"): string {
  const trimmed = timeInput.trim();
  if (/^\d{2}:\d{2}:\d{2}[+-]\d{2}(:\d{2})?$/.test(trimmed)) return trimmed;
  if (/^\d{2}:\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}${offset}`;
  if (/^\d{2}:\d{2}$/.test(trimmed)) return `${trimmed}:00${offset}`;
  return trimmed;
}

export function formatDateDisplay(dateStr: string | null | undefined): string {
  if (!dateStr) return "—";
  const d = new Date(dateStr.includes("T") ? dateStr : `${dateStr}T00:00:00`);
  if (Number.isNaN(d.getTime())) return dateStr;
  return d.toLocaleDateString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
}

export function formatDateTimeDisplay(iso: string | null | undefined): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-PK", {
    day: "numeric",
    month: "short",
    year: "numeric",
    hour: "numeric",
    minute: "2-digit",
  });
}

export function todayIsoDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, "0");
  const d = String(now.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

export function formatMethodLabel(method: string | null | undefined): string {
  if (!method) return "Cash";
  const lower = method.toLowerCase();
  if (lower === "online") return "Online";
  if (lower === "cash") return "Cash";
  return method.charAt(0).toUpperCase() + method.slice(1);
}
