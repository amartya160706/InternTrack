import { useLocation } from 'react-router-dom';

/**
 * Address of the applications list as the person left it, with search, filters and page. Pages opened from the
 * list receive it in the router state; opened any other way, they lead back to the plain list.
 */
export default function useListPath() {
  const { state } = useLocation();
  return typeof state?.list === 'string' && state.list.startsWith('/applications') ? state.list : '/applications';
}
