import { departments, type Employee } from "../types";

export function getMetrics(employees: Employee[]) {
  const total = employees.length;
  const unchanged = employees.filter(employee => employee.verificationStatus === "VERIFIED_NO_CHANGES").length;
  const changed = employees.filter(employee => employee.verificationStatus === "VERIFIED_WITH_CHANGES").length;
  const verified = unchanged + changed;
  return {
    total, verified, pending: total - verified, unchanged, changed,
    percentage: total ? Math.round(verified / total * 100) : 0,
    members: employees.reduce((sum, employee) => sum + employee.dependents.length + 1, 0),
    additions: employees.reduce((sum, employee) => sum + employee.changes.filter(change => change.changeType === "ADDED").length, 0),
  };
}

export function getDepartmentMetrics(employees: Employee[]) {
  return departments.map(department => ({
    department,
    ...getMetrics(employees.filter(employee => employee.department === department)),
  }));
}
