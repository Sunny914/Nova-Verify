"use client";

import { createContext, useContext, useSyncExternalStore, type ReactNode } from "react";
import { createSeedData } from "../lib/seed-data";
import { verifyEmployee } from "../lib/verification";
import type { Employee, MemberDetails } from "../types";

const storageKey = "nova-verify:v1";
const seed = createSeedData();
const initial = { employees: seed, persistence: true };
let snapshot = initial;
let cachedRaw: string | null | undefined;
const subscribers = new Set<() => void>();

function publish() {
  for (const subscriber of subscribers) subscriber();
}

function subscribe(subscriber: () => void) {
  subscribers.add(subscriber);
  window.addEventListener("storage", subscriber);
  return () => {
    subscribers.delete(subscriber);
    window.removeEventListener("storage", subscriber);
  };
}

function getSnapshot() {
  try {
    const raw = localStorage.getItem(storageKey);
    if (raw === cachedRaw) return snapshot;
    const employees: Employee[] = raw === null ? seed : JSON.parse(raw);
    if (!Array.isArray(employees) || employees.length !== seed.length ||
      employees.some((employee, index) =>
        employee?.employeeId !== seed[index].employeeId || !employee.originalSnapshot ||
        !Array.isArray(employee.dependents) || !Array.isArray(employee.changes) ||
        !Array.isArray(employee.originalSnapshot.dependents))) {
      throw new Error("Invalid saved demo state");
    }
    if (raw !== null) {
      for (const employee of employees) {
        employee.originalSnapshot.dependents.forEach(Object.freeze);
        Object.freeze(employee.originalSnapshot.dependents);
        Object.freeze(employee.originalSnapshot);
      }
    }
    cachedRaw = raw;
    snapshot = { employees, persistence: true };
  } catch {
    if (snapshot.persistence) snapshot = { ...snapshot, persistence: false };
  }
  return snapshot;
}

function write(employees: Employee[]) {
  const raw = JSON.stringify(employees);
  try {
    localStorage.setItem(storageKey, raw);
    cachedRaw = raw;
    snapshot = { employees, persistence: true };
  } catch {
    snapshot = { employees, persistence: false };
  }
  publish();
}

function submit(employeeId: string, details: MemberDetails, confirmed: boolean) {
  const { employees } = getSnapshot();
  const employee = employees.find(person => person.employeeId === employeeId);
  if (!employee) throw new Error("This employee profile is unavailable.");
  const updated = verifyEmployee(employee, details, confirmed);
  write(employees.map(person => person.employeeId === employeeId ? updated : person));
}

function reset() {
  write(createSeedData());
}

const VerificationContext = createContext<{
  employees: Employee[];
  persistence: boolean;
  submit: typeof submit;
  reset: typeof reset;
} | null>(null);

export function VerificationProvider({ children }: { children: ReactNode }) {
  const state = useSyncExternalStore(subscribe, getSnapshot, () => initial);
  return (
    <VerificationContext.Provider value={{ ...state, submit, reset }}>
      {children}
    </VerificationContext.Provider>
  );
}

export function useVerification() {
  const context = useContext(VerificationContext);
  if (!context) throw new Error("The verification provider is missing.");
  return context;
}
