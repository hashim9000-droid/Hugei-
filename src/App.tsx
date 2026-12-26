import React, { useState } from 'react';
import { LayoutDashboard } from 'lucide-react';
import { AdminApp } from '../apps/admin/AdminApp';
import { AppProvider, useApp } from '../apps/client/core/store/AppContext';
import { ErrorBoundary } from '../apps/client/core/resilience/ErrorBoundary';
import { ResponsiveShell } from '../apps/client/components/ResponsiveShell';
import { BottomNav } from '../apps/client/components/BottomNav';
import { SplashScreen, OnboardingCarousel, LogInScreen, SignUpScreen } from '../apps/client/features/auth/AuthScreens';
import { HomeFeedScreen, PostOptionsSheet, CommentsSheet, ShareToSheet } from '../apps/client/features/feed/FeedScreens';
import { SearchScreen, NotificationsScreen } from '../apps/client/features/discovery_nav/SearchAndNotifications';
import { ChatsListScreen, ChatPlusMenu, ChatDetailScreen } from '../apps/client/features/chat/ChatScreens';
import { StreamMeetScreen, JoinRoomModal } from '../apps/client/features/meet/MeetScreen';
import { CreateContentSheet, ComposeContentSheet } from '../apps/client/features/create/CreateSheets';
import { ShortsPlayerScreen, ShortOptionsSheet } from '../apps/client/features/shorts/ShortsScreens';
import { LiveStreamScreen, LeaveStreamDialog, SendGiftSheet, CollaboratorsScreen } from '../apps/client/features/live/LiveScreens';
import {
  DiscoverSwipeScreen,
  MatchCelebrationScreen,
  LikesScreen,
  DiscoverPreferencesScreen,
  DiscoverProfileSettingScreen,
} from '../apps/client/features/discover/DiscoverScreens';
import {
  OtherUserProfileScreen,
  ProfileOptionSheet,
  OwnProfileScreen,
  EditProfileScreen,
} from '../apps/client/features/profile/ProfileScreens';
import {
  SettingsScreen,
  LogOutModal,
  DeleteAccountModal,
  AboutAccountSheet,
  SettingsSubscreen,
} from '../apps/client/features/settings/SettingsScreens';

const ScreenRouter: React.FC<{ onReturnToAdmin: () => void }> = ({ onReturnToAdmin }) => {
  const { screen, activeTab, toastMessage } = useApp();

  const renderScreen = () => {
    switch (screen) {
      case 'splash':
        return <SplashScreen />;
      case 'onboarding':
        return <OnboardingCarousel />;
      case 'login':
        return <LogInScreen />;
      case 'signup':
        return <SignUpScreen />;
      case 'search':
        return <SearchScreen />;
      case 'notifications':
        return <NotificationsScreen />;
      case 'chats':
        return <ChatsListScreen />;
      case 'chat_detail':
        return <ChatDetailScreen />;
      case 'meet':
        return <StreamMeetScreen />;
      case 'collaborators':
        return <CollaboratorsScreen />;
      case 'likes':
        return <LikesScreen />;
      case 'discover_prefs':
        return <DiscoverPreferencesScreen />;
      case 'discover_profile':
        return <DiscoverProfileSettingScreen />;
      case 'match':
        return <MatchCelebrationScreen />;
      case 'other_profile':
        return <OtherUserProfileScreen />;
      case 'own_profile':
        return <OwnProfileScreen />;
      case 'edit_profile':
        return <EditProfileScreen />;
      case 'settings':
        return <SettingsScreen />;
      case 'subscreen':
        return <SettingsSubscreen />;
      case 'main':
      default:
        return (
          <>
            {activeTab === 'feed' && <HomeFeedScreen />}
            {activeTab === 'shorts' && <ShortsPlayerScreen />}
            {activeTab === 'live' && <LiveStreamScreen />}
            {activeTab === 'discover' && <DiscoverSwipeScreen />}
            <BottomNav dark={activeTab === 'shorts' || activeTab === 'live'} />
          </>
        );
    }
  };

  return (
    <ResponsiveShell>
      <ErrorBoundary>{renderScreen()}</ErrorBoundary>

      <button
        type="button"
        onClick={onReturnToAdmin}
        className="fixed bottom-20 end-4 z-50 inline-flex items-center gap-1.5 px-3 py-2 rounded-full bg-gradient-to-r from-[#5B6BFF] to-[#6366F1] text-white text-xs font-semibold shadow-lg hover:opacity-95"
      >
        <LayoutDashboard className="w-3.5 h-3.5" />
        <span>Admin</span>
      </button>

      {/* Global Bottom Sheets & Modals */}
      <PostOptionsSheet />
      <CommentsSheet />
      <ShareToSheet />
      <ChatPlusMenu />
      <JoinRoomModal />
      <CreateContentSheet />
      <ComposeContentSheet />
      <ShortOptionsSheet />
      <LeaveStreamDialog />
      <SendGiftSheet />
      <ProfileOptionSheet />
      <LogOutModal />
      <DeleteAccountModal />
      <AboutAccountSheet />

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          className="fixed top-5 start-1/2 -translate-x-1/2 z-[60] px-4 py-2 rounded-full bg-[#0F172A] dark:bg-white text-white dark:text-[#0F172A] text-xs font-semibold shadow-xl animate-modal-pop whitespace-nowrap"
        >
          {toastMessage}
        </div>
      )}
    </ResponsiveShell>
  );
};

export default function App() {
  const [surface, setSurface] = useState<'admin' | 'consumer'>(() =>
    typeof window !== 'undefined' && window.location.pathname.startsWith('/app') ? 'consumer' : 'admin'
  );

  if (surface === 'admin') {
    return <AdminApp onOpenConsumerApp={() => setSurface('consumer')} />;
  }

  return (
    <ErrorBoundary fallbackTitle="hugei encountered an unexpected error">
      <AppProvider>
        <ScreenRouter onReturnToAdmin={() => setSurface('admin')} />
      </AppProvider>
    </ErrorBoundary>
  );
}
