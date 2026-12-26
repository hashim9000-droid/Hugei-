import React from 'react';
import { ErrorBoundary } from '../client/core/resilience/ErrorBoundary';
import { AdminProvider, useAdmin } from './core/AdminContext';
import { AdminSidebar } from './components/AdminSidebar';
import { AdminTopbar } from './components/AdminTopbar';
import { AdminOverlays } from './components/AdminOverlays';
import { DashboardPage } from './pages/DashboardPage';
import { AnalyticsPage } from './pages/AnalyticsPage';
import { UsersPage } from './pages/UsersPage';
import { FeedPostsPage, ShortsReelsPage } from './pages/ContentModerationPages';
import { InterestsPage } from './pages/InterestsPage';
import { CallHistoryPage } from './pages/CallHistoryPage';
import { VipPlanPage } from './pages/VipPlanPage';
import { ProfilePage } from './pages/ProfilePage';
import { WithdrawRequestsPage, AuditLogsPage } from './pages/FinanceAndAuditPages';
import { SecondaryModulePage } from './pages/SecondaryModulePage';

const AdminViewport: React.FC<{ onOpenConsumerApp: () => void }> = ({ onOpenConsumerApp }) => {
  const { route } = useAdmin();

  const renderRoute = () => {
    switch (route) {
      case 'dashboard':
        return <DashboardPage />;
      case 'analytics':
        return <AnalyticsPage />;
      case 'users':
        return <UsersPage />;
      case 'feed-posts':
        return <FeedPostsPage />;
      case 'shorts-reels':
        return <ShortsReelsPage />;
      case 'interest-tags':
        return <InterestsPage />;
      case 'call-history':
        return <CallHistoryPage />;
      case 'vip-plan':
        return <VipPlanPage />;
      case 'profile':
        return <ProfilePage />;
      case 'withdraw-request':
        return <WithdrawRequestsPage />;
      case 'audit-logs':
        return <AuditLogsPage />;
      default:
        return <SecondaryModulePage routeId={route} />;
    }
  };

  return (
    <div className="min-h-screen w-full flex bg-[#F4F6FB] dark:bg-[#0B0F19] text-[#0F172A] dark:text-[#F8FAFC]">
      <AdminSidebar onOpenConsumerApp={onOpenConsumerApp} />
      <div className="flex-1 min-w-0 flex flex-col">
        <AdminTopbar />
        <main className="flex-1 p-4 lg:p-6 max-w-[1600px] w-full mx-auto">
          <ErrorBoundary fallbackTitle="This admin module encountered an error">
            {renderRoute()}
          </ErrorBoundary>
        </main>
      </div>
      <AdminOverlays onOpenConsumerApp={onOpenConsumerApp} />
    </div>
  );
};

export const AdminApp: React.FC<{ onOpenConsumerApp: () => void }> = ({ onOpenConsumerApp }) => (
  <ErrorBoundary fallbackTitle="HUGEI Admin Workspace encountered an unexpected error">
    <AdminProvider>
      <AdminViewport onOpenConsumerApp={onOpenConsumerApp} />
    </AdminProvider>
  </ErrorBoundary>
);
