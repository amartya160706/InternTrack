import { forwardRef } from 'react';
import { ChevronDown } from 'lucide-react';

/** Native select with the app's own arrow, so it looks the same in every browser. */
const SelectInput = forwardRef(function SelectInput({ children, ...props }, ref) {
  return (
    <div className="input-shell">
      <select ref={ref} className="input" {...props}>{children}</select>
      <ChevronDown size={16} aria-hidden="true" />
    </div>
  );
});

export default SelectInput;
