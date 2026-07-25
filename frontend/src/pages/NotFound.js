import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';

const NotFound = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-gray-50 dark:bg-dark-900">
      <motion.div
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 0.5 }}
        className="text-center px-4"
      >
        {/* 404 Illustration */}
        <div className="mb-8">
          <svg className="w-48 h-48 mx-auto" viewBox="0 0 200 200" fill="none" xmlns="http://www.w3.org/2000/svg">
            <circle cx="100" cy="100" r="80" className="fill-gray-100 dark:fill-dark-800" />
            <text x="100" y="115" textAnchor="middle" fontSize="64" fontWeight="bold" className="fill-indigo-600 dark:fill-indigo-400">404</text>
            <path d="M30 170C30 170 45 140 60 150C75 160 80 130 100 140C120 130 125 160 140 150C155 140 170 170 170 170" strokeWidth="2" className="stroke-gray-300 dark:stroke-dark-600" fill="none" strokeLinecap="round" />
            <circle cx="70" cy="80" r="6" className="fill-gray-300 dark:fill-dark-500" />
            <circle cx="130" cy="80" r="6" className="fill-gray-300 dark:fill-dark-500" />
          </svg>
        </div>
        
        <h1 className="text-6xl sm:text-7xl font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
          404
        </h1>
        <h2 className="text-2xl sm:text-3xl font-bold text-gray-900 dark:text-dark-50 mt-4">Page Not Found</h2>
        <p className="text-gray-600 dark:text-dark-300 mt-2 mb-8 max-w-md mx-auto">
          The page you're looking for doesn't exist or has been moved.
        </p>
        <div className="flex justify-center gap-4">
          <Link to="/" className="btn-primary">
            Go Home
          </Link>
          <Link to="/dashboard" className="btn-secondary">
            Dashboard
          </Link>
        </div>
      </motion.div>
    </div>
  );
};

export default NotFound;
