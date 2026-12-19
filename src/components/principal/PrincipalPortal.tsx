import React from 'react';
import { PrincipalTab } from '../../types/journal';
import { PrincipalAcademic } from './PrincipalAcademic';
import { PrincipalAnnouncements } from './PrincipalAnnouncements';
import { PrincipalDashboard } from './PrincipalDashboard';
import { PrincipalFinance } from './PrincipalFinance';
import { PrincipalReports } from './PrincipalReports';

interface PrincipalPortalProps {
  activeTab: PrincipalTab;
  onChangeTab: (tab: PrincipalTab) => void;
}

export const PrincipalPortal: React.FC<PrincipalPortalProps> = ({
  activeTab,
}) => {
  if (activeTab === 'beranda') {
    return (
      <div key="beranda" className="animate-tab-enter not-italic">
        <PrincipalDashboard />
      </div>
    );
  }

  if (activeTab === 'akademik') {
    return (
      <div key="akademik" className="animate-tab-enter not-italic">
        <PrincipalAcademic />
      </div>
    );
  }

  if (activeTab === 'keuangan') {
    return (
      <div key="keuangan" className="animate-tab-enter not-italic">
        <PrincipalFinance />
      </div>
    );
  }

  if (activeTab === 'laporan') {
    return (
      <div key="laporan" className="animate-tab-enter not-italic">
        <PrincipalReports />
      </div>
    );
  }

  return (
    <div key="pengumuman" className="animate-tab-enter not-italic">
      <PrincipalAnnouncements />
    </div>
  );
};
