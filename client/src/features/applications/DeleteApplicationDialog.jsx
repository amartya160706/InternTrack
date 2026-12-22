import { useState } from 'react';
import ConfirmDialog from '../../components/common/ConfirmDialog.jsx';
import api from '../../lib/api.js';
import { getErrorMessage } from '../../lib/format.js';

/** Asks before deleting an application, then deletes it. Shared by the list and the details page. */
export default function DeleteApplicationDialog({ application, onDeleted, onCancel }) {
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  async function remove() {
    setBusy(true);
    setError('');
    try {
      await api.delete(`/applications/${application._id}`);
      onDeleted(application);
    } catch (requestError) {
      setError(getErrorMessage(requestError, 'Could not delete this application.'));
      setBusy(false);
    }
  }

  return (
    <ConfirmDialog
      title="Delete this application?"
      message={`The ${application.role} application at ${application.companyName} will be removed for good. This cannot be undone.`}
      confirmLabel="Delete application"
      busyLabel="Deleting…"
      busy={busy}
      error={error}
      onCancel={onCancel}
      onConfirm={remove}
    />
  );
}
