import { BriefcaseBusiness, CalendarClock, CircleCheck, ClipboardCheck, MessageSquareText, XCircle } from 'lucide-react';

const cards = [
  { key: 'total', label: 'Total applications', icon: BriefcaseBusiness, tone: 'tone-blue' },
  { key: 'Applied', label: 'Applied', icon: ClipboardCheck, tone: 'tone-slate' },
  { key: 'Assessment', label: 'Assessments', icon: CircleCheck, tone: 'tone-violet' },
  { key: 'Interview', label: 'Interviews', icon: CalendarClock, tone: 'tone-amber' },
  { key: 'Offered', label: 'Offers', icon: MessageSquareText, tone: 'tone-green' },
  { key: 'Rejected', label: 'Rejected', icon: XCircle, tone: 'tone-red' },
];

export default function StatsCards({ stats }) {
  return (
    <section className="stats-grid" aria-label="Application totals">
      {cards.map(({ key, label, icon: Icon, tone }) => <article className="stat-card" key={key}><span className={`stat-icon ${tone}`}><Icon size={18} /></span><div><p>{label}</p><strong>{key === 'total' ? stats.totalApplications : stats.statusCounts?.[key] ?? 0}</strong></div></article>)}
    </section>
  );
}
