export interface TimeSlot {
  id: string;
  time: string; // "09:00"
  available: boolean;
}

export interface DaySchedule {
  date: string; // ISO yyyy-mm-dd
  slots: TimeSlot[];
}

const SLOT_TIMES = [
  "09:00", "09:30", "10:00", "10:30", "11:00", "11:30",
  "13:00", "13:30", "14:00", "14:30", "15:00", "15:30", "16:00",
];

/**
 * Deterministic mock generator so slot availability is stable
 * across renders/day without a backend. Swap for a real API later.
 */
export function generateMockSchedule(daysAhead = 14): DaySchedule[] {
  const days: DaySchedule[] = [];
  const today = new Date();

  for (let i = 1; i <= daysAhead; i++) {
    const date = new Date(today);
    date.setDate(today.getDate() + i);
    const day = date.getDay();

    // Skip weekends
    if (day === 0 || day === 6) continue;

    const isoDate = date.toISOString().split("T")[0];
    const seed = hashDate(isoDate);

    const slots: TimeSlot[] = SLOT_TIMES.map((time, idx) => ({
      id: `${isoDate}-${time}`,
      time,
      available: (seed + idx) % 3 !== 0,
    }));

    days.push({ date: isoDate, slots });
  }

  return days;
}

function hashDate(dateStr: string): number {
  return dateStr.split("-").reduce((acc, part) => acc + parseInt(part, 10), 0);
}

export function formatDayLabel(isoDate: string): { weekday: string; day: string; month: string } {
  const date = new Date(isoDate);
  return {
    weekday: date.toLocaleDateString("en-US", { weekday: "short" }),
    day: date.toLocaleDateString("en-US", { day: "2-digit" }),
    month: date.toLocaleDateString("en-US", { month: "short" }),
  };
}