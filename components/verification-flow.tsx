"use client";

import Link from "next/link";
import { useRef, useState, type FormEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight, BadgeCheck, CalendarDays, Check, CircleAlert, Clock3, Copy, House, IdCard, Info, LockKeyhole, Plus, ShieldCheck, Trash2, UsersRound } from "lucide-react";
import { useVerification } from "../context/verification-context";
import { getDepartmentMetrics, getMetrics } from "../lib/metrics";
import { dateLabel, getChanges } from "../lib/verification";
import { dependentKey, dependentSchema, memberDetailsSchema, personalSchema } from "../lib/validation";
import { relationships, type Dependent, type Employee, type MemberDetails, type Relationship } from "../types";
import { Changes, Progress, StatusBadge } from "./shared";

const coverageNotice = "Verification confirms your submitted information. Insurance coverage and dependent eligibility remain subject to HR and insurer approval.";
const eligibilityNotice = "New dependents are submitted to HR for eligibility review.";
const reminder = "A quick reminder for Client A colleagues: take a minute to review your personal and family insurance details before the 1 April 2027 renewal. The proposed verification deadline is 15 March.";
const headings = ["Personal information", "Family and dependents", "Review and confirm"];

type Errors = Partial<Record<"fullName" | "dateOfBirth" | "relationship", string>>;

function Field({ label, children, error, name }: { label: string; children: ReactNode; error?: string; name: string }) {
  return <div className="field">
    <label htmlFor={name}>{label}</label>
    {children}
    {error && <p className="error-text" id={name + "-error"} role="alert">{error}</p>}
  </div>;
}

function detailsFrom(employee: Employee): MemberDetails {
  return { fullName: employee.fullName, dateOfBirth: employee.dateOfBirth, dependents: employee.dependents.map(person => ({ ...person })) };
}

function dobText(value: string) {
  return value ? dateLabel(value) : "Date of birth missing";
}

function fieldErrors(issues: { path: PropertyKey[]; message: string }[]) {
  return Object.fromEntries(issues.map(issue => [issue.path[0], issue.message])) as Errors;
}

export function VerificationFlow({ employeeId }: { employeeId: string }) {
  const { employees, submit } = useVerification();
  const employee = employees.find(person => person.employeeId === employeeId);
  const [step, setStep] = useState(0);
  const [draft, setDraft] = useState<MemberDetails | null>(null);
  const [editor, setEditor] = useState<Dependent | null>(null);
  const [removal, setRemoval] = useState<string | null>(null);
  const [errors, setErrors] = useState<Errors>({});
  const [editorErrors, setEditorErrors] = useState<Errors>({});
  const [message, setMessage] = useState("");
  const [confirmed, setConfirmed] = useState(false);
  const [copied, setCopied] = useState(false);
  const [showReminder, setShowReminder] = useState(false);
  const headingRef = useRef<HTMLHeadingElement>(null);
  const dependentNameRef = useRef<HTMLInputElement>(null);

  if (!employee) return <div className="flow-shell"><section className="panel splash">
    <span className="icon-tile"><CircleAlert /></span><h1>Profile unavailable</h1>
    <p>This link does not match a synthetic employee profile.</p><Link href="/verify" className="button primary">Choose a demo profile <ArrowRight size={17} /></Link>
  </section></div>;

  const person = employee;
  const details = draft ?? detailsFrom(person);
  const verified = getMetrics(employees);
  const department = getDepartmentMetrics(employees).find(team => team.department === person.department)!;
  const changes = getChanges(person, details);
  const today = new Date().toISOString().slice(0, 10);

  function go(next: number) {
    setMessage("");
    setStep(next);
    window.requestAnimationFrame(() => headingRef.current?.focus());
  }

  function editPerson(field: "fullName" | "dateOfBirth", value: string) {
    setDraft({ ...details, [field]: value });
    setErrors({ ...errors, [field]: undefined });
  }

  function openEditor(dependent?: Dependent) {
    setEditor(dependent ?? {
      employeeId,
      dependentId: employeeId + "-D-" + crypto.getRandomValues(new Uint32Array(4)).join("-"),
      fullName: "", relationship: "Child", dateOfBirth: "",
    });
    setEditorErrors({});
    setRemoval(null);
    setMessage("");
    window.requestAnimationFrame(() => dependentNameRef.current?.focus());
  }

  function saveDependent(event: FormEvent) {
    event.preventDefault();
    const parsed = dependentSchema.safeParse(editor);
    if (!parsed.success) {
      setEditorErrors(fieldErrors(parsed.error.issues));
      return;
    }
    const value = parsed.data;
    if (details.dependents.some(member => member.dependentId !== value.dependentId && dependentKey(member) === dependentKey(value))) {
      setEditorErrors({ fullName: "A dependent with this name and date of birth is already listed." });
      return;
    }
    const dependents = details.dependents.some(member => member.dependentId === value.dependentId)
      ? details.dependents.map(member => member.dependentId === value.dependentId ? value : member)
      : [...details.dependents, value];
    setDraft({ ...details, dependents });
    setEditor(null);
    setMessage("");
  }

  async function copyReminder() {
    try {
      await navigator.clipboard.writeText(reminder);
      setCopied(true);
    } catch {
      setShowReminder(true);
    }
  }

  return <div className="flow-shell">
    <Link href="/" className="text-link back-home"><ArrowLeft size={16} /> Demo home</Link>
    {step === 0 && <section className="panel splash invite">
      <span className="icon-tile"><ShieldCheck size={28} /></span>
      <p className="eyebrow">CLIENT A · {person.department.toUpperCase()}</p>
      <h1 tabIndex={-1} ref={headingRef}>Hi, {person.fullName}.</h1>
      <p>Your health insurance is up for renewal. Take a minute to check the information your HR team has for you and your family.</p>
      {person.verificationStatus !== "PENDING" && <StatusBadge status={person.verificationStatus} />}
      <div className="date-grid">
        <div><CalendarDays size={19} /><span>Policy renewal<strong>1 April 2027</strong></span></div>
        <div><CalendarDays size={19} /><span>Proposed demo deadline<strong>15 March 2027</strong></span></div>
        <div><Clock3 size={19} /><span>Time to verify<strong>60 seconds</strong></span></div>
      </div>
      <div className="invite-progress">
        <div><span><UsersRound size={19} /> {department.department} verified</span><strong>{department.percentage}%</strong></div>
        <Progress value={department.percentage} label={department.department + " verification progress"} />
        <p>{verified.percentage}% of employees at Client A have already verified their details.</p>
      </div>
      <button className="button primary" onClick={() => { setDraft(detailsFrom(person)); setConfirmed(false); go(1); }}>Check my health cover <ArrowRight size={18} /></button>
    </section>}

    {step >= 1 && step <= 3 && <section className="panel flow-panel">
      <div className="flow-progress">
        <div><span>Step {step} of 3</span><strong>{["Personal", "Family", "Confirm"][step - 1]}</strong></div>
        <Progress value={step / 3 * 100} label={`Step ${step} of 3`} />
      </div>
      <h1 tabIndex={-1} ref={headingRef}>{headings[step - 1]}</h1>

      {step === 1 && <form noValidate onSubmit={event => {
        event.preventDefault();
        const result = personalSchema.safeParse(details);
        if (!result.success) { setErrors(fieldErrors(result.error.issues)); return; }
        setDraft({ ...details, ...result.data });
        go(2);
      }}>
        <p className="section-intro">Check what HR has on file. You can update your name and date of birth.</p>
        <div className="field-grid">
          <Field label="Employee ID" name="employee-id"><input readOnly id="employee-id" value={person.employeeId} /></Field>
          <Field label="Department" name="department"><input readOnly id="department" value={person.department} /></Field>
          <Field label="Full name" name="full-name" error={errors.fullName}>
            <input id="full-name" value={details.fullName} onChange={event => editPerson("fullName", event.target.value)} required aria-invalid={!!errors.fullName} aria-describedby={errors.fullName ? "full-name-error" : undefined} />
          </Field>
          <Field label="Date of birth" name="dob" error={errors.dateOfBirth}>
            <input type="date" id="dob" min="1900-01-01" max={today} value={details.dateOfBirth} onChange={event => editPerson("dateOfBirth", event.target.value)} required aria-invalid={!!errors.dateOfBirth} aria-describedby={errors.dateOfBirth ? "dob-error" : undefined} />
          </Field>
        </div>
        <div className="quiet inline-note"><LockKeyhole size={16} /> HR manages your employee ID and department. If your department is wrong, ask HR to update it before confirming.</div>
        <Link href="/verify" className="text-link">Choose a different demo profile</Link>
        <div className="flow-actions"><button type="button" className="button secondary" onClick={() => go(0)}><ArrowLeft size={16} /> Back</button><button className="button primary">Continue <ArrowRight size={17} /></button></div>
      </form>}

      {step === 2 && <>
        <p className="section-intro">Review the family members HR has on file. {eligibilityNotice}</p>
        {details.dependents.length === 0 && <div className="empty-box"><UsersRound size={24} /><strong>No dependents listed</strong><p>Continue if this is correct, or add a missing dependent.</p></div>}
        <ul className="dependents-list">
          {details.dependents.map(dependent => <li key={dependent.dependentId}>
            <div className="dependent-card">
              <span className="icon-tile"><UsersRound size={19} /></span>
              <div><strong>{dependent.fullName}</strong><p>{dependent.relationship} · {dobText(dependent.dateOfBirth)}</p></div>
              <div className="dependent-actions">
                <button type="button" className="text-link" aria-label={`Edit ${dependent.fullName}`} onClick={() => openEditor(dependent)}>Edit</button>
                <button type="button" className="icon-button" aria-label={`Request removal of ${dependent.fullName}`} onClick={() => { setEditor(null); setRemoval(dependent.dependentId); }}><Trash2 size={17} /></button>
              </div>
            </div>
            {removal === dependent.dependentId && <div className="removal-box">
              <p>Request removal of {dependent.fullName}? HR can review the request and the original record.</p>
              <div><button type="button" className="button secondary compact" onClick={() => setRemoval(null)}>Cancel</button>
                <button type="button" className="button danger compact" onClick={() => {
                  setDraft({ ...details, dependents: details.dependents.filter(member => member.dependentId !== removal) });
                  setRemoval(null);
                  setMessage("");
                }}>Confirm removal request</button></div>
            </div>}
          </li>)}
        </ul>
        {editor ? <form className="dependent-editor" noValidate onSubmit={saveDependent}>
          <h2>{details.dependents.some(member => member.dependentId === editor.dependentId) ? "Edit dependent" : "Add a dependent"}</h2>
          <div className="field-grid">
            <Field label="Dependent full name" name="dependent-name" error={editorErrors.fullName}>
              <input id="dependent-name" ref={dependentNameRef} value={editor.fullName} onChange={event => { setEditor({ ...editor, fullName: event.target.value }); setEditorErrors({ ...editorErrors, fullName: undefined }); }} aria-invalid={!!editorErrors.fullName} aria-describedby={editorErrors.fullName ? "dependent-name-error" : undefined} required />
            </Field>
            <Field label="Relationship" name="relationship" error={editorErrors.relationship}>
              <select id="relationship" value={editor.relationship} onChange={event => setEditor({ ...editor, relationship: event.target.value as Relationship })}>
                {relationships.map(relationship => <option key={relationship}>{relationship}</option>)}
              </select>
            </Field>
            <Field label="Dependent date of birth" name="dependent-dob" error={editorErrors.dateOfBirth}>
              <input type="date" id="dependent-dob" min="1900-01-01" max={today} value={editor.dateOfBirth}
                onChange={event => { setEditor({ ...editor, dateOfBirth: event.target.value }); setEditorErrors({ ...editorErrors, dateOfBirth: undefined }); }} aria-invalid={!!editorErrors.dateOfBirth} aria-describedby={editorErrors.dateOfBirth ? "dependent-dob-error" : undefined} required />
            </Field>
          </div>
          <div className="editor-actions"><button type="button" className="button secondary" onClick={() => setEditor(null)}>Cancel</button><button className="button primary">Save dependent</button></div>
        </form> : <button type="button" className="button secondary add-button" onClick={() => openEditor()}><Plus size={18} /> Add missing dependent</button>}
        {changes.some(change => change.changeType === "REMOVAL_REQUESTED") && <p className="quiet inline-note"><Info size={16} /> Removal requests will appear in your review summary.</p>}
        {message && <p role="alert" className="error-text">{message}</p>}
        <div className="flow-actions">
          <button type="button" className="button secondary" onClick={() => { setEditor(null); setRemoval(null); go(1); }}><ArrowLeft size={16} /> Back</button>
          <button type="button" className="button primary" disabled={!!editor || !!removal} onClick={() => {
            const result = memberDetailsSchema.safeParse(details);
            if (!result.success) {
              const issue = result.error.issues[0];
              const index = issue.path[0] === "dependents" ? issue.path[1] : null;
              const member = typeof index === "number" ? details.dependents[index] : null;
              setMessage(member ? member.fullName + " — " + issue.message : issue.message);
              return;
            }
            setConfirmed(false);
            go(3);
          }}>Continue <ArrowRight size={17} /></button>
        </div>
      </>}

      {step === 3 && <form onSubmit={event => {
        event.preventDefault();
        try { submit(employeeId, details, confirmed); go(4); }
        catch (error) { setMessage(error instanceof Error ? error.message : "Submission failed. Please try again."); }
      }}>
        <p className="section-intro">Make sure your submission is accurate before sending it to HR.</p>
        <div className="review-box">
          <h2><IdCard size={19} /> Personal details</h2>
          <dl className="details-grid"><div><dt>Full name</dt><dd>{details.fullName}</dd></div><div><dt>Date of birth</dt><dd>{dobText(details.dateOfBirth)}</dd></div><div><dt>Employee ID</dt><dd>{person.employeeId}</dd></div><div><dt>Department</dt><dd>{person.department}</dd></div></dl>
          <h2><UsersRound size={19} /> Family and dependents</h2>
          {details.dependents.length ? <ul className="review-members">{details.dependents.map(member => <li key={member.dependentId}><strong>{member.fullName}</strong><span>{member.relationship} · {dobText(member.dateOfBirth)}</span></li>)}</ul> : <p className="quiet">No dependents listed.</p>}
          <p className="review-total"><strong>{details.dependents.length + 1}</strong> proposed insured-member records for HR review</p>
        </div>
        <div className="review-changes"><h2>Changes for HR</h2><Changes changes={changes} /></div>
        <label className="confirm-label"><input type="checkbox" checked={confirmed} onChange={event => setConfirmed(event.target.checked)} required /><span>I confirm that the information provided is accurate to the best of my knowledge.</span></label>
        {message && <p role="alert" className="error-text">{message}</p>}
        <div className="flow-actions"><button type="button" className="button secondary" onClick={() => go(2)}><ArrowLeft size={16} /> Back</button><button className="button primary" disabled={!confirmed}>Submit verification <Check size={17} /></button></div>
      </form>}
    </section>}

    {step === 4 && <section className="panel splash success">
      <span className="icon-tile"><BadgeCheck size={32} /></span>
      <h1 tabIndex={-1} ref={headingRef}>You&apos;re verified!</h1>
      <p>Your personal and family details are ready for HR review.</p>
      <div className="success-metrics"><div><strong>{department.percentage}%</strong><span>{department.department} verified</span></div><div><strong>{verified.percentage}%</strong><span>Client A verified</span></div></div>
      <div className="notice"><Info size={19} /><p>{coverageNotice}</p></div>
      <div className="success-actions">
        <Link href="/" className="button primary"><House size={18} /> Return to demo home</Link>
        <button className="button secondary" onClick={copyReminder}><Copy size={17} /> {copied ? "Reminder copied" : "Copy colleague reminder"}</button>
      </div>
      {showReminder && <textarea className="reminder" readOnly aria-label="Reminder to copy" value={reminder} />}
    </section>}
  </div>;
}
