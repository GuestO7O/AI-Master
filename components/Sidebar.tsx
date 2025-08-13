import React from 'react';
import { BotIcon, ChatIcon, AgentsIcon, ProjectsIcon, ReportsIcon, SettingsIcon, DiamondIcon, DashboardIcon } from './Icons';
import type { View } from '../types';

interface SidebarProps {
  activeView: View;
  setActiveView: (view: View) => void;
}

const NavItem: React.FC<{
    icon: React.ReactNode;
    label: string;
    isActive: boolean;
    onClick: () => void;
}> = ({ icon, label, isActive, onClick }) => (
    <button
        onClick={onClick}
        className={`flex items-center justify-center w-12 h-12 rounded-lg transition-colors group relative ${
        isActive
            ? 'bg-brand-accent/20 text-brand-primary'
            : 'text-brand-secondary hover:bg-brand-surface hover:text-brand-text'
        }`}
        aria-label={label}
        title={label}
    >
        {icon}
        <span className="absolute left-full ml-4 px-2 py-1 bg-brand-surface text-brand-text text-xs rounded-md shadow-lg opacity-0 group-hover:opacity-100 transition-opacity delay-300 pointer-events-none whitespace-nowrap">
            {label}
        </span>
    </button>
);

const Sidebar: React.FC<SidebarProps> = ({ activeView, setActiveView }) => {
    const navItems = [
        { id: 'dashboard', label: 'Dashboard', icon: <DashboardIcon active={activeView === 'dashboard'} /> },
        { id: 'chat', label: 'Chat', icon: <ChatIcon active={activeView === 'chat'} /> },
        { id: 'agents', label: 'Agenten', icon: <AgentsIcon active={activeView === 'agents'} /> },
        { id: 'projects', label: 'Projecten', icon: <ProjectsIcon active={activeView === 'projects'} /> },
        { id: 'reports', label: 'Rapporten', icon: <ReportsIcon active={activeView === 'reports'} /> },
        { id: 'settings', label: 'Instellingen', icon: <SettingsIcon active={activeView === 'settings'} /> },
    ];

  return (
    <aside className="w-20 flex-shrink-0 bg-brand-surface border-r border-brand-border flex flex-col items-center p-4">
      <div className="flex items-center justify-center w-12 h-12 rounded-lg mb-8">
        <BotIcon className="w-8 h-8 text-brand-primary" />
      </div>
      <nav className="flex flex-col items-center gap-4">
        {navItems.map(item => (
            <NavItem
                key={item.id}
                label={item.label}
                icon={item.icon}
                isActive={activeView === item.id}
                onClick={() => setActiveView(item.id as View)}
            />
        ))}
      </nav>
      <div className="mt-auto">
        <button className="flex items-center justify-center w-12 h-12 rounded-lg bg-indigo-500/10 text-indigo-400 hover:bg-indigo-500/20 transition-colors" title="Upgrade naar Pro">
            <DiamondIcon className="w-6 h-6 sparkle-animation"/>
        </button>
      </div>
    </aside>
  );
};

export default Sidebar;