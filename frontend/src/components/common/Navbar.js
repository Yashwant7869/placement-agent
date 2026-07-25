import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import { useSocket } from '../../context/SocketContext';
import { useTheme } from '../../context/ThemeContext';
import { notificationAPI } from '../../services/api';
import { 
  BellIcon, 
  UserCircleIcon,
  ArrowRightOnRectangleIcon,
  Cog6ToothIcon,
  CheckCircleIcon,
  Bars3Icon,
  SunIcon,
  MoonIcon
} from '@heroicons/react/24/outline';

const Navbar = ({ onMenuToggle }) => {
  const { user, logout } = useAuth();
  const { notifications } = useSocket();
  const { isDark, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const location = useLocation();
  const [showNotifications, setShowNotifications] = useState(false);
  const [showProfile, setShowProfile] = useState(false);
  const [unreadCount, setUnreadCount] = useState(0);
  const [serverNotifications, setServerNotifications] = useState([]);

  useEffect(() => {
    fetchNotifications();
  }, []);

  // Close dropdowns on route change
  useEffect(() => {
    setShowNotifications(false);
    setShowProfile(false);
  }, [location.pathname]);

  const fetchNotifications = async () => {
    try {
      const response = await notificationAPI.getAll({ isRead: false, limit: 10 });
      setServerNotifications(response.data.data);
      setUnreadCount(response.data.unreadCount);
    } catch (err) {
      console.error('Error fetching notifications:', err);
    }
  };

  const handleMarkAsRead = async (id) => {
    try {
      await notificationAPI.markAsRead(id);
      setServerNotifications(prev => 
        prev.map(n => n._id === id ? { ...n, isRead: true } : n)
      );
      setUnreadCount(prev => Math.max(0, prev - 1));
    } catch (err) {
      console.error('Error marking notification:', err);
    }
  };

  const handleMarkAllAsRead = async () => {
    try {
      await notificationAPI.markAllAsRead();
      setServerNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
      setUnreadCount(0);
    } catch (err) {
      console.error('Error marking all notifications:', err);
    }
  };

  const handleLogout = () => {
    logout();
    navigate('/');
  };

  const allNotifications = [...notifications, ...serverNotifications];
  const totalUnread = unreadCount + notifications.length;

  return (
    <nav className="bg-white dark:bg-dark-800 shadow-sm border-b border-gray-200 dark:border-dark-700 fixed w-full top-0 z-50 transition-colors duration-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16">
          {/* Left side - Logo & Menu */}
          <div className="flex items-center">
            {/* Mobile menu toggle */}
            <button
              onClick={onMenuToggle}
              className="lg:hidden p-2 mr-2 text-gray-600 dark:text-dark-300 hover:text-gray-900 dark:hover:text-dark-100 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-lg transition-colors"
              aria-label="Toggle sidebar menu"
            >
              <Bars3Icon className="h-6 w-6" />
            </button>

            {/* Logo */}
            <Link to="/dashboard" className="flex items-center">
              <div className="w-10 h-10 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold text-xl">P</span>
              </div>
              <span className="ml-3 text-xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                PlacementAI
              </span>
            </Link>
          </div>

          {/* Right side */}
          <div className="flex items-center space-x-2">
            {/* Theme Toggle */}
            <button
              onClick={toggleTheme}
              className="p-2 text-gray-600 dark:text-dark-300 hover:text-gray-900 dark:hover:text-dark-100 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-full transition-colors"
              aria-label={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
            >
              {isDark ? (
                <SunIcon className="h-5 w-5" />
              ) : (
                <MoonIcon className="h-5 w-5" />
              )}
            </button>

            {/* Notifications */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowNotifications(!showNotifications);
                  setShowProfile(false);
                }}
                className="relative p-2 text-gray-600 dark:text-dark-300 hover:text-gray-900 dark:hover:text-dark-100 hover:bg-gray-100 dark:hover:bg-dark-700 rounded-full transition-colors"
                aria-label={`Notifications (${totalUnread} unread)`}
              >
                <BellIcon className="h-5 w-5" />
                {totalUnread > 0 && (
                  <span className="absolute top-1 right-1 block h-4 w-4 rounded-full bg-red-500 text-white text-[10px] flex items-center justify-center">
                    {totalUnread > 9 ? '9+' : totalUnread}
                  </span>
                )}
              </button>

              {/* Notification Dropdown */}
              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-white dark:bg-dark-800 rounded-xl shadow-lg border border-gray-200 dark:border-dark-700 overflow-hidden z-50">
                  <div className="p-4 border-b border-gray-200 dark:border-dark-700 flex justify-between items-center">
                    <h3 className="font-semibold text-gray-900 dark:text-dark-50">Notifications</h3>
                    {totalUnread > 0 && (
                      <button
                        onClick={handleMarkAllAsRead}
                        className="text-sm text-indigo-600 dark:text-indigo-400 hover:text-indigo-700"
                      >
                        Mark all read
                      </button>
                    )}
                  </div>
                  <div className="max-h-96 overflow-y-auto">
                    {allNotifications.length > 0 ? (
                      allNotifications.slice(0, 10).map((notification, index) => (
                        <div
                          key={notification._id || index}
                          className={`p-4 border-b border-gray-100 dark:border-dark-700 hover:bg-gray-50 dark:hover:bg-dark-700 cursor-pointer ${
                            !notification.isRead ? 'bg-indigo-50 dark:bg-indigo-950/30' : ''
                          }`}
                          onClick={() => notification._id && handleMarkAsRead(notification._id)}
                        >
                          <div className="flex items-start">
                            <div className={`w-2 h-2 rounded-full mt-2 mr-3 flex-shrink-0 ${
                              !notification.isRead ? 'bg-indigo-600' : 'bg-gray-300 dark:bg-dark-500'
                            }`} />
                            <div>
                              <p className="font-medium text-sm text-gray-900 dark:text-dark-100">{notification.title}</p>
                              <p className="text-xs text-gray-500 dark:text-dark-400 mt-1">{notification.message}</p>
                            </div>
                          </div>
                        </div>
                      ))
                    ) : (
                      <div className="p-8 text-center text-gray-500 dark:text-dark-400">
                        <CheckCircleIcon className="h-12 w-12 mx-auto text-gray-300 dark:text-dark-600 mb-2" />
                        <p>No new notifications</p>
                      </div>
                    )}
                  </div>
                  <Link
                    to="/notifications"
                    className="block p-3 text-center text-sm text-indigo-600 dark:text-indigo-400 hover:bg-indigo-50 dark:hover:bg-indigo-950/30 border-t border-gray-200 dark:border-dark-700"
                    onClick={() => setShowNotifications(false)}
                  >
                    View all notifications
                  </Link>
                </div>
              )}
            </div>

            {/* Profile */}
            <div className="relative">
              <button
                onClick={() => {
                  setShowProfile(!showProfile);
                  setShowNotifications(false);
                }}
                className="flex items-center space-x-3 p-2 rounded-lg hover:bg-gray-100 dark:hover:bg-dark-700 transition-colors"
                aria-label="Profile menu"
              >
                {user?.avatar ? (
                  <img
                    src={user.avatar}
                    alt={user.name}
                    className="h-8 w-8 rounded-full object-cover"
                  />
                ) : (
                  <div className="h-8 w-8 rounded-full bg-gradient-to-r from-indigo-600 to-purple-600 flex items-center justify-center">
                    <span className="text-white font-medium text-sm">
                      {user?.name?.charAt(0)?.toUpperCase()}
                    </span>
                  </div>
                )}
                <span className="text-sm font-medium text-gray-700 dark:text-dark-200 hidden sm:block">
                  {user?.name}
                </span>
              </button>

              {/* Profile Dropdown */}
              {showProfile && (
                <div className="absolute right-0 mt-2 w-56 bg-white dark:bg-dark-800 rounded-xl shadow-lg border border-gray-200 dark:border-dark-700 overflow-hidden z-50">
                  <div className="p-4 border-b border-gray-200 dark:border-dark-700">
                    <p className="font-semibold text-gray-900 dark:text-dark-50">{user?.name}</p>
                    <p className="text-sm text-gray-500 dark:text-dark-400">{user?.email}</p>
                    <div className="mt-2 flex items-center gap-2">
                      <span className="text-xs bg-indigo-100 dark:bg-indigo-900/50 text-indigo-700 dark:text-indigo-300 px-2 py-1 rounded-full">
                        Level {user?.gamification?.level || 1}
                      </span>
                      <span className="text-xs text-gray-500 dark:text-dark-400">
                        {user?.gamification?.points || 0} points
                      </span>
                    </div>
                  </div>
                  <div className="py-2">
                    <Link
                      to="/profile"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-dark-200 hover:bg-gray-100 dark:hover:bg-dark-700"
                      onClick={() => setShowProfile(false)}
                    >
                      <UserCircleIcon className="h-5 w-5 mr-3 text-gray-400 dark:text-dark-500" />
                      Profile
                    </Link>
                    <Link
                      to="/settings"
                      className="flex items-center px-4 py-2 text-sm text-gray-700 dark:text-dark-200 hover:bg-gray-100 dark:hover:bg-dark-700"
                      onClick={() => setShowProfile(false)}
                    >
                      <Cog6ToothIcon className="h-5 w-5 mr-3 text-gray-400 dark:text-dark-500" />
                      Settings
                    </Link>
                  </div>
                  <div className="border-t border-gray-200 dark:border-dark-700 py-2">
                    <button
                      onClick={handleLogout}
                      className="flex items-center w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-red-50 dark:hover:bg-red-950/30"
                    >
                      <ArrowRightOnRectangleIcon className="h-5 w-5 mr-3" />
                      Logout
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Overlay for closing dropdowns */}
      {(showNotifications || showProfile) && (
        <div
          className="fixed inset-0 z-40"
          onClick={() => {
            setShowNotifications(false);
            setShowProfile(false);
          }}
        />
      )}
    </nav>
  );
};

export default Navbar;
