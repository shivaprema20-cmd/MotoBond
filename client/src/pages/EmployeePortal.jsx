import { Routes, Route, Navigate } from 'react-router-dom';
import { Package, PackagePlus, Scissors, History } from 'lucide-react';
import PortalLayout from '../components/layout/PortalLayout';
import InventoryView from '../components/employee/InventoryView';
import ReceiveStockForm from '../components/employee/ReceiveStockForm';
import TapeCuttingForm from '../components/employee/TapeCuttingForm';
import StockHistoryView from '../components/employee/StockHistoryView';

const EMPLOYEE_NAV = [
  {
    to: '/employee',
    label: 'Inventory View',
    shortLabel: 'Inventory',
    icon: Package,
    end: true,
  },
  {
    to: '/employee/receive',
    label: 'Add New Stock',
    shortLabel: 'Add Stock',
    icon: PackagePlus,
  },
  {
    to: '/employee/cut',
    label: 'Tape Cutting',
    shortLabel: 'Cut Tape',
    icon: Scissors,
  },
  {
    to: '/employee/history',
    label: 'Stock History',
    shortLabel: 'History',
    icon: History,
  },
];

export default function EmployeePortal() {
  return (
    <PortalLayout
      portalName="Employee Portal"
      portalRole="employee"
      navItems={EMPLOYEE_NAV}
    >
      <Routes>
        <Route index element={<InventoryView basePath="/employee" />} />
        <Route path="receive" element={<ReceiveStockForm basePath="/employee" />} />
        <Route path="cut" element={<TapeCuttingForm basePath="/employee" />} />
        <Route path="history" element={<StockHistoryView />} />
        <Route path="*" element={<Navigate to="/employee" replace />} />
      </Routes>
    </PortalLayout>
  );
}
