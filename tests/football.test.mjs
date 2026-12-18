import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { ageOn, ageAtTransfer, ageNow, ageText } from '../public/football-transfers/ages.js';
import { playerDates } from '../public/football-transfers/dates.js';
import { playerName, clubName, leagueName } from '../public/football-transfers/report.js';

test('completed years use calendar days, including the birthday itself', () => {
  const player = {id:'4-61'};
  assert.equal(ageAtTransfer(player), 25);
  assert.equal(ageNow(player, new Date(2026, 11, 19)), 27);
  assert.equal(ageNow(player, new Date(2026, 11, 20)), 28);
  assert.equal(ageOn('2000-02-29', '2025-02-28'), 24);
  assert.equal(ageOn('2000-02-29', '2025-03-01'), 25);
  assert.equal(ageText({id:'unknown'},'transfer'), '—');
  assert.equal(ageText({id:'unknown'},'now'), '—');
});

test('both report views resolve the same players, names and ages', async () => {
  const source = file => readFile(new URL('../public/football-transfers/' + file, import.meta.url), 'utf8');
  const players = JSON.parse((await source('players.js')).match(/^const D=(\[.*\]), \$=id=>/m)[1]);
  const clubs = JSON.parse((await source('index.js')).match(/^const DB=(.*);$/m)[1]);
  const rows = new Map(clubs.p.map(p => [p.id, p]));
  assert.equal(rows.size, 1565);
  assert.equal(players.length, rows.size);
  assert.equal(Object.keys(playerDates).length, rows.size);
  for (const d of players) {
    const p = rows.get(d.id);
    assert.equal(p.nm, d.nm);
    assert.match(playerName(p,'zh'), /\p{Script=Han}/u, d.nm);
    assert.equal(playerName(p,'zh'), playerName(d,'zh'));
    assert.equal(playerName(p,'en'), d.nm);
    assert.equal(playerDates[d.id][1], d.day);
    assert.equal(ageOn(playerDates[d.id][0], '2026-11-27'), d.ag, d.nm);
    assert.equal(ageAtTransfer(d), ageAtTransfer(p));
    assert.ok(ageAtTransfer(d) > 0 && ageAtTransfer(d) <= d.ag);
  }
  for (const c of [...clubs.clubs, ...clubs.history]) {
    assert.doesNotMatch(clubName(c,'en') + leagueName(c.le || c.league,'en'), /\p{Script=Han}/u);
    assert.match(clubName(c,'zh'), /\p{Script=Han}/u);
  }
});
