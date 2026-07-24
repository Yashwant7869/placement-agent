import React from 'react';
import { Link } from 'react-router-dom';

const Footer = () => {
  return (
    <footer className="bg-white border-t border-gray-200 ml-64">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
          {/* Brand */}
          <div>
            <div className="flex items-center mb-4">
              <div className="w-8 h-8 bg-gradient-to-r from-indigo-600 to-purple-600 rounded-lg flex items-center justify-center">
                <span className="text-white font-bold">P</span>
              </div>
              <span className="ml-2 text-lg font-bold bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                PlacementAI
              </span>
            </div>
            <p className="text-sm text-gray-500">
              Your AI-powered placement companion. Let AI handle your placement process while you focus on learning.
            </p>
          </div>

          {/* Quick Links */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Quick Links</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/jobs" className="text-sm text-gray-500 hover:text-indigo-600">
                  Browse Jobs
                </Link>
              </li>
              <li>
                <Link to="/resume" className="text-sm text-gray-500 hover:text-indigo-600">
                  Resume Builder
                </Link>
              </li>
              <li>
                <Link to="/interview" className="text-sm text-gray-500 hover:text-indigo-600">
                  Interview Prep
                </Link>
              </li>
              <li>
                <Link to="/analytics" className="text-sm text-gray-500 hover:text-indigo-600">
                  Analytics
                </Link>
              </li>
            </ul>
          </div>

          {/* Resources */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Resources</h3>
            <ul className="space-y-2">
              <li>
                <Link to="/community" className="text-sm text-gray-500 hover:text-indigo-600">
                  Community
                </Link>
              </li>
              <li>
                <a href="#" className="text-sm text-gray-500 hover:text-indigo-600">
                  Blog
                </a>
              </li>
              <li>
                <a href="#" className="text-sm text-gray-500 hover:text-indigo-600">
                  Career Guide
                </a>
              </li>
              <li>
                <a href="#" className="text-sm text-gray-500 hover:text-indigo-600">
                  FAQs
                </a>
              </li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="text-sm font-semibold text-gray-900 mb-4">Contact</h3>
            <ul className="space-y-2">
              <li className="text-sm text-gray-500">
                support@placementai.com
              </li>
              <li className="text-sm text-gray-500">
                +91 9876543210
              </li>
              <li className="flex space-x-4 mt-4">
                <a href="#" className="text-gray-400 hover:text-indigo-600">
                  <span className="sr-only">Twitter</span>
                  𝕏
                </a>
                <a href="#" className="text-gray-400 hover:text-indigo-600">
                  <span className="sr-only">LinkedIn</span>
                  in
                </a>
                <a href="#" className="text-gray-400 hover:text-indigo-600">
                  <span className="sr-only">GitHub</span>
                  GH
                </a>
              </li>
            </ul>
          </div>
        </div>

        <div className="mt-8 pt-8 border-t border-gray-200">
          <p className="text-sm text-gray-400 text-center">
            © {new Date().getFullYear()} PlacementAI. All rights reserved. Built with ❤️ for students.
          </p>
        </div>
      </div>
    </footer>
  );
};

export default Footer;
