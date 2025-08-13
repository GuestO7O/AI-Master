import React from 'react';
import type { Project, Agent, View, Orchestration } from '../types';
import { HomeIcon } from './Icons';

interface BreadcrumbsProps {
  activeView: View;
  project?: Project;
  agent?: Agent;
  orchestration?: Orchestration | null;
  onNavigate: (view: View) => void;
}

const Crumb: React.FC<{ onClick?: () => void; isLast?: boolean; children: React.ReactNode }> = ({ onClick, isLast, children }) => {
  const Component = onClick ? 'button' : 'span';
  return (
    <li className="inline-flex items-center">
      <Component
        onClick={onClick}
        className={`text-sm font-medium ${isLast ? 'text-brand-text' : 'text-brand-secondary hover:text-brand-primary'}`}
        aria-current={isLast ? 'page' : undefined}
      >
        {children}
      </Component>
      {!isLast && <span className="mx-2 text-brand-secondary">/</span>}
    </li>
  );
};

const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ activeView, project, agent, orchestration, onNavigate }) => {
  const crumbs = [];

  const isDashboard = activeView === 'dashboard';

  crumbs.push(
    <Crumb key="home" onClick={!isDashboard ? () => onNavigate('dashboard') : undefined} isLast={isDashboard}>
      <HomeIcon className="w-4 h-4 mr-2 flex-shrink-0" />
      {isDashboard ? 'Dashboard' : 'Home'}
    </Crumb>
  );

  switch (activeView) {
    case 'agents':
      crumbs.push(<Crumb key="agents" isLast={true}>Agenten</Crumb>);
      break;
    case 'projects':
      crumbs.push(<Crumb key="projects" isLast={true}>Projecten</Crumb>);
      break;
    case 'settings':
      crumbs.push(<Crumb key="settings" isLast={true}>Instellingen</Crumb>);
      break;
    case 'reports':
        crumbs.push(<Crumb key="reports" isLast={true}>Rapporten</Crumb>);
        break;
    case 'chat':
      if (agent) {
        crumbs.push(<Crumb key="agents" onClick={() => onNavigate('agents')} isLast={false}>Agenten</Crumb>);
        crumbs.push(<Crumb key="chat" isLast={true}>{agent.name}</Crumb>);
      } else {
        crumbs.push(<Crumb key="chat" isLast={true}>Chat</Crumb>);
      }
      break;
    case 'projectDetail':
      if (project) {
        crumbs.push(<Crumb key="projects" onClick={() => onNavigate('projects')} isLast={false}>Projecten</Crumb>);
        crumbs.push(<Crumb key="project" isLast={true}><span className="truncate max-w-48">{project.name}</span></Crumb>);
      } else {
         crumbs.push(<Crumb key="projects" onClick={() => onNavigate('projects')} isLast={true}>Projecten</Crumb>);
      }
      break;
    case 'orchestration':
      crumbs.push(
        <Crumb key="orchestration" isLast={true}>
          <span className="truncate max-w-48">{`Orchestratie: ${orchestration?.projectName || 'Nieuw Project'}`}</span>
        </Crumb>
      );
      break;
  }

  return (
    <nav aria-label="Breadcrumb">
      <ol className="inline-flex items-center">
        {crumbs}
      </ol>
    </nav>
  );
};

export default Breadcrumbs;