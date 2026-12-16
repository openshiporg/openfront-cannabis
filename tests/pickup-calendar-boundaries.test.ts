import assert from "node:assert/strict";
import test from "node:test";
import { pickupSlots, type PickupSlot } from "../features/keystone/domain/pickupWindows.ts";

const zone = "America/Denver";
const halfHour = 30 * 60_000;

function pair(start: number): PickupSlot {
  return { start: new Date(start).toISOString(), end: new Date(start + halfHour).toISOString() };
}

function checkWindows(actual: PickupSlot[], expected: PickupSlot[]) {
  assert.equal(actual.length, expected.length);
  assert.equal(new Set(actual.map(slot => slot.start)).size, actual.length, "duplicate UTC start");
  for (const slot of actual) {
    assert.equal(Date.parse(slot.end) - Date.parse(slot.start), halfHour);
  }
  assert.deepEqual(actual, expected, "ordered UTC windows");
}

// The 03:30–03:00 shift has 47 half-hours. Three openings supply 141 slots
// before adding the remainder of the shift that opened on December 31.
const winter = [1, 2, 3].flatMap(day =>
  Array.from({ length: 47 }, (_, i) => pair(Date.UTC(2026, 0, day, 10, 30) + i * halfHour)),
);
const previous = ["08:00", "08:30", "09:00", "09:30"].map(time => pair(Date.parse(`2026-01-01T${time}:00Z`)));

for (const { now, tail, retained, last } of [
  { now: "07:15:00", tail: previous, retained: 140, last: "09:00" },
  { now: "07:15:01", tail: previous.slice(1), retained: 141, last: "09:30" },
]) {
  test(`overnight pickup: 144-slot cutoff at ${now}Z on January 1`, () => {
    const slots = pickupSlots(210, 180, zone, new Date(`2026-01-01T${now}Z`));
    // One second past the inclusive lead cutoff, the last January 4 slot fits again.
    assert.equal(slots.length, 144);
    checkWindows(slots, tail.concat(winter.slice(0, retained)));
    assert.deepEqual(slots[slots.length - 1], pair(Date.parse(`2026-01-04T${last}:00Z`)));
  });
}

// Denver repeats 01:00 at 08:00 UTC. The first 01:30 would end at 01:00.
const firstOne = pair(Date.UTC(2026, 10, 1, 7));
const secondOne = pair(Date.UTC(2026, 10, 1, 8));
const secondHalf = pair(Date.UTC(2026, 10, 1, 8, 30));
const backward = pair(Date.UTC(2026, 10, 1, 7, 30));

for (const { now, expectedOne } of [
  { now: "06:15:00", expectedOne: firstOne },
  { now: "06:15:01", expectedOne: secondOne },
  { now: "07:01:00", expectedOne: secondOne },
]) {
  test(`repeated Denver 01:00: exact eligible instant at ${now}Z on November 1`, () => {
    const slots = pickupSlots(60, 120, zone, new Date(`2026-11-01T${now}Z`)).filter(slot => {
      const start = Date.parse(slot.start);
      return start >= Date.UTC(2026, 10, 1, 6) && start < Date.UTC(2026, 10, 2, 7);
    });
    checkWindows(slots, [expectedOne, secondHalf]);
    const starts = slots.map(slot => slot.start);
    assert.equal(starts.filter(start => start === firstOne.start || start === secondOne.start).length, 1);
    assert.ok(!starts.includes(backward.start), "backward wall-clock window");
    assert.equal(starts.includes(firstOne.start), now === "06:15:00", "first instant must not match the second");
  });
}
