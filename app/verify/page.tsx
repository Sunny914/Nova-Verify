"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { ArrowLeft, ArrowRight, IdCard } from "lucide-react";
import { useVerification } from "../../context/verification-context";
import { demoProfiles } from "../../lib/seed-data";

export default function FindProfile() {
  const router = useRouter();
  const { employees } = useVerification();
  const [employeeId, setEmployeeId] = useState("");
  const [error, setError] = useState("");

  function openProfile(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const enteredId = employeeId.trim();
    if (!enteredId) {
      setError("Enter a demo employee ID, such as NV-079.");
      return;
    }
    const match = /^NV\s*-?\s*(\d{3})$/i.exec(enteredId);
    const id = match ? `NV-${match[1]}` : null;
    if (!id || !employees.some(employee => employee.employeeId === id)) {
      setError("No demo profile matches that ID. Try NV-079 or choose a sample below.");
      return;
    }
    router.push(`/verify/${id}`);
  }

  return <div className="flow-shell">
    <Link href="/" className="text-link back-home"><ArrowLeft size={16} /> Demo home</Link>
    <section className="panel flow-panel">
      <p className="eyebrow"><IdCard size={17} /> Employee demo</p>
      <h1>Find your demo profile</h1>
      <p className="section-intro">Enter a synthetic employee ID to open a prefilled verification form. Use demo data only.</p>
      <form noValidate onSubmit={openProfile}>
        <div className="field">
          <label htmlFor="demo-employee-id">Demo employee ID</label>
          <input id="demo-employee-id" value={employeeId} onChange={event => {
            setEmployeeId(event.target.value);
            setError("");
          }} placeholder="NV-079" autoComplete="off" autoCapitalize="characters" spellCheck={false}
            required aria-invalid={!!error} aria-describedby={error ? "demo-employee-id-error" : "demo-employee-id-hint"} />
          <p className="quiet mt-2" id="demo-employee-id-hint">You can type NV-079 or nv 079.</p>
          {error && <p className="error-text" id="demo-employee-id-error" role="alert">{error}</p>}
        </div>
        <div className="flow-actions">
          <button className="button primary">Open profile <ArrowRight size={17} /></button>
        </div>
      </form>
      <div className="section-intro">
        <h2 className="font-semibold text-[var(--strong)]">Try a sample profile</h2>
        <ul className="mt-2 grid gap-2">
          {demoProfiles.map(profile => <li key={profile.id}>
            <Link className="sample-card" href={`/verify/${profile.id}`}>
              <div><small>{profile.id}</small><h3>{profile.label}</h3><p>{profile.scenario}</p></div>
              <ArrowRight size={17} />
            </Link>
          </li>)}
        </ul>
      </div>
    </section>
  </div>;
}
