import type { Employee } from "../types";
import { memberDetailsSchema } from "./validation";

const columns = [
  "client_id", "employee_id", "member_id", "full_name", "date_of_birth", "relationship",
  "department", "verification_status", "verified_at", "hr_review", "requested_removal_ids",
];

function escapeCell(value: string) {
  const safe = /^(?:[\t\r\n]|\s*[=+\-@＝＋－＠])/u.test(value) ? "'" + value : value;
  return '"' + safe.replaceAll('"', '""') + '"';
}

export function exportAvailability(employees: Employee[], full: boolean) {
  if (full && employees.some(employee => employee.verificationStatus === "PENDING")) {
    return "Everyone must verify before the full renewal file is available.";
  }
  const verified = employees.filter(employee => employee.verificationStatus !== "PENDING");
  if (!verified.length) return "There are no verified employees to export.";
  const ids = new Set<string>();
  for (const employee of verified) {
    if (!employee.verifiedAt || Number.isNaN(Date.parse(employee.verifiedAt)) || !memberDetailsSchema.safeParse(employee).success) {
      return "Resolve invalid verified records before exporting.";
    }
    if (employee.dependents.some(person => person.employeeId !== employee.employeeId)) {
      return "Resolve mismatched dependent records before exporting.";
    }
    for (const id of [employee.employeeId, ...employee.dependents.map(person => person.dependentId)]) {
      if (ids.has(id)) return "Resolve duplicate member IDs before exporting.";
      ids.add(id);
    }
  }
  return null;
}

export function createCsv(employees: Employee[], full = false) {
  const blocked = exportAvailability(employees, full);
  if (blocked) throw new Error(blocked);
  const rows = employees.filter(employee => employee.verificationStatus !== "PENDING").flatMap(employee => {
    const removed = employee.changes.filter(change => change.changeType === "REMOVAL_REQUESTED").map(change => change.entityId);
    const additions = new Set(employee.changes.filter(change => change.changeType === "ADDED").map(change => change.entityId));
    const record = (id: string, name: string, date: string, relationship: string, review = "", removalIds = "") => [
      employee.clientId, employee.employeeId, id, name, date, relationship, employee.department,
      employee.verificationStatus, employee.verifiedAt ?? "", review, removalIds,
    ];
    return [
      record(employee.employeeId, employee.fullName, employee.dateOfBirth, "Employee", removed.length ? "REMOVAL_REQUESTED" : "", removed.join("|")),
      ...employee.dependents.map(person => record(person.dependentId, person.fullName, person.dateOfBirth,
        person.relationship, additions.has(person.dependentId) ? "ADDITION_REVIEW" : "")),
    ];
  });
  return [columns.join(","), ...rows.map(row => row.map(escapeCell).join(","))].join("\r\n") + "\r\n";
}
