/** First letter of a company name. Decorative: the full name always stands next to it. */
export default function Monogram({ name = '', large = false }) {
  return <span className={`monogram${large ? ' monogram-large' : ''}`} aria-hidden="true">{name.trim().slice(0, 1).toUpperCase() || 'C'}</span>;
}
