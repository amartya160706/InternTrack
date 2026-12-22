import { countOf } from '../../lib/format.js';

/** The dashboard's key figures, worked out from the counts the API returns. */
export function summarize({ totalApplications = 0, statusCounts = {} }) {
  const count = (status) => statusCounts[status] ?? 0;
  const heardBack = totalApplications - count('Applied');
  return {
    total: totalApplications,
    inProgress: count('Applied') + count('Assessment') + count('Interview'),
    heardBack,
    heardBackShare: totalApplications ? Math.round((heardBack / totalApplications) * 100) : null,
    offers: count('Offered'),
  };
}

/** The same figures as one sentence, for a reader who only glances at the page. */
export function describe({ total, inProgress, offers }) {
  if (!total) return 'Nothing tracked yet. Add your first application and this page fills in as you go.';
  const open = inProgress ? `${inProgress} ${inProgress === 1 ? 'is' : 'are'} in progress` : 'None are in progress';
  const won = offers ? ` and ${offers} ${offers === 1 ? 'has' : 'have'} an offer` : '';
  return `You’re tracking ${countOf(total, 'application')}. ${open}${won}.`;
}
