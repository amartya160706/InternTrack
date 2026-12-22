import { forwardRef } from 'react';
import { Eye, EyeOff } from 'lucide-react';
import IconButton from './IconButton.jsx';

/** Password box. When `onToggle` is given it also gets the button that shows or hides what was typed. */
const PasswordInput = forwardRef(function PasswordInput({ visible, onToggle, ...props }, ref) {
  const input = <input ref={ref} className={`input${onToggle ? ' input-with-action' : ''}`} type={visible ? 'text' : 'password'} {...props} />;
  if (!onToggle) return input;
  return (
    <div className="input-shell">
      {input}
      <IconButton label={visible ? 'Hide password' : 'Show password'} onClick={onToggle}>{visible ? <EyeOff size={18} /> : <Eye size={18} />}</IconButton>
    </div>
  );
});

export default PasswordInput;
