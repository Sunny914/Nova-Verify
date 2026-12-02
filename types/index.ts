export const departments = ["Engineering", "Finance", "Operations", "Sales"] as const;
export const relationships = ["Spouse", "Child", "Father", "Mother"] as const;
export const statusLabels = {
  PENDING: "Pending",
  VERIFIED_NO_CHANGES: "Verified",
  VERIFIED_WITH_CHANGES: "Verified with changes",
};

export type Department = (typeof departments)[number];
export type Relationship = (typeof relationships)[number];
export type VerificationStatus = keyof typeof statusLabels;

export interface Dependent {
  dependentId: string;
  employeeId: string;
  fullName: string;
  relationship: Relationship;
  dateOfBirth: string;
}

export interface MemberDetails {
  fullName: string;
  dateOfBirth: string;
  dependents: Dependent[];
}

export interface ChangeRecord {
  entityType: "EMPLOYEE" | "DEPENDENT";
  entityId: string;
  field: "fullName" | "dateOfBirth" | "relationship" | "dependent";
  previousValue: string | null;
  newValue: string | null;
  changeType: "UPDATED" | "ADDED" | "REMOVAL_REQUESTED";
  changedAt: string;
}

export interface Employee extends MemberDetails {
  employeeId: string;
  clientId: string;
  department: Department;
  verificationStatus: VerificationStatus;
  verifiedAt: string | null;
  originalSnapshot: Readonly<Omit<MemberDetails, "dependents"> & {
    dependents: ReadonlyArray<Readonly<Dependent>>;
  }>;
  changes: ChangeRecord[];
}
