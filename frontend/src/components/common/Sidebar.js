import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import {
  HomeIcon,
  BriefcaseIcon,
  DocumentDuplicateIcon,
  EnvelopeIcon,
  AcademicCapIcon,
  UserGroupIcon,
  ChartBarIcon,
  UserIcon,
  FireIcon,
  TrophyIcon,
  XMarkIcon
} from '@heroicons/react/24/outline';
import { motion, AnimatePresence } from 'framer-motion';

const Sidebar = ({ isOpen, onClose }) => {
  const location = useLocation();
  const { user } = useAuth();

  const menuItems = [
    {
      name: 'Dashboard',
      path: '/dashboard',
      icon: HomeIcon,
      description: 'Overview & Stats'
    },
    {
      name: 'Jobs',
      path: '/jobs',
      icon: BriefcaseIcon,
      description: 'Find Opportunities'
    },
    {
      name: 'Resume',
      path: '/resume',
      icon: DocumentDuplicateIcon,
      description: 'AI Resume Builder'
    },
    {
      name: 'Email',
      path: '/email',
      icon: EnvelopeIcon,
      description: 'Email Automation'
    },
    {
      name: 'Interview',
      path: '/interview',
      icon: AcademicCapIcon,
      description: 'Prep & Mock'
    },
    {
      name: 'Community',
      path: '/community',
      icon: UserGroupIcon,
      description: 'Connect & Share'
    },
    {
      name: 'Analytics',
      path: '/analytics',
      icon: ChartBarIcon,
      description: 'Trends & Insights'
    },
    {
      name: 'Profile',
      path: '/profile',
      icon: UserIcon,
      description: 'Your Profile'
    }
  ];

  const isActive = (path) => location.pathname === path;

  const sidebarContent = (
    <div className="h-full flex flex-col">
      <div className="p-4 flex-1 overflow-y-auto">
        {/* Close button on mobile */}
        <div className="flex justify-end lg:hidden mb-2">
          <button
            onClick={onClose}
            className="p-2 text-gray-500 hover:text-gray-700 dark:text-dark-400 dark:hover:text-dark-200 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-lg transition-colors"
            aria-label="Close sidebar"
          >
            <XMarkIcon className="h-5 w-5" />
          </button>
        </div>

        {/* User Info Card */}
        <div className="mb-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 dark:from-indigo-950/50 dark:to-purple-950/50 rounded-xl border border-indigo-100 dark:border-indigo-900/50">
          <div className="flex items-center mb-3">
            {user?.avatar ? (
              <img
                src={user.avatar}
                alt={user.name}
                className="h-12 w-12 rounded-full object-cover"
              />
            ) : (
              <div className="h-12 w-12 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center">
                <span className="text-white font-bold text-lg">
                  {user?.name?.charAt(0)?.toUpperCase()}
                </span>
              </div>
            )}
            <div className="ml-3 min-w-0">
              <p className="font-semibold text-gray-900 dark:text-dark-50 text-sm truncate">{user?.name}</p>
              <p className="text-xs text-gray-500 dark:text-dark-400 truncate">{user?.college}</p>
            </div>
          </div>
          
          {/* Level & Points */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center">
              <TrophyIcon className="h-4 w-4 text-yellow-500 mr-1" />
              <span className="text-gray-600 dark:text-dark-300">Level {user?.gamification?.level || 1}</span>
            </div>
            <div className="flex items-center">
              <FireIcon className="h-4 w-4 text-orange-500 mr-1" />
              <span className="text-gray-600 dark:text-dark-300">{user?.gamification?.streak || 0} day</span>
            </div>
          </div>
          
          {/* Profile Completeness */}
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-600 dark:text-dark-400 mb-1">
              <span>Profile</span>
              <span>{user?.profileCompleteness || 0}%</span>
            </div>
            <div className="w-full bg-gray-200 dark:bg-dark-700 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-indigo-600 to-purple-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${user?.profileCompleteness || 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1" aria-label="Sidebar navigation">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            
            return (
              <Link
                key={item.path}
                to={item.path}
                onClick={() => {
                  if (onClose) onClose();
                }}
                className={`flex items-center px-4 py-3 rounded-lg transition-all duration-200 group ${
                  active
                    ? 'bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border-l-4 border-indigo-600'
                    : 'text-gray-600 dark:text-dark-300 hover:bg-gray-50 dark:hover:bg-dark-700 hover:text-gray-900 dark:hover:text-dark-100'
                }`}
              >
                <Icon
                  className={`h-5 w-5 mr-3 flex-shrink-0 ${
                    active ? 'text-indigo-600 dark:text-indigo-400' : 'text-gray-400 dark:text-dark-500 group-hover:text-gray-600 dark:group-hover:text-dark-300'
                  }`}
                />
                <div className="min-w-0">
                  <p className={`font-medium text-sm ${active ? 'text-indigo-700 dark:text-indigo-300' : ''}`}>
                    {item.name}
                  </p>
                  <p className="text-xs text-gray-400 dark:text-dark-500 truncate">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Quick Stats */}
        <div className="mt-6 p-4 bg-gray-50 dark:bg-dark-800/50 rounded-xl">
          <h3 className="text-xs font-semibold text-gray-500 dark:text-dark-400 uppercase tracking-wider mb-3">
            Quick Stats
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-dark-300">Applied</span>
              <span className="font-medium text-gray-900 dark:text-dark-100">
                {user?.applications?.length || 0}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-dark-300">Saved</span>
              <span className="font-medium text-gray-900 dark:text-dark-100">
                {user?.savedJobs?.length || 0}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600 dark:text-dark-300">Points</span>
              <span className="font-medium text-indigo-600 dark:text-indigo-400">
                {user?.gamification?.points || 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop sidebar (always visible) */}
      <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-white dark:bg-dark-800 border-r border-gray-200 dark:border-dark-700 overflow-y-auto z-30 hidden lg:block">
        {sidebarContent}
      </aside>

      {/* Mobile sidebar (overlay + slide-in) */}
      <AnimatePresence>
        {isOpen && (
          <>
            {/* Overlay */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.2 }}
              className="fixed inset-0 bg-black/50 z-40 lg:hidden"
              onClick={onClose}
            />
            
            {/* Sidebar panel */}
            <motion.aside
              initial={{ x: '-100%' }}
              animate={{ x: 0 }}
              exit={{ x: '-100%' }}
              transition={{ type: 'spring', damping: 25, stiffness: 300 }}
              className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-72 bg-white dark:bg-dark-800 border-r border-gray-200 dark:border-dark-700 z-50 lg:hidden shadow-2xl"
            >
              {sidebarContent}
            </motion.aside>
          </>
        )}
      </AnimatePresence>
    </>
  );
};

export default Sidebar;
