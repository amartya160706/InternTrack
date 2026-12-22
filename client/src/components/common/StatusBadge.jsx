const statusClass = {
  Applied: 'status-applied',
  Assessment: 'status-assessment',
  Interview: 'status-interview',
  Offered: 'status-offered',
  Rejected: 'status-rejected',
};

export default function StatusBadge({ status }) {
  return <span className={`status-badge ${statusClass[status] || ''}`}>{status || 'Applied'}</span>;
}
