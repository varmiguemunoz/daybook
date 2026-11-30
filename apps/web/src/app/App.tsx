import { createBrowserRouter, RouterProvider } from 'react-router-dom';
import { AuthProvider } from '../modules/auth/components/AuthProvider';
import { ToastHost } from '../modules/core/components/Toast';
import { Announcer } from '@/modules/core/components/Announcer';
import { AppRoutes } from './router';
import { RouteError } from './RouteError';

// A data router is what enables useBlocker; the existing route tree stays as descendant <Routes>.
const router = createBrowserRouter([
  {
    path: '*',
    errorElement: <RouteError />,
    element: (
      <AuthProvider>
        <AppRoutes />
      </AuthProvider>
    ),
  },
]);

export function App() {
  return (
    <>
      <RouterProvider router={router} />
      <ToastHost />
      <Announcer />
    </>
  );
}
