import type { ChangeRecord, Employee, MemberDetails } from "../types";
import { memberDetailsSchema } from "./validation";

export const fieldLabels = {
  fullName: "Full name", dateOfBirth: "Date of birth", relationship: "Relationship", dependent: "Dependent",
};

function describeDependent(person: { fullName: string; relationship: string; dateOfBirth: string }) {
  return [person.fullName, person.relationship, person.dateOfBirth].join(" · ");
}

export function getChanges(employee: Employee, details: MemberDetails, changedAt = "") {
  const changes: ChangeRecord[] = [];
  const original = employee.originalSnapshot;
  for (const field of ["fullName", "dateOfBirth"] as const) {
    if (original[field] !== details[field]) {
      changes.push({ entityType: "EMPLOYEE", entityId: employee.employeeId, field,
        previousValue: original[field], newValue: details[field], changeType: "UPDATED", changedAt });
    }
  }
  const originalById = new Map(original.dependents.map(person => [person.dependentId, person]));
  const proposedById = new Map(details.dependents.map(person => [person.dependentId, person]));
  for (const person of details.dependents) {
    const before = originalById.get(person.dependentId);
    if (!before) {
      changes.push({ entityType: "DEPENDENT", entityId: person.dependentId, field: "dependent",
        previousValue: null, newValue: describeDependent(person), changeType: "ADDED", changedAt });
      continue;
    }
    for (const field of ["fullName", "dateOfBirth", "relationship"] as const) {
      if (before[field] !== person[field]) {
        changes.push({ entityType: "DEPENDENT", entityId: person.dependentId, field,
          previousValue: before[field], newValue: person[field], changeType: "UPDATED", changedAt });
      }
    }
  }
  for (const person of original.dependents) {
    if (!proposedById.has(person.dependentId)) {
      changes.push({ entityType: "DEPENDENT", entityId: person.dependentId, field: "dependent",
        previousValue: describeDependent(person), newValue: null, changeType: "REMOVAL_REQUESTED", changedAt });
    }
  }
  return changes;
}

export function verifyEmployee(employee: Employee, details: MemberDetails, confirmed: boolean, timestamp = new Date().toISOString()): Employee {
  if (!confirmed) throw new Error("Confirm that the submitted information is accurate.");
  const parsed = memberDetailsSchema.safeParse(details);
  if (!parsed.success) throw new Error(parsed.error.issues[0].message);
  if (parsed.data.dependents.some(person => person.employeeId !== employee.employeeId || person.dependentId === employee.employeeId)) {
    throw new Error("A dependent has an invalid member ID.");
  }
  const changes = getChanges(employee, parsed.data, timestamp);
  return {
    ...employee,
    ...parsed.data,
    changes,
    verifiedAt: timestamp,
    verificationStatus: changes.length ? "VERIFIED_WITH_CHANGES" : "VERIFIED_NO_CHANGES",
  };
}

export function dateLabel(value: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(value + "T00:00:00Z"));
}

export function timestampLabel(value: string | null) {
  return value
    ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeStyle: "short", timeZone: "UTC" }).format(new Date(value)) + " UTC"
    : "—";
}
