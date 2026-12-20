import React from 'react';
import { AdminTab } from '../../types/journal';
import { AdminClasses } from './AdminClasses';
import { AdminDashboard } from './AdminDashboard';
import { AdminFinanceConfig } from './AdminFinanceConfig';
import { AdminSettings } from './AdminSettings';
import { AdminUsers } from './AdminUsers';

interface AdminPortalProps {
  activeTab: AdminTab;
  onChangeTab: (tab: AdminTab) => void;
}

export const AdminPortal: React.FC<AdminPortalProps> = ({
  activeTab,
  onChangeTab,
}) => {
  if (activeTab === 'beranda') {
    return (
      <div key="beranda" className="animate-tab-enter not-italic">
        <AdminDashboard onNavigateTab={onChangeTab} />
      </div>
    );
  }

  if (activeTab === 'pengguna') {
    return (
      <div key="pengguna" className="animate-tab-enter not-italic">
        <AdminUsers />
      </div>
    );
  }

  if (activeTab === 'kelas') {
    return (
      <div key="kelas" className="animate-tab-enter not-italic">
        <AdminClasses />
      </div>
    );
  }

  if (activeTab === 'keuangan') {
    return (
      <div key="keuangan" className="animate-tab-enter not-italic">
        <AdminFinanceConfig />
      </div>
    );
  }

  return (
    <div key="pengaturan" className="animate-tab-enter not-italic">
      <AdminSettings />
    </div>
  );
};
