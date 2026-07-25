import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { ChevronRightIcon, HomeIcon } from '@heroicons/react/24/outline';

const routeMap = {
  '/dashboard': { label: 'Dashboard' },
  '/jobs': { label: 'Jobs' },
  '/resume': { label: 'Resume' },
  '/email': { label: 'Email Automation' },
  '/interview': { label: 'Interview Prep' },
  '/community': { label: 'Community' },
  '/analytics': { label: 'Analytics' },
  '/profile': { label: 'Profile' },
};

const Breadcrumbs = () => {
  const location = useLocation();
  const pathSegments = location.pathname.split('/').filter(Boolean);

  // Only show breadcrumbs on dashboard pages, not on landing/login/register
  const showBreadcrumbs = !['', 'login', 'register'].includes(pathSegments[0] || '');

  if (!showBreadcrumbs) return null;

  const breadcrumbs = [];

  // Always start with Home
  breadcrumbs.push({
    label: 'Home',
    path: '/dashboard',
    icon: HomeIcon,
  });

  // Build segments
  let currentPath = '';
  for (let i = 0; i < pathSegments.length; i++) {
    currentPath += '/' + pathSegments[i];
    
    // Get the mapped label or derive from the segment
    const route = routeMap[currentPath];
    let label = route?.label || pathSegments[i].charAt(0).toUpperCase() + pathSegments[i].slice(1).replace(/-/g, ' ');
    
    // For dynamic routes like /jobs/:id, use the actual segment as-is
    if (!route && pathSegments[i].length > 24) {
      label = 'Details';
    }

    breadcrumbs.push({
      label,
      path: currentPath,
      icon: null,
    });
  }

  return (
    <nav aria-label="Breadcrumb" className="mb-6">
      <ol className="flex items-center space-x-2 text-sm">
        {breadcrumbs.map((crumb, index) => {
          const isLast = index === breadcrumbs.length - 1;
          const Icon = crumb.icon;

          return (
            <li key={crumb.path} className="flex items-center">
              {index > 0 && (
                <ChevronRightIcon className="h-4 w-4 text-gray-400 dark:text-dark-500 mx-1.5 flex-shrink-0" />
              )}
              {isLast ? (
                <span className="flex items-center text-gray-700 dark:text-dark-300 font-medium truncate max-w-[200px]">
                  {Icon && <Icon className="h-4 w-4 mr-1.5 text-gray-400 dark:text-dark-500 flex-shrink-0" />}
                  {crumb.label}
                </span>
              ) : (
                <Link
                  to={crumb.path}
                  className="flex items-center text-gray-500 dark:text-dark-400 hover:text-indigo-600 dark:hover:text-indigo-400 transition-colors truncate max-w-[160px]"
                >
                  {Icon && <Icon className="h-4 w-4 mr-1.5 flex-shrink-0" />}
                  {crumb.label}
                </Link>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;
