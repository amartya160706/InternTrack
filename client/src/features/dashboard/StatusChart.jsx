import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts';

const segments = [
  { name: 'Applied', color: '#5669db' },
  { name: 'Assessment', color: '#9276e8' },
  { name: 'Interview', color: '#e7a643' },
  { name: 'Offered', color: '#31a77c' },
  { name: 'Rejected', color: '#cf6f78' },
];

export default function StatusChart({ statusCounts }) {
  const data = segments.map(({ name, color }) => ({ name, value: statusCounts?.[name] || 0, color }));
  const total = data.reduce((sum, item) => sum + item.value, 0);
  return (
    <section className="surface-card chart-card">
      <div className="section-heading"><div><h2>Application status</h2><p>How your opportunities are progressing</p></div></div>
      {total === 0 ? <div className="chart-empty"><span className="chart-empty-ring" /><span>Add your first application to see your progress.</span></div> : <div className="chart-layout">
        <div className="donut-wrap"><div className="donut-graphic" aria-hidden="true"><ResponsiveContainer width="100%" height="100%"><PieChart><Pie data={data} dataKey="value" nameKey="name" innerRadius="68%" outerRadius="91%" paddingAngle={3} stroke="none" rootTabIndex={-1}>{data.map((entry) => <Cell key={entry.name} fill={entry.color} />)}</Pie><Tooltip formatter={(value, name) => [`${value} application${value === 1 ? '' : 's'}`, name]} contentStyle={{ border: '1px solid #e8ebf1', borderRadius: 12, boxShadow: '0 8px 24px #15213a12' }} /></PieChart></ResponsiveContainer></div><div className="donut-center"><strong>{total}</strong><span>tracked</span></div></div>
        <ul className="chart-legend" aria-label="Applications by status">{data.map((item) => <li key={item.name}><span className="legend-dot" style={{ background: item.color }} /><span>{item.name}</span><strong>{item.value}</strong></li>)}</ul>
      </div>}
    </section>
  );
}
