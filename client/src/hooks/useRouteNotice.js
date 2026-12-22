import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';

/**
 * A one-time message from the previous page, such as "Application added." It is removed from the history
 * entry once shown, so reloading or coming back does not repeat it.
 */
export default function useRouteNotice() {
  const { pathname, search, state } = useLocation();
  const navigate = useNavigate();
  const [notice, setNotice] = useState('');

  useEffect(() => {
    if (!state?.notice) return;
    const { notice: message, ...rest } = state;
    setNotice(message);
    navigate({ pathname, search }, { replace: true, state: rest });
  }, [pathname, search, state, navigate]);

  return [notice, setNotice];
}
