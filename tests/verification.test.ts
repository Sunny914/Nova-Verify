import assert from "node:assert/strict";
import test from "node:test";
import { createCsv, exportAvailability } from "../lib/csv";
import { getDepartmentMetrics, getMetrics } from "../lib/metrics";
import { createSeedData } from "../lib/seed-data";
import { dateOfBirthSchema } from "../lib/validation";
import { verifyEmployee } from "../lib/verification";

const seed = createSeedData();
const employee = seed[78];
const timestamp = "2027-03-12T12:00:00.000Z";
const added = {
  employeeId: employee.employeeId,
  dependentId: employee.employeeId + "-D-TEST",
  fullName: 'Demo Dependent "Example", 079',
  relationship: "Child" as const,
  dateOfBirth: "2016-03-04",
};

test("seed contains 100 unique employees, the requested status counts and four teams", () => {
  assert.equal(new Set(seed.map(person => person.employeeId)).size, 100);
  const { total, verified, unchanged, changed, pending, percentage, members, additions } = getMetrics(seed);
  assert.deepEqual({ total, verified, unchanged, changed, pending, percentage },
    { total: 100, verified: 78, unchanged: 64, changed: 14, pending: 22, percentage: 78 });
  assert.equal(members, 100 + seed.flatMap(person => person.dependents).length);
  assert.equal(additions, 2);
  const teams = getDepartmentMetrics(seed);
  assert.equal(teams.length, 4);
  assert.equal(teams.reduce((sum, team) => sum + team.verified, 0), 78);
  assert.ok(teams.every(team => team.total === 25 && team.percentage === Math.round(team.verified / team.total * 100)));
});

test("submitting a correction and an addition preserves the snapshot and counts one employee", () => {
  const details = { ...employee, dateOfBirth: "1988-08-21", dependents: [...employee.dependents, added] };
  const updated = verifyEmployee(employee, details, true, timestamp);
  assert.equal(updated.verificationStatus, "VERIFIED_WITH_CHANGES");
  assert.equal(updated.verifiedAt, timestamp);
  assert.deepEqual(updated.changes.map(change => [change.field, change.changeType]),
    [["dateOfBirth", "UPDATED"], ["dependent", "ADDED"]]);
  assert.equal(updated.originalSnapshot, employee.originalSnapshot);
  assert.equal(updated.originalSnapshot.dateOfBirth, "1988-08-12");
  assert.equal(updated.originalSnapshot.dependents.length, 1);

  const repeated = verifyEmployee(updated, details, true, timestamp);
  const stats = getMetrics(seed.map(person => person.employeeId === repeated.employeeId ? repeated : person));
  assert.equal(stats.verified, 79);
  assert.equal(stats.pending, 21);
  assert.equal(stats.changed, 15);
  assert.equal(stats.unchanged, 64);
  assert.equal(stats.additions, 3);
});

test("confirmation, calendar validation, required values and duplicate dependents are enforced", () => {
  assert.throws(() => verifyEmployee(employee, employee, false), /Confirm/);
  assert.throws(() => verifyEmployee(employee, { ...employee, fullName: "  " }, true), /full name/);
  assert.throws(() => verifyEmployee(employee, { ...employee, dependents: [added, {
    ...added, dependentId: "distinct-id", fullName: added.fullName.toUpperCase(),
  }] }, true), /duplicate/);
  for (const date of ["2001-02-29", "2024-02-30", "2021-13-01", "2999-01-01", "01/02/2001", ""]) {
    assert.equal(dateOfBirthSchema.safeParse(date).success, false, date);
  }
  assert.ok(dateOfBirthSchema.safeParse("2000-02-29").success);
  const noChanges = verifyEmployee(seed[79], seed[79], true, timestamp);
  assert.equal(noChanges.verificationStatus, "VERIFIED_NO_CHANGES");
  assert.equal(getMetrics(seed.map(person => person.employeeId === noChanges.employeeId ? noChanges : person)).unchanged, 65);
});

test("verified CSV includes corrected rows, escaped fields and dependent review flags", () => {
  const updated = verifyEmployee(employee, {
    fullName: '=HYPERLINK("https://example.invalid")', dateOfBirth: "1988-08-21", dependents: [added],
  }, true, timestamp);
  const next = seed.map(person => person.employeeId === updated.employeeId ? updated : person);
  const csv = createCsv(next);
  assert.match(csv, /"'=HYPERLINK\(""https:\/\/example\.invalid""\)","1988-08-21"/);
  assert.match(csv, /"Demo Dependent ""Example"", 079","2016-03-04","Child"/);
  assert.match(csv, /"ADDITION_REVIEW"/);
  assert.match(csv, /"REMOVAL_REQUESTED","NV-079-D1"/);
  assert.ok(!csv.includes('"NV-079-D1","Demo Dependent'));
  assert.ok(!csv.includes('"NV-080"'));
  assert.equal(csv.trimEnd().split("\r\n").length,
    1 + next.filter(person => person.verifiedAt).reduce((sum, person) => sum + 1 + person.dependents.length, 0));
});

test("full export opens only after all employees have verified and all records are valid", () => {
  assert.match(exportAvailability(seed, true) ?? "", /Everyone must verify/);
  const complete = seed.map(person => person.verifiedAt ? person : verifyEmployee(person, {
    ...person, dependents: person.dependents.map(dependent => ({ ...dependent, dateOfBirth: dependent.dateOfBirth || "1990-01-01" })),
  }, true, timestamp));
  assert.equal(exportAvailability(complete, true), null);
  assert.match(createCsv(complete, true), /NV-100/);
  assert.match(exportAvailability([{ ...complete[0], dateOfBirth: "" }, ...complete.slice(1)], true) ?? "", /invalid/);
  assert.match(exportAvailability([complete[0], complete[0]], true) ?? "", /duplicate member IDs/);
});
