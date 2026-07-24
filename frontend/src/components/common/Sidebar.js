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
  TrophyIcon
} from '@heroicons/react/24/outline';

const Sidebar = () => {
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

  return (
    <aside className="fixed left-0 top-16 h-[calc(100vh-4rem)] w-64 bg-white border-r border-gray-200 overflow-y-auto z-40">
      <div className="p-4">
        {/* User Info Card */}
        <div className="mb-6 p-4 bg-gradient-to-r from-indigo-50 to-purple-50 rounded-xl border border-indigo-100">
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
            <div className="ml-3">
              <p className="font-semibold text-gray-900 text-sm">{user?.name}</p>
              <p className="text-xs text-gray-500">{user?.college}</p>
            </div>
          </div>
          
          {/* Level & Points */}
          <div className="flex items-center justify-between text-sm">
            <div className="flex items-center">
              <TrophyIcon className="h-4 w-4 text-yellow-500 mr-1" />
              <span className="text-gray-600">Level {user?.gamification?.level || 1}</span>
            </div>
            <div className="flex items-center">
              <FireIcon className="h-4 w-4 text-orange-500 mr-1" />
              <span className="text-gray-600">{user?.gamification?.streak || 0} day streak</span>
            </div>
          </div>
          
          {/* Profile Completeness */}
          <div className="mt-3">
            <div className="flex justify-between text-xs text-gray-600 mb-1">
              <span>Profile</span>
              <span>{user?.profileCompleteness || 0}%</span>
            </div>
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-gradient-to-r from-indigo-600 to-purple-600 h-2 rounded-full transition-all duration-500"
                style={{ width: `${user?.profileCompleteness || 0}%` }}
              />
            </div>
          </div>
        </div>

        {/* Navigation Menu */}
        <nav className="space-y-1">
          {menuItems.map((item) => {
            const Icon = item.icon;
            const active = isActive(item.path);
            
            return (
              <Link
                key={item.path}
                to={item.path}
                className={`flex items-center px-4 py-3 rounded-lg transition-all duration-200 group ${
                  active
                    ? 'bg-indigo-50 text-indigo-700 border-l-4 border-indigo-600'
                    : 'text-gray-600 hover:bg-gray-50 hover:text-gray-900'
                }`}
              >
                <Icon
                  className={`h-5 w-5 mr-3 ${
                    active ? 'text-indigo-600' : 'text-gray-400 group-hover:text-gray-600'
                  }`}
                />
                <div>
                  <p className={`font-medium text-sm ${active ? 'text-indigo-700' : ''}`}>
                    {item.name}
                  </p>
                  <p className="text-xs text-gray-400">{item.description}</p>
                </div>
              </Link>
            );
          })}
        </nav>

        {/* Quick Stats */}
        <div className="mt-6 p-4 bg-gray-50 rounded-xl">
          <h3 className="text-xs font-semibold text-gray-500 uppercase tracking-wider mb-3">
            Quick Stats
          </h3>
          <div className="space-y-2">
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Applied</span>
              <span className="font-medium text-gray-900">
                {user?.applications?.length || 0}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Saved</span>
              <span className="font-medium text-gray-900">
                {user?.savedJobs?.length || 0}
              </span>
            </div>
            <div className="flex justify-between text-sm">
              <span className="text-gray-600">Points</span>
              <span className="font-medium text-indigo-600">
                {user?.gamification?.points || 0}
              </span>
            </div>
          </div>
        </div>
      </div>
    </aside>
  );
};

export default Sidebar;
