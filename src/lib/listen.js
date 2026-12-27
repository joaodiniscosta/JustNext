// Reads the day and the urgency out of what you type, in English or Portuguese.
import { dayFromNow } from "./dates";

const WEEK = [
  "sunday|domingo",
  "monday|segunda",
  "tuesday|terça",
  "wednesday|quarta",
  "thursday|quinta",
  "friday|sexta",
  "saturday|sábado",
];
const has = (s, words) => new RegExp(`(^|[^\\p{L}])(${words})(?=$|[^\\p{L}])`, "iu").test(s);

export function listen(text) {
  const heard = { urgent: has(text, "urgent|urgente|asap") || /!\s*$/.test(text), when: "none", date: "" };
  if (has(text, "today|tonight|hoje")) heard.when = "today";
  else if (has(text, "tomorrow|amanhã")) heard.when = "tomorrow";
  else {
    const i = WEEK.findIndex((names) => has(text, names));
    if (i >= 0) {
      heard.when = "pick";
      heard.date = dayFromNow(((i - new Date().getDay() + 6) % 7) + 1); // the next one, never today
    }
  }
  return heard;
}
