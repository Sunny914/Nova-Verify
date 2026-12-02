"use client";

import Image from "next/image";
import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, BadgeCheck, CalendarDays, Check, ClipboardCheck, Clock3, LayoutDashboard, PencilLine, ScanSearch, UsersRound } from "lucide-react";
import { Progress } from "../components/shared";
import { useVerification } from "../context/verification-context";
import { demoProfiles } from "../lib/seed-data";
import { getMetrics } from "../lib/metrics";

const steps = [
  { title: "Review", description: "Check the personal and family details your HR team already has on file.", icon: ScanSearch },
  { title: "Correct", description: "Fix anything that looks off and add any missing family members for HR to review.", icon: PencilLine },
  { title: "Confirm", description: "Send your verified details to HR so they can prepare the renewal file.", icon: ClipboardCheck },
];

export default function Home() {
  const { employees } = useVerification();
  const metrics = getMetrics(employees);
  return <>
    <section className="hero">
      <div className="shell hero-grid">
        <div className="hero-content">
          <p className="eyebrow hero-tag"><CalendarDays size={15} /> HEALTH INSURANCE RENEWAL <span /> 2027</p>
          <h1>Is your family<br /><em>covered?</em></h1>
          <p className="hero-text">Take 60 seconds to review your personal and family details before your new health insurance begins.</p>
          <div className="hero-actions">
            <Link href="/verify/NV-079" className="button primary">Verify my details <ArrowRight size={18} /></Link>
            <Link href="/hr" className="button secondary"><LayoutDashboard size={17} /> Open HR dashboard</Link>
          </div>
          <p className="hero-note"><Clock3 size={15} /> About 60 seconds <span /> <Check size={15} /> No account needed for the demo</p>
        </div>
        <div className="hero-illustration">
          <Image src="/family-shield.svg" alt="A shield protecting a family" width={520} height={410} priority />
        </div>
      </div>
    </section>
    <section className="peer-section" aria-label="Company verification progress">
      <div className="shell peer-inner">
        <div className="peer-copy">
          <span className="icon-tile"><UsersRound size={22} /></span>
          <div><h2>You’re in good company.</h2><p>{metrics.verified} of {metrics.total} people at Client A have verified their details.</p></div>
        </div>
        <div className="peer-progress">
          <div><span>Company verification progress</span><strong>{metrics.percentage}%</strong></div>
          <Progress value={metrics.percentage} label="Company verification progress" />
        </div>
      </div>
    </section>
    <section className="shell how-section">
      <div className="section-heading">
        <p className="eyebrow">HOW IT WORKS</p>
        <h2>A minute today. One less worry tomorrow.</h2>
      </div>
      <div className="steps-grid">
        {steps.map(({ title, description, icon: Icon }) => <article className="step-card" key={title}>
          <span className="icon-tile"><Icon size={22} /></span><h3>{title}</h3><p>{description}</p>
        </article>)}
      </div>
      <a className="text-link sample-jump" href="#demo-profiles">Explore demo profiles <ArrowDown size={16} /></a>
    </section>
    <section className="demo-section" id="demo-profiles">
      <div className="shell">
        <div className="section-heading left"><p className="eyebrow"><BadgeCheck size={15} /> SYNTHETIC DATA ONLY</p><h2>Try a sample employee profile</h2><p>Each profile is fictional. Pick one to see how verification works.</p></div>
        <div className="steps-grid">
          {demoProfiles.map(profile => <Link className="sample-card" key={profile.id} href={`/verify/${profile.id}`}>
            <div><small>{profile.id}</small><h3>{profile.label}</h3><p>{profile.scenario}</p></div><ArrowUpRight size={19} />
          </Link>)}
        </div>
      </div>
    </section>
  </>;
}
