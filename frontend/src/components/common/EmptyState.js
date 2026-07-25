import React from 'react';
import { Link } from 'react-router-dom';

const illustrations = {
  jobs: (
    <svg className="w-full h-full" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="20" y="30" width="160" height="70" rx="10" className="fill-gray-200 dark:fill-dark-700" />
      <rect x="35" y="45" width="60" height="8" rx="4" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="35" y="60" width="40" height="6" rx="3" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="35" y="75" width="50" height="6" rx="3" className="fill-gray-300 dark:fill-dark-600" />
      <circle cx="130" cy="55" r="15" className="fill-indigo-200 dark:fill-indigo-900/50" />
      <path d="M125 55H135M130 50V60" strokeWidth="2" className="stroke-indigo-500 dark:stroke-indigo-400" strokeLinecap="round" />
      <circle cx="155" cy="55" r="15" className="fill-purple-200 dark:fill-purple-900/50" />
      <path d="M150 55H160" strokeWidth="2" className="stroke-purple-500 dark:stroke-purple-400" strokeLinecap="round" />
    </svg>
  ),
  resume: (
    <svg className="w-full h-full" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="40" y="15" width="120" height="90" rx="6" className="fill-gray-200 dark:fill-dark-700" />
      <rect x="55" y="30" width="50" height="6" rx="3" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="55" y="44" width="90" height="4" rx="2" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="55" y="54" width="80" height="4" rx="2" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="55" y="64" width="70" height="4" rx="2" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="55" y="78" width="90" height="4" rx="2" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="55" y="88" width="60" height="4" rx="2" className="fill-gray-300 dark:fill-dark-600" />
      <circle cx="80" cy="30" r="8" className="fill-indigo-200 dark:fill-indigo-900/50" />
      <path d="M77 30H83M80 27V33" strokeWidth="1.5" className="stroke-indigo-500 dark:stroke-indigo-400" strokeLinecap="round" />
    </svg>
  ),
  email: (
    <svg className="w-full h-full" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="20" y="35" width="160" height="60" rx="8" className="fill-gray-200 dark:fill-dark-700" />
      <path d="M20 45L100 75L180 45" strokeWidth="2" className="stroke-gray-300 dark:stroke-dark-600" />
      <path d="M20 55V85C20 88.3 22.7 91 26 91H174C177.3 91 180 88.3 180 85V55" strokeWidth="2" className="stroke-gray-300 dark:stroke-dark-600" />
      <circle cx="150" cy="40" r="18" className="fill-indigo-200 dark:fill-indigo-900/50" />
      <path d="M145 40H155M150 35V45" strokeWidth="2" className="stroke-indigo-500 dark:stroke-indigo-400" strokeLinecap="round" />
    </svg>
  ),
  community: (
    <svg className="w-full h-full" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="60" cy="45" r="15" className="fill-gray-200 dark:fill-dark-700" />
      <circle cx="60" cy="45" r="7" className="fill-gray-300 dark:fill-dark-600" />
      <circle cx="130" cy="55" r="18" className="fill-gray-200 dark:fill-dark-700" />
      <circle cx="130" cy="55" r="8" className="fill-gray-300 dark:fill-dark-600" />
      <circle cx="170" cy="40" r="12" className="fill-gray-200 dark:fill-dark-700" />
      <circle cx="170" cy="40" r="5" className="fill-gray-300 dark:fill-dark-600" />
      <path d="M50 80C50 80 55 70 60 75C65 80 70 70 75 80" strokeWidth="2" className="stroke-gray-300 dark:stroke-dark-600" strokeLinecap="round" />
      <path d="M115 88C115 88 122 75 130 82C138 75 145 88 145 88" strokeWidth="2" className="stroke-gray-300 dark:stroke-dark-600" strokeLinecap="round" />
      <path d="M90 105C90 105 95 95 100 100C105 105 110 95 115 105" strokeWidth="2" className="stroke-gray-300 dark:stroke-dark-600" strokeLinecap="round" />
      <path d="M33 40C33 40 28 30 25 35" strokeWidth="1.5" className="stroke-indigo-300 dark:stroke-indigo-700" strokeLinecap="round" />
      <circle cx="160" cy="65" r="20" className="fill-purple-200/50 dark:fill-purple-900/30" />
    </svg>
  ),
  analytics: (
    <svg className="w-full h-full" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="25" y="70" width="30" height="30" rx="3" className="fill-indigo-300 dark:fill-indigo-700" />
      <rect x="65" y="50" width="30" height="50" rx="3" className="fill-purple-300 dark:fill-purple-700" />
      <rect x="105" y="35" width="30" height="65" rx="3" className="fill-indigo-300 dark:fill-indigo-700" />
      <rect x="145" y="55" width="30" height="45" rx="3" className="fill-purple-300 dark:fill-purple-700" />
      <line x1="25" y1="80" x2="180" y2="80" strokeWidth="1" className="stroke-gray-300 dark:stroke-dark-600" strokeDasharray="4 4" />
      <path d="M25 105L25 15" strokeWidth="1" className="stroke-gray-300 dark:stroke-dark-600" />
    </svg>
  ),
  interview: (
    <svg className="w-full h-full" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect x="25" y="20" width="150" height="80" rx="8" className="fill-gray-200 dark:fill-dark-700" />
      <rect x="40" y="35" width="55" height="8" rx="4" className="fill-gray-300 dark:fill-dark-600" />
      <rect x="40" y="50" width="45" height="6" rx="3" className="fill-gray-300 dark:fill-dark-600" />
      <circle cx="120" cy="55" r="18" className="fill-indigo-200 dark:fill-indigo-900/50" />
      <circle cx="120" cy="50" r="6" className="fill-indigo-300 dark:fill-indigo-700" />
      <path d="M112 60C112 60 115 65 120 65C125 65 128 60 128 60" strokeWidth="1.5" className="fill-none stroke-indigo-500 dark:stroke-indigo-400" />
      <rect x="45" y="75" width="50" height="16" rx="4" className="fill-indigo-100 dark:fill-indigo-900/30" />
      <text x="48" y="86" fontSize="7" className="fill-indigo-600 dark:fill-indigo-400">Let's practice!</text>
    </svg>
  ),
  default: (
    <svg className="w-full h-full" viewBox="0 0 200 120" fill="none" xmlns="http://www.w3.org/2000/svg">
      <circle cx="100" cy="50" r="30" className="fill-gray-200 dark:fill-dark-700" />
      <path d="M85 50H115M100 35V65" strokeWidth="2" className="stroke-gray-300 dark:stroke-dark-500" strokeLinecap="round" />
      <path d="M50 90C50 90 65 75 80 85C95 75 110 90 110 90" strokeWidth="2" className="stroke-gray-200 dark:stroke-dark-700" strokeLinecap="round" />
      <path d="M130 40C130 40 140 30 145 35" strokeWidth="1.5" className="stroke-indigo-300 dark:stroke-indigo-700" strokeLinecap="round" />
      <circle cx="155" cy="45" r="12" className="fill-purple-200/50 dark:fill-purple-900/30" />
    </svg>
  ),
};

const EmptyState = ({
  type = 'default',
  title = 'Nothing here yet',
  description = 'There are no items to display at the moment.',
  actionText,
  actionLink,
  onAction,
  secondaryAction,
}) => {
  const illustration = illustrations[type] || illustrations.default;

  return (
    <div className="card p-8 text-center animate-fade-in">
      <div className="max-w-[200px] mx-auto mb-6">
        {illustration}
      </div>
      <h3 className="text-xl font-semibold text-gray-900 dark:text-dark-50 mb-2">
        {title}
      </h3>
      <p className="text-gray-500 dark:text-dark-400 mb-6 max-w-md mx-auto">
        {description}
      </p>
      {actionText && onAction && (
        <button onClick={onAction} className="btn-primary inline-flex items-center">
          {actionText}
        </button>
      )}
      {actionText && actionLink && !onAction && (
        <Link to={actionLink} className="btn-primary inline-flex items-center">
          {actionText}
        </Link>
      )}
      {secondaryAction && (
        <p className="mt-3 text-sm text-gray-400 dark:text-dark-500">
          {secondaryAction}
        </p>
      )}
    </div>
  );
};

export default EmptyState;
