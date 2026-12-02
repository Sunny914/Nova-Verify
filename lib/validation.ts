import { z } from "zod";
import { relationships } from "../types";

export const dateOfBirthSchema = z.string().superRefine((value, context) => {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value);
  const date = match ? new Date(value + "T00:00:00Z") : null;
  if (!date || !Number.isFinite(date.getTime()) || date.toISOString().slice(0, 10) !== value) {
    context.addIssue({ code: "custom", message: "Enter a valid date of birth." });
    return;
  }
  if (value < "1900-01-01" || value > new Date().toISOString().slice(0, 10)) {
    context.addIssue({ code: "custom", message: "Enter a date between 1900 and today." });
  }
});

const fullName = z.string().trim().min(1, "Enter a full name.").max(100, "Use 100 characters or fewer.");
export const personalSchema = z.object({ fullName, dateOfBirth: dateOfBirthSchema });
export const dependentSchema = personalSchema.extend({
  dependentId: z.string().min(1),
  employeeId: z.string().min(1),
  relationship: z.enum(relationships, { error: "Select a relationship." }),
});

export function dependentKey(dependent: { fullName: string; dateOfBirth: string }) {
  return JSON.stringify([dependent.fullName.trim().toLowerCase().replace(/\s+/g, " "), dependent.dateOfBirth]);
}

export const memberDetailsSchema = personalSchema.extend({ dependents: z.array(dependentSchema) })
  .superRefine(({ dependents }, context) => {
    const ids = new Set<string>();
    const people = new Set<string>();
    for (const [index, dependent] of dependents.entries()) {
      const key = dependentKey(dependent);
      if (ids.has(dependent.dependentId) || people.has(key)) {
        context.addIssue({ code: "custom", path: ["dependents", index], message: "Check for duplicate dependent records." });
      }
      ids.add(dependent.dependentId);
      people.add(key);
    }
  });
