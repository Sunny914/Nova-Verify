import { departments, type Dependent, type Employee } from "../types";
import { verifyEmployee } from "./verification";

export const demoProfiles = [
  { id: "NV-079", label: "Demo Employee 079", scenario: "Correct a date of birth and add a dependent" },
  { id: "NV-080", label: "Demo Employee 080", scenario: "Confirm details without changes" },
  { id: "NV-081", label: "Demo Employee 081", scenario: "Review a dependent with missing information" },
];

function makeDependent(employeeId: string, index: number, sibling: number): Dependent {
  const year = sibling === 0 ? 1980 + index % 18 : 2012 + index % 10;
  return {
    dependentId: employeeId + "-D" + (sibling + 1),
    employeeId,
    fullName: "Demo Dependent " + String(index).padStart(3, "0") + "-" + (sibling + 1),
    relationship: sibling === 0 ? "Spouse" : "Child",
    dateOfBirth: year + "-06-14",
  };
}

export function createSeedData(): Employee[] {
  return Array.from({ length: 100 }, (_, offset) => {
    const index = offset + 1;
    const suffix = String(index).padStart(3, "0");
    const employeeId = "NV-" + suffix;
    const departmentIndex = offset < 72 ? offset % 4 : offset < 80 ? (offset + 1) % 4 : Math.floor((offset - 80) / 5);
    const fullName = (index === 82 ? "Demo Employe " : "Demo Employee ") + suffix;
    const dateOfBirth = (1978 + index % 23) + "-08-12";
    const dependentCount = index === 79 || index === 81 ? 1 : [0, 1, 1, 2, 0, 3][offset % 6];
    const dependents = Array.from({ length: dependentCount }, (_, sibling) => makeDependent(employeeId, index, sibling));
    if (index === 81) dependents[0].dateOfBirth = "";
    const employee: Employee = {
      employeeId, clientId: "CLIENT-A", department: departments[departmentIndex], fullName, dateOfBirth,
      dependents, verificationStatus: "PENDING", verifiedAt: null, changes: [],
      originalSnapshot: Object.freeze({
        fullName,
        dateOfBirth: index >= 65 && index <= 76 ? (1978 + index % 23) + "-08-21" : dateOfBirth,
        dependents: Object.freeze(dependents.map(person => Object.freeze({ ...person }))),
      }),
    };
    if (index > 78) return employee;
    const proposedDependents = index >= 77 ? [...dependents, makeDependent(employeeId, index, dependentCount)] : dependents;
    const timestamp = "2027-03-" + String(1 + offset % 9).padStart(2, "0") + "T10:00:00.000Z";
    return verifyEmployee(employee, { fullName, dateOfBirth, dependents: proposedDependents }, true, timestamp);
  });
}
