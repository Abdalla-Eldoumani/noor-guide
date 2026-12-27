// Notes that are about something else first. Every other note reports a
// difference between scholars, and the lesson says so above it. A new note has
// to go on one side or the other: tests/content.test.ts reads them all.
const NO_DIFFERENCE = new Set([
  "wudu-step-1",
  "wudu-step-3",
  "wudu-step-6",
  "wudu-step-7",
  "wudu-step-10",
  "salah-step-4",
  "salah-step-5",
  "salah-step-6",
  "salah-step-8",
  "salah-step-9",
  "salah-shart-5",
  "sahw-2",
  "salah-void-3",
  "ghusl-when-1",
  "hayd-2",
  "travel-2",
  "jumuah-1",
  "jumuah-2b",
  "jumuah-5",
  "death-1",
  "death-2",
  "janazah-1",
  "burial-4",
]);

export const reportsDifference = (id: string) => !NO_DIFFERENCE.has(id);
