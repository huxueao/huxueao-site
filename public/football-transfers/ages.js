// Both report views share the same player IDs and calendar dates.
import { playerDates } from './dates.js';

export function ageOn(born, date) {
  if (!born || !date || date < born) return null;
  // ISO date strings avoid timezone shifts around a player's birthday.
  return Number(date.slice(0, 4)) - Number(born.slice(0, 4)) - Number(date.slice(5) < born.slice(5));
}

export function ageAtTransfer(player) {
  const dates = playerDates[player.id];
  return dates ? ageOn(dates[0], player.day || dates[1]) : null;
}

export function ageNow(player, today = new Date()) {
  const calendar = [today.getFullYear(), String(today.getMonth() + 1).padStart(2, '0'),
    String(today.getDate()).padStart(2, '0')].join('-');
  return ageOn(playerDates[player.id]?.[0], calendar);
}

export function ageText(player, kind) {
  const age = kind === 'transfer' ? ageAtTransfer(player) : ageNow(player);
  return age == null ? '—' : String(age);
}
