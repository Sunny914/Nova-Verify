"use client";

import Link from "next/link";
import { useRef, useState } from "react";
import { Activity, ArrowLeft, ArrowRight, BadgeCheck, ChevronLeft, ChevronRight, CircleCheck, Clock3, Download, FileSpreadsheet, History, Info, LayoutDashboard, LockKeyhole, PencilLine, RotateCcw, Search, UserRoundPlus, UsersRound, X } from "lucide-react";
import { useVerification } from "../context/verification-context";
import { createCsv, exportAvailability } from "../lib/csv";
import { getDepartmentMetrics, getMetrics } from "../lib/metrics";
import { dateLabel, timestampLabel } from "../lib/verification";
import { departments, statusLabels, type Dependent, type Employee, type VerificationStatus } from "../types";
import { Changes, Progress, StatusBadge } from "./shared";

const pageSize = 10;

function downloadCsv(contents: string, filename: string) {
  const url = URL.createObjectURL(new Blob(["\uFEFF", contents], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function RecordDetails({ fullName, dateOfBirth, dependents }: { fullName: string; dateOfBirth: string; dependents: ReadonlyArray<Readonly<Dependent>> }) {
  return <>
    <dl className="details-grid"><div><dt>Full name</dt><dd>{fullName}</dd></div><div><dt>Date of birth</dt><dd>{dateOfBirth ? dateLabel(dateOfBirth) : "Missing"}</dd></div></dl>
    <h4>Dependents ({dependents.length})</h4>
    {dependents.length ? <ul className="record-members">{dependents.map(person => <li key={person.dependentId}>
      <strong>{person.fullName}</strong><span>{person.relationship} · {person.dateOfBirth ? dateLabel(person.dateOfBirth) : "Date of birth missing"}</span>
    </li>)}</ul> : <p className="quiet">No dependents listed.</p>}
  </>;
}

function EmployeeDetails({ employee }: { employee: Employee }) {
  return <>
    <p className="drawer-meta">{employee.employeeId} · {employee.department}</p>
    <div className="drawer-status"><StatusBadge status={employee.verificationStatus} /><span><Clock3 size={15} /> {employee.verifiedAt ? timestampLabel(employee.verifiedAt) : "Awaiting verification"}</span></div>
    <div className="drawer-records">
      <section><h3><History size={17} /> Original information</h3><RecordDetails {...employee.originalSnapshot} /></section>
      <section><h3><BadgeCheck size={17} /> Latest verified information</h3>
        {employee.verifiedAt ? <RecordDetails {...employee} /> : <p className="quiet">No verified submission yet.</p>}
      </section>
    </div>
    <h3 className="drawer-changes">Corrections and requests</h3>
    <Changes changes={employee.changes} />
    {employee.changes.some(change => change.entityType === "DEPENDENT") && <div className="notice"><Info size={18} /><p>Review dependent corrections, additions and removal requests against the policy’s eligibility rules before sending the renewal file.</p></div>}
  </>;
}

export function HrDashboard() {
  const { employees, reset } = useVerification();
  const [search, setSearch] = useState("");
  const [department, setDepartment] = useState("");
  const [status, setStatus] = useState("");
  const [page, setPage] = useState(1);
  const [selected, setSelected] = useState<string | null>(null);
  const [announcement, setAnnouncement] = useState("");
  const drawerRef = useRef<HTMLDialogElement>(null);
  const resetRef = useRef<HTMLDialogElement>(null);

  const stats = getMetrics(employees);
  const teams = getDepartmentMetrics(employees);
  const verifiedReason = exportAvailability(employees, false);
  const fullReason = exportAvailability(employees, true);
  const term = search.trim().toLowerCase();
  const filtered = employees.filter(employee =>
    (!term || employee.employeeId.toLowerCase().includes(term) || employee.fullName.toLowerCase().includes(term)) &&
    (!department || employee.department === department) && (!status || employee.verificationStatus === status));
  const activePage = Math.max(1, Math.min(page, Math.ceil(filtered.length / pageSize)));
  const start = (activePage - 1) * pageSize;
  const visible = filtered.slice(start, start + pageSize);
  const current = employees.find(employee => employee.employeeId === selected);

  const kpis = [
    { label: "Total employees", value: stats.total, Icon: UsersRound },
    { label: "Verified employees", value: stats.verified, Icon: BadgeCheck },
    { label: "Pending verification", value: stats.pending, Icon: Clock3 },
    { label: "Completion rate", value: stats.percentage + "%", Icon: Activity },
    { label: "Verified without changes", value: stats.unchanged, Icon: CircleCheck },
    { label: "Verified with changes", value: stats.changed, Icon: PencilLine },
    { label: "Proposed member records", value: stats.members, Icon: FileSpreadsheet },
    { label: "Dependent additions", value: stats.additions, Icon: UserRoundPlus },
  ];

  function exportFile(full: boolean) {
    try {
      const filename = full ? "nova-verify-full-renewal-hr-review.csv" : "nova-verify-verified-records.csv";
      downloadCsv(createCsv(employees, full), filename);
      setAnnouncement("Downloaded " + filename);
    } catch (error) {
      setAnnouncement(error instanceof Error ? error.message : "The file could not be downloaded.");
    }
  }

  return <div className="shell dashboard">
    <Link href="/" className="text-link back-home"><ArrowLeft size={16} /> Demo home</Link>
    <div className="dashboard-title">
      <div><p className="eyebrow"><LayoutDashboard size={15} /> CLIENT A · HR DEMO</p><h1>Verification dashboard</h1><p>Track employee verification and review corrections for the 1 April 2027 renewal.</p></div>
      <button className="button secondary" onClick={() => resetRef.current?.showModal()}><RotateCcw size={16} /> Reset demo data</button>
    </div>
    <p className="sr-only" role="status">{announcement}</p>

    <section aria-label="Verification metrics" className="kpi-grid">
      {kpis.map(({ Icon, label, value }, index) => <article className="panel kpi" key={label}>
        <span className={`icon-tile ${index === 2 ? "amber-tile" : ""}`}><Icon size={19} /></span>
        <div><p>{label}</p><strong>{value}</strong></div>
      </article>)}
    </section>

    <div className="dashboard-grid">
      <section className="panel dash-panel">
        <div className="dash-heading"><h2>Department progress</h2><p>See which teams could use a reminder.</p></div>
        <div className="team-list">
          {teams.map(team => <div className="team" key={team.department}>
            <div><strong>{team.department}</strong><strong>{team.percentage}%</strong></div>
            <Progress value={team.percentage} label={team.department + " verification progress"} />
            <p>{team.verified} of {team.total} verified <span>{team.pending} pending</span></p>
          </div>)}
        </div>
      </section>
      <section className="panel dash-panel exports">
        <div className="dash-heading"><h2>Renewal exports</h2><p>Download proposed member records for HR review. Additions and removal requests are flagged in the file.</p></div>
        <div className="export-row">
          <div><h3>Verified records</h3><p id="verified-export-note">{verifiedReason ?? (stats.pending ? `Verified subset for HR review · ${stats.verified} of ${stats.total} employees.` : "All verified employees · for HR review.")}</p></div>
          <button className="button primary compact" disabled={!!verifiedReason} aria-describedby="verified-export-note" onClick={() => exportFile(false)}><Download size={16} /> Export verified records</button>
        </div>
        <div className="export-row">
          <div><h3>Full renewal file</h3><p id="full-export-note">{fullReason ?? "All employees have verified. Review policy eligibility before sending the file."}</p></div>
          <button className="button secondary compact" disabled={!!fullReason} aria-describedby="full-export-note" onClick={() => exportFile(true)}>{fullReason ? <LockKeyhole size={16} /> : <Download size={16} />} Export full renewal file</button>
        </div>
        <p className="quiet inline-note export-note"><Info size={16} /> CSV uses a proposed demo schema. HR and insurer approval still apply.</p>
      </section>
    </div>

    <section className="panel employees-panel">
      <div className="table-heading">
        <div className="dash-heading"><h2>Employee records</h2><p>Find records and review submitted corrections.</p></div>
        <div className="filters">
          <label className="search-box"><Search size={17} /><span className="sr-only">Search employees</span>
            <input type="search" placeholder="Search name or ID" value={search} onChange={event => { setSearch(event.target.value); setPage(1); }} />
          </label>
          <label><span className="sr-only">Filter by department</span><select value={department} onChange={event => { setDepartment(event.target.value); setPage(1); }}>
            <option value="">All departments</option>{departments.map(team => <option key={team}>{team}</option>)}
          </select></label>
          <label><span className="sr-only">Filter by verification status</span><select value={status} onChange={event => { setStatus(event.target.value); setPage(1); }}>
            <option value="">All statuses</option>{(Object.entries(statusLabels) as [VerificationStatus, string][]).map(([value, label]) => <option value={value} key={value}>{value === "VERIFIED_NO_CHANGES" ? "Verified without changes" : label}</option>)}
          </select></label>
        </div>
      </div>
      {visible.length ? <div className="table-wrap"><table>
        <thead><tr><th scope="col">Employee</th><th scope="col">Department</th><th scope="col">Dependents</th><th scope="col">Status</th><th scope="col">Changes</th><th scope="col">Verified at</th><th scope="col"><span className="sr-only">Actions</span></th></tr></thead>
        <tbody>
          {visible.map(employee => <tr key={employee.employeeId}>
            <td><strong>{employee.fullName}</strong><small>{employee.employeeId}</small></td>
            <td data-label="Department">{employee.department}</td>
            <td data-label="Dependents">{employee.dependents.length}</td>
            <td data-label="Status"><StatusBadge status={employee.verificationStatus} /></td>
            <td data-label="Changes">{employee.changes.length}</td>
            <td data-label="Verified at">{timestampLabel(employee.verifiedAt)}</td>
            <td><button className="text-link" aria-label={`View details for ${employee.fullName}`} onClick={() => {
              setSelected(employee.employeeId);
              drawerRef.current?.showModal();
            }}>View details <ArrowRight size={15} /></button></td>
          </tr>)}
        </tbody>
      </table></div> : <div className="empty-box table-empty"><Search size={22} /><strong>No employees match these filters</strong><button className="text-link" onClick={() => { setSearch(""); setDepartment(""); setStatus(""); setPage(1); }}>Clear filters</button></div>}
      {!!filtered.length && <div className="pagination"><p>Showing {start + 1}–{start + visible.length} of {filtered.length} employees</p><div><button className="icon-button" aria-label="Previous page" disabled={activePage === 1} onClick={() => setPage(activePage - 1)}><ChevronLeft size={18} /></button><button className="icon-button" aria-label="Next page" disabled={start + pageSize >= filtered.length} onClick={() => setPage(activePage + 1)}><ChevronRight size={18} /></button></div></div>}
    </section>

    <dialog className="drawer" ref={drawerRef} aria-labelledby="drawer-title" onClose={() => setSelected(null)}>
      <div className="dialog-title"><h2 id="drawer-title">{current?.fullName ?? "Employee details"}</h2><button className="icon-button" autoFocus aria-label="Close employee details" onClick={() => drawerRef.current?.close()}><X size={20} /></button></div>
      {current && <EmployeeDetails employee={current} />}
    </dialog>
    <dialog className="reset-dialog" ref={resetRef} aria-labelledby="reset-title">
      <div className="dialog-title"><h2 id="reset-title">Reset demo data?</h2></div>
      <p>This replaces all changes in this browser with the original 100 synthetic records.</p>
      <div className="editor-actions"><button className="button secondary" autoFocus onClick={() => resetRef.current?.close()}>Cancel</button><button className="button danger" onClick={() => {
        reset();
        setSearch("");
        setDepartment("");
        setStatus("");
        setPage(1);
        setAnnouncement("Demo data reset.");
        resetRef.current?.close();
      }}>Reset demo data</button></div>
    </dialog>
  </div>;
}
