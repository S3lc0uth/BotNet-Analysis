import React from 'react';
import { Link, useLocation } from 'react-router-dom';
import { Activity, Database, Brain, BarChart3, Shield } from 'lucide-react';

const Layout = ({ children }) => {
  const location = useLocation();

  const navigation = [
    { name: 'Dashboard', path: '/', icon: Activity },
    { name: 'Data Ingestion', path: '/data', icon: Database },
    { name: 'Model Training', path: '/training', icon: Brain },
    { name: 'Evaluation', path: '/evaluation', icon: BarChart3 },
    { name: 'Live Monitoring', path: '/monitoring', icon: Shield },
  ];

  return (
    <div className="min-h-screen flex" data-testid="layout-container">
      {/* Sidebar */}
      <aside className="w-64 glass border-r border-slate-700/50 p-6 fixed h-screen overflow-y-auto">
        <div className="mb-8">
          <h1 className="text-2xl font-bold gradient-text flex items-center gap-2" data-testid="app-title">
            <Shield className="w-7 h-7 text-blue-400" />
            IoT IDS
          </h1>
          <p className="text-xs text-slate-400 mt-1">Apache Spark | MLlib</p>
        </div>

        <nav className="space-y-2">
          {navigation.map((item) => {
            const Icon = item.icon;
            const isActive = location.pathname === item.path;
            return (
              <Link
                key={item.path}
                to={item.path}
                data-testid={`nav-${item.name.toLowerCase().replace(' ', '-')}`}
                className={`flex items-center gap-3 px-4 py-3 rounded-lg transition-all ${
                  isActive
                    ? 'bg-blue-500/20 text-blue-400 border border-blue-500/30'
                    : 'text-slate-300 hover:bg-slate-800/50 hover:text-white'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="font-medium">{item.name}</span>
              </Link>
            );
          })}
        </nav>

        <div className="mt-12 p-4 rounded-lg bg-gradient-to-br from-blue-500/10 to-purple-500/10 border border-blue-500/20">
          <p className="text-xs text-slate-400 mb-2">Dataset</p>
          <p className="text-sm font-semibold text-white">BoT-IoT</p>
          <p className="text-xs text-slate-500 mt-1">UNSW Canberra Cyber</p>
        </div>
      </aside>

      {/* Main Content */}
      <main className="flex-1 ml-64 p-8" data-testid="main-content">
        {children}
      </main>
    </div>
  );
};

export default Layout;
