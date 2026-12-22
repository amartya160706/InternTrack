export const APPLICATION_STATUSES = ['Applied', 'Assessment', 'Interview', 'Offered', 'Rejected'];

/** The statuses that follow one another. "Rejected" can end an application at any point, so it is not a step. */
export const STAGES = APPLICATION_STATUSES.filter((status) => status !== 'Rejected');
