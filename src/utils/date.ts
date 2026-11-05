const J2000_MS = Date.UTC(2000, 0, 1, 12, 0, 0);
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

const pad = (n: number) => String(n).padStart(2, "0");

export function simDate(days: number): Date {
  return new Date(J2000_MS + days * 86_400_000);
}

export function formatSimDate(days: number): { date: string; time: string; short: string } {
  const d = simDate(days);
  const year = d.getUTCFullYear();
  return {
    date: `${d.getUTCDate()} ${MONTHS[d.getUTCMonth()]} ${year}`,
    time: `${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}:${pad(d.getUTCSeconds())}`,
    short: `${MONTHS[d.getUTCMonth()].slice(0, 3)} ${year}`,
  };
}
