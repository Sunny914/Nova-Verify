"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, BadgeCheck, LockKeyhole, ShieldCheck } from "lucide-react";
import { useVerification } from "../context/verification-context";
import { statusLabels, type ChangeRecord, type VerificationStatus } from "../types";
import { fieldLabels } from "../lib/verification";

export function Brand() {
  return <Link href="/" className="brand" aria-label="Nova Verify home">
    <span className="brand-icon"><ShieldCheck size={22} strokeWidth={2.2} /></span>
    <span>Nova<span className="brand-accent">Verify</span></span>
  </Link>;
}

export function Header() {
  const path = usePathname();
  return <header className="site-header">
    <div className="shell header-inner">
      <Brand />
      <nav className="top-nav" aria-label="Main navigation">
        <Link href="/verify/NV-079" aria-current={path.startsWith("/verify") ? "page" : undefined}>Employee demo</Link>
        <Link href="/hr" className="nav-hr" aria-current={path === "/hr" ? "page" : undefined}>HR dashboard <ArrowUpRight size={15} /></Link>
      </nav>
    </div>
  </header>;
}

export function Footer() {
  return <footer className="site-footer">
    <div className="shell footer-inner">
      <span><ShieldCheck size={17} /> Nova Verify</span>
      <p><LockKeyhole size={14} /> Assignment prototype · Synthetic data only</p>
    </div>
  </footer>;
}

export function StorageNotice() {
  const { persistence } = useVerification();
  return persistence ? null : <div className="storage-warning" role="status">Browser storage is unavailable or unreadable. Changes may only last until this page is refreshed.</div>;
}

export function StatusBadge({ status }: { status: VerificationStatus }) {
  return <span className={`status status-${status.toLowerCase()}`}><i />{statusLabels[status]}</span>;
}

export function Progress({ value, label }: { value: number; label: string }) {
  return <progress className="progress" value={value} max={100} aria-label={label} />;
}

const changeLabels = { UPDATED: "Updated", ADDED: "Added for review", REMOVAL_REQUESTED: "Removal requested" };

export function Changes({ changes }: { changes: ChangeRecord[] }) {
  if (!changes.length) return <p className="quiet inline-note"><BadgeCheck size={17} /> No changes to the original records.</p>;
  return <ul className="changes-list">
    {changes.map(change => <li key={change.entityId + ":" + change.field}>
      <div className="change-title"><strong>{fieldLabels[change.field]}</strong><span>{changeLabels[change.changeType]}</span></div>
      <small>{change.entityType === "EMPLOYEE" ? "Employee" : change.entityId}</small>
      <dl>
        {change.previousValue !== null && <div><dt>Before</dt><dd>{change.previousValue || "Missing"}</dd></div>}
        {change.newValue !== null && <div><dt>After</dt><dd>{change.newValue}</dd></div>}
      </dl>
    </li>)}
  </ul>;
}
