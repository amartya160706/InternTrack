import { initials } from '../../lib/format.js';

/** Initials of the signed-in person. Decorative: the full name always stands next to it or in the button's label. */
export default function Avatar({ name }) {
  return <span className="avatar" aria-hidden="true">{initials(name)}</span>;
}
