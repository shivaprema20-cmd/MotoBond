import { Suspense, lazy } from 'react';
import { Routes, Route } from 'react-router-dom';
import { ToastProvider } from './components/ui/ToastProvider';

const LandingPage = lazy(() => import('./pages/LandingPage'));
const EmployeePortal = lazy(() => import('./pages/EmployeePortal'));
const AdminPortal = lazy(() => import('./pages/AdminPortal'));

function PageFallback() {
  return (
    <div className="min-h-screen flex items-center justify-center bg-slate-50 text-slate-500 text-sm">
      Loading Motobond Industries...
    </div>
  );
}

export default function App() {
  return (
    <ToastProvider>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/employee/*" element={<EmployeePortal />} />
          <Route path="/admin/*" element={<AdminPortal />} />
        </Routes>
      </Suspense>
    </ToastProvider>
  );
}
