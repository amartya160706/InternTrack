import { ArrowDown, ArrowUp, ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react';
import { Link } from 'react-router-dom';
import IconButton from '../../components/common/IconButton.jsx';
import Monogram from '../../components/common/Monogram.jsx';
import StatusBadge from '../../components/common/StatusBadge.jsx';
import { applicationDay, formatApplicationDate, formatDate, formatDaysAgo } from '../../lib/format.js';

function SortHeader({ field, filters, onSort, children }) {
  const active = filters.sortBy === field;
  const Icon = !active ? ArrowUpDown : filters.order === 'asc' ? ArrowUp : ArrowDown;
  return (
    <th scope="col" aria-sort={active ? (filters.order === 'asc' ? 'ascending' : 'descending') : undefined}>
      <button className="sort-header" type="button" onClick={() => onSort(field)}>{children}<Icon size={14} aria-hidden="true" /></button>
    </th>
  );
}

function Company({ application, listPath }) {
  return (
    <div className="company-cell">
      <Monogram name={application.companyName} />
      <div className="company-role">
        <Link to={`/applications/${application._id}`} state={{ list: listPath }}>{application.companyName}</Link>
        <span>{application.role}</span>
      </div>
    </div>
  );
}

function DateWithAge({ date, day }) {
  return <><span className="date">{date}</span><span className="date-age">{formatDaysAgo(day)}</span></>;
}

function RowActions({ application, listPath, onDelete }) {
  const { _id: id, companyName } = application;
  return (
    <div className="row-actions">
      <IconButton to={`/applications/${id}`} state={{ list: listPath }} label={`View ${companyName} details`} tooltip="View"><Eye size={17} /></IconButton>
      <IconButton to={`/applications/${id}/edit`} state={{ list: listPath }} label={`Edit ${companyName}`} tooltip="Edit"><Pencil size={16} /></IconButton>
      <IconButton danger label={`Delete ${companyName}`} tooltip="Delete" onClick={() => onDelete(application)}><Trash2 size={16} /></IconButton>
    </div>
  );
}

/** The list as a table on larger screens and as cards on phones. The stylesheet shows one of the two. */
export default function ApplicationTable({ applications, filters, listPath, onSort, onDelete }) {
  return (
    <>
      <div className="application-table-wrap">
        <table className="application-table">
          <thead>
            <tr>
              <SortHeader field="companyName" filters={filters} onSort={onSort}>Company and role</SortHeader>
              <th scope="col">Status</th>
              <SortHeader field="applicationDate" filters={filters} onSort={onSort}>Applied on</SortHeader>
              <SortHeader field="updatedAt" filters={filters} onSort={onSort}>Last updated</SortHeader>
              <th scope="col"><span className="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody>
            {applications.map((application) => (
              <tr key={application._id}>
                <td><Company application={application} listPath={listPath} /></td>
                <td><StatusBadge status={application.status} /></td>
                <td><DateWithAge date={formatApplicationDate(application.applicationDate)} day={applicationDay(application.applicationDate)} /></td>
                <td><DateWithAge date={formatDate(application.updatedAt)} day={application.updatedAt} /></td>
                <td><RowActions application={application} listPath={listPath} onDelete={onDelete} /></td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <ul className="application-cards">
        {applications.map((application) => (
          <li key={application._id}>
            <Company application={application} listPath={listPath} />
            <StatusBadge status={application.status} />
            <p>Applied {formatApplicationDate(application.applicationDate)}<br />Updated {formatDate(application.updatedAt)}</p>
            <RowActions application={application} listPath={listPath} onDelete={onDelete} />
          </li>
        ))}
      </ul>
    </>
  );
}
