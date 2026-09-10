import React from 'react';
import { useAuth } from '../../context/AuthContext.jsx';
import { InteractiveUserManual } from './InteractiveUserManual.jsx';
import { X, BookOpen } from 'lucide-react';

export const UserManualModal = ({
  isOpen,
  onClose,
  currentView,
  onNavigateToModule
}) => {
  const { currentUser, role, hasPermission } = useAuth();
  const isAllowed = Boolean(
    currentUser &&
    role !== 'public' &&
    (role === 'super_admin' || (hasPermission && hasPermission('user_manual')))
  );

  if (!isOpen || !isAllowed) return null;

  return (
    <div className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-xs flex items-center justify-center p-2 sm:p-4 animate-in fade-in duration-150">
      <div className="relative w-full max-w-5xl max-h-[92vh] flex flex-col my-auto">
        <InteractiveUserManual
          currentView={currentView}
          onNavigateToModule={(targetRoute) => {
            onClose();
            if (onNavigateToModule) onNavigateToModule(targetRoute);
          }}
          isDrawer={true}
          onClose={onClose}
        />
      </div>
    </div>
  );
};

export default UserManualModal;
