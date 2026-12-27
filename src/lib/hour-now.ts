import type { Hour } from "./hours";

interface Place {
  lat: number;
  lng: number;
}

// Which of the nine hours it is outside, from the height of the sun. Five in
// the afternoon is dark in Calgary in December and bright in July, so a clock
// alone won't do. Good to about half an hour, which is all a picture needs.
//
// The first screen also runs this as an inline script before anything is
// painted, so it can't import or call anything from outside itself.
export function hourNow(now: Date, zone: string, place?: Place | null): Hour {
  const known: Record<string, [number, number]> = {
    "America/Edmonton": [51, -114], "America/Vancouver": [49, -123], "America/Toronto": [44, -79],
    "America/New_York": [41, -74], "America/Chicago": [42, -88], "America/Los_Angeles": [34, -118],
    "America/Sao_Paulo": [-23, -46], "America/Argentina/Buenos_Aires": [-35, -58], "America/Bogota": [5, -74],
    "Europe/London": [52, 0], "Europe/Dublin": [53, -6], "Europe/Paris": [49, 2], "Europe/Brussels": [51, 4],
    "Europe/Madrid": [40, -4], "Europe/Berlin": [52, 13], "Europe/Stockholm": [59, 18], "Europe/Oslo": [60, 11],
    "Europe/Istanbul": [41, 29], "Europe/Moscow": [56, 38], "Africa/Cairo": [30, 31], "Africa/Casablanca": [34, -8],
    "Africa/Algiers": [37, 3], "Africa/Lagos": [6, 3], "Africa/Johannesburg": [-26, 28], "Asia/Riyadh": [25, 47],
    "Asia/Dubai": [25, 55], "Asia/Karachi": [25, 67], "Asia/Calcutta": [23, 80], "Asia/Kolkata": [23, 80],
    "Asia/Dhaka": [24, 90], "Asia/Jakarta": [-6, 107], "Asia/Kuala_Lumpur": [3, 102], "Australia/Sydney": [-34, 151],
    "Pacific/Auckland": [-37, 175],
  };
  const areas: Record<string, number> = { Europe: 49, America: 39, Asia: 28, Africa: 12, Australia: -32, Pacific: -14 };
  // Anywhere else, the zone's winter offset gives the longitude.
  const year = now.getFullYear();
  const offset = Math.max(new Date(year, 0, 1).getTimezoneOffset(), new Date(year, 6, 1).getTimezoneOffset());
  const guess = known[zone] ?? [areas[zone.split("/")[0]] ?? 30, -offset / 4];
  const [lat, lng] = place ? [place.lat, place.lng] : guess;

  const rad = Math.PI / 180;
  const days = (now.getTime() - Date.UTC(year, 0, 1)) / 86400000;
  const turn = (2 * Math.PI * (days - 80)) / 365;
  const tilt = 23.44 * rad * Math.sin(turn);
  // How many minutes a sundial runs ahead of a clock on this day.
  const ahead = 9.87 * Math.sin(2 * turn) - 7.53 * Math.cos(turn) - 1.5 * Math.sin(turn);
  // Hours from the sun's midday, from -12 to 12.
  const past = (((days % 1) * 24 + lng / 15 + ahead / 60 + 48) % 24) - 12;
  const height = (hours: number) =>
    Math.asin(
      Math.sin(lat * rad) * Math.sin(tilt) + Math.cos(lat * rad) * Math.cos(tilt) * Math.cos(hours * 15 * rad),
    ) / rad;
  const sun = height(past);
  const highest = height(0);

  if (sun < -1) {
    if (past < 0) return sun < -15 ? "night" : "before-dawn";
    return sun < -14 ? "night" : "dusk";
  }
  if (past < 0) {
    if (sun < Math.min(9, highest * 0.45)) return "sunrise";
    return past < -1.25 ? "morning" : "noon";
  }
  if (sun < Math.min(6, highest * 0.35)) return "last-light";
  if (past < 1.7) return "noon";
  return sun < Math.min(24, highest * 0.65) ? "late" : "afternoon";
}
