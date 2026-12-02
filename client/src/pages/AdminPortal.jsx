import { Routes, Route, Navigate } from 'react-router-dom';
import {
  LayoutDashboard,
  Package,
  PackagePlus,
  Scissors,
  History,
  Boxes,
  Building2,
  AlertTriangle,
  SlidersHorizontal,
  Inbox,
} from 'lucide-react';
import PortalLayout from '../components/layout/PortalLayout';
import InventoryView from '../components/employee/InventoryView';
import ReceiveStockForm from '../components/employee/ReceiveStockForm';
import TapeCuttingForm from '../components/employee/TapeCuttingForm';
import StockHistoryView from '../components/employee/StockHistoryView';
import AdminDashboard from '../components/admin/AdminDashboard';
import ProductManagement from '../components/admin/ProductManagement';
import VendorManagement from '../components/admin/VendorManagement';
import LowStockAlerts from '../components/admin/LowStockAlerts';
import StockAdjustments from '../components/admin/StockAdjustments';
import EnquiriesList from '../components/admin/EnquiriesList';

const ADMIN_NAV = [
  {
    to: '/admin',
    label: 'Dashboard',
    shortLabel: 'Dashboard',
    icon: LayoutDashboard,
    end: true,
  },
  {
    to: '/admin/inventory',
    label: 'Inventory View',
    shortLabel: 'Inventory',
    icon: Package,
  },
  {
    to: '/admin/products',
    label: 'Product Catalog',
    shortLabel: 'Products',
    icon: Boxes,
  },
  {
    to: '/admin/vendors',
    label: 'Vendor Management',
    shortLabel: 'Vendors',
    icon: Building2,
  },
  {
    to: '/admin/low-stock',
    label: 'Low-Stock Alerts',
    shortLabel: 'Alerts',
    icon: AlertTriangle,
  },
  {
    to: '/admin/adjustments',
    label: 'Adjustments & Damage',
    shortLabel: 'Adjust',
    icon: SlidersHorizontal,
  },
  {
    to: '/admin/receive',
    label: 'Add New Stock',
    shortLabel: 'Add Stock',
    icon: PackagePlus,
  },
  {
    to: '/admin/cut',
    label: 'Tape Cutting',
    shortLabel: 'Cut Tape',
    icon: Scissors,
  },
  {
    to: '/admin/history',
    label: 'Stock History',
    shortLabel: 'History',
    icon: History,
  },
  {
    to: '/admin/enquiries',
    label: 'Sales Enquiries',
    shortLabel: 'Enquiries',
    icon: Inbox,
  },
];

export default function AdminPortal() {
  return (
    <PortalLayout
      portalName="Admin Portal"
      portalRole="admin"
      navItems={ADMIN_NAV}
    >
      <Routes>
        <Route index element={<AdminDashboard />} />
        <Route path="inventory" element={<InventoryView basePath="/admin" />} />
        <Route path="receive" element={<ReceiveStockForm basePath="/admin" />} />
        <Route path="cut" element={<TapeCuttingForm basePath="/admin" />} />
        <Route path="history" element={<StockHistoryView />} />
        <Route path="products" element={<ProductManagement />} />
        <Route path="vendors" element={<VendorManagement />} />
        <Route path="low-stock" element={<LowStockAlerts />} />
        <Route path="adjustments" element={<StockAdjustments />} />
        <Route path="enquiries" element={<EnquiriesList />} />
        <Route path="*" element={<Navigate to="/admin" replace />} />
      </Routes>
    </PortalLayout>
  );
}
