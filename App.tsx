import React, { useState, useEffect, useMemo } from 'react';
import Sidebar from './components/Sidebar';
import ChatView from './components/ChatView';
import AgentsMarketplace from './components/AgentsMarketplace';
import ProjectsView from './components/ProjectsView';
import ProjectDetailView from './components/ProjectDetailView';
import SettingsView from './components/SettingsView';
import CreateAgentModal from './components/CreateAgentModal';
import CreateProjectModal from './components/CreateProjectModal';
import CanvasView from './components/CanvasView';
import Breadcrumbs from './components/Breadcrumbs';
import ReportsView from './components/ReportsView';
import UserSelector from './components/UserSelector';
import { PREDEFINED_AGENTS, PREDEFINED_PROJECTS, AVAILABLE_MODELS, PREDEFINED_USERS, HACKER_AGENTS, HEAVY_HACKER_AGENTS } from './constants';
import type { Agent, Project, CodePart, User, Task, View, Orchestration } from './types';
import { TaskStatus } from './types';
import DashboardView from './components/DashboardView';
import OrchestrationView from './components/OrchestrationView';

const App: React.FC = () => {
  const [agents, setAgents] = useState<Agent[]>([]);
  const [projects, setProjects] = useState<Project[]>([]);
  const [currentUser, setCurrentUser] = useState<User>(PREDEFINED_USERS[0]);
  const [activeAgentId, setActiveAgentId] = useState<string | null>(null);
  const [activeProjectId, setActiveProjectId] = useState<string | null>(null);
  const [activeView, setActiveView] = useState<View>('dashboard');
  const [artifact, setArtifact] = useState<CodePart[] | null>(null);
  const [selectedModelId, setSelectedModelId] = useState<string>(AVAILABLE_MODELS[0].id);
  const [isCreateAgentModalOpen, setCreateAgentModalOpen] = useState(false);
  const [isCreateProjectModalOpen, setCreateProjectModalOpen] = useState(false);
  const [chatPrompt, setChatPrompt] = useState<string | null>(null);
  const [agentMode, setAgentMode] = useState<'normal' | 'hacker' | 'heavy_hacker'>('normal');
  const [activeOrchestration, setActiveOrchestration] = useState<Orchestration | null>(null);

  // Load agents based on mode and from localStorage
  useEffect(() => {
    try {
        const savedCustomAgents = localStorage.getItem('custom-agents');
        const customAgents: Agent[] = savedCustomAgents ? JSON.parse(savedCustomAgents) : [];
        
        let baseAgents;
        if (agentMode === 'hacker') {
            baseAgents = HACKER_AGENTS;
        } else if (agentMode === 'heavy_hacker') {
            baseAgents = HEAVY_HACKER_AGENTS;
        } else {
            baseAgents = PREDEFINED_AGENTS;
        }

        const allAvailableAgents = [...baseAgents, ...customAgents];
        setAgents(allAvailableAgents);

        // Ensure active agent is valid for the current mode
        const currentActiveAgentIsValid = allAvailableAgents.some(a => a.id === activeAgentId);

        if (!currentActiveAgentIsValid) {
            const lastAgentId = localStorage.getItem('lastActiveAgentId');
            if (lastAgentId && allAvailableAgents.some(a => a.id === lastAgentId)) {
                setActiveAgentId(lastAgentId);
            } else {
                setActiveAgentId(baseAgents[0].id);
            }
        }
    } catch (error) {
        console.error("Failed to load agents:", error);
        const baseAgents = agentMode === 'hacker' ? HACKER_AGENTS : PREDEFINED_AGENTS;
        setAgents(baseAgents);
        setActiveAgentId(baseAgents[0].id);
    }
  }, [agentMode]);
  
    // Load projects from localStorage
  useEffect(() => {
    try {
      const savedProjects = localStorage.getItem('user-projects');
      if (savedProjects) {
        setProjects(JSON.parse(savedProjects));
      } else {
        setProjects(PREDEFINED_PROJECTS);
      }
    } catch (error) {
      console.error("Failed to load projects:", error);
      setProjects(PREDEFINED_PROJECTS);
    }
  }, []);

  // Save projects to localStorage
  useEffect(() => {
    try {
      // Avoid saving the initial predefined projects unless they have been modified
      if (projects.length > 0) {
        localStorage.setItem('user-projects', JSON.stringify(projects));
      }
    } catch (error) {
      console.error("Failed to save projects:", error);
    }
  }, [projects]);


  useEffect(() => {
    if (activeAgentId) {
        localStorage.setItem('lastActiveAgentId', activeAgentId);
    }
  }, [activeAgentId]);
  
  const userProjects = useMemo(() => {
    return projects.filter(p => p.userId === currentUser.id);
  }, [projects, currentUser]);


  const handleSaveCustomAgent = (newAgent: Agent) => {
    setAgents(prev => [...prev, newAgent]);
    try {
        const customAgents = [...agents, newAgent].filter(a => a.isCustom);
        localStorage.setItem('custom-agents', JSON.stringify(customAgents));
    } catch (error) {
        console.error("Failed to save custom agent:", error);
    }
    setActiveAgentId(newAgent.id);
    setActiveView('chat'); // Switch to chat view with the new agent
  };

  const handleCreateProject = (newProjectData: Omit<Project, 'id' | 'status' | 'lastUpdated' | 'creationDate' | 'userId' | 'knowledgeSources'>) => {
    const newProject: Project = {
      ...newProjectData,
      id: `proj-${Date.now()}`,
      status: 'In uitvoering',
      lastUpdated: 'Vandaag',
      creationDate: new Date().toISOString(),
      userId: currentUser.id,
      knowledgeSources: [],
      tasks: newProjectData.tasks.map((task, index) => ({
        ...task,
        id: `task-${Date.now()}-${index}`,
        status: TaskStatus.TODO,
        creationDate: new Date().toISOString(),
      }))
    };
    setProjects(prevProjects => [newProject, ...prevProjects]);
    handleSelectProject(newProject.id);
  };

  const handleUpdateProject = (updatedProject: Project) => {
    setProjects(prevProjects => 
        prevProjects.map(p => p.id === updatedProject.id ? updatedProject : p)
    );
  };

  const handleSelectAgent = (agentId: string) => {
    setActiveAgentId(agentId);
    setActiveProjectId(null); // Deselect project
    setActiveView('chat');
  };

  const handleSelectProject = (projectId: string) => {
    setActiveProjectId(projectId);
    setActiveView('projectDetail');
  };

  const handleSelectUser = (user: User) => {
      setCurrentUser(user);
      setActiveView('dashboard');
      setActiveProjectId(null);
  };
  
  const handleStartTask = (task: Task) => {
    if (!task.assigneeId) return;

    handleUpdateProject({
        ...projects.find(p => p.id === activeProjectId)!,
        tasks: projects.find(p => p.id === activeProjectId)!.tasks.map(t =>
            t.id === task.id ? { ...t, status: TaskStatus.IN_PROGRESS, startedAt: new Date().toISOString() } : t
        )
    });
    
    setChatPrompt(`Voer de volgende taak uit: ${task.name}`);
    setActiveAgentId(task.assigneeId);
    setActiveView('chat');
  };
  
  const handleBackToProjects = () => {
    setActiveProjectId(null);
    setActiveView('projects');
  };
  
  const handleViewArtifact = (code: CodePart[]) => {
    setArtifact(code);
  };

  const handleCloseArtifact = () => {
      setArtifact(null);
  };
  
  const handleNavigate = (view: View) => {
    setActiveView(view);
    if (view !== 'projectDetail' && view !== 'orchestration') {
        setActiveProjectId(null);
    }
    if (view === 'chat' && !activeAgentId) {
      setActiveAgentId(localStorage.getItem('lastActiveAgentId') || agents[0]?.id);
    }
  };

  const handleAgentHandoff = (agentIdOrName: string, prompt: string) => {
    // Try to find by ID first, then by name (case-insensitive)
    let targetAgent = agents.find(a => a.id === agentIdOrName);
    if (!targetAgent) {
        targetAgent = agents.find(a => a.name.toLowerCase() === agentIdOrName.toLowerCase());
    }

    if (targetAgent) {
      setActiveAgentId(targetAgent.id);
      setChatPrompt(prompt);
      setActiveView('chat');
    } else {
      console.error(`Handoff failed: Agent with ID or name "${agentIdOrName}" not found.`);
      alert(`Fout: Kon de taak niet overdragen. Agent met ID of naam '${agentIdOrName}' niet gevonden.`);
    }
  };

  const handleStartOrchestration = (orchestration: Orchestration) => {
    setActiveOrchestration(orchestration);
    setActiveView('orchestration');
  };

  const handleClearAllHistory = () => {
    if (window.confirm('Weet je zeker dat je alle chatgeschiedenis wilt verwijderen? Deze actie kan niet ongedaan worden gemaakt.')) {
        try {
            const allAgentIds = agents.map(agent => agent.id);
            allAgentIds.forEach(id => {
                localStorage.removeItem(`chatHistory_${id}`);
            });
            alert('Alle chatgeschiedenis is gewist. De pagina wordt opnieuw geladen om de wijzigingen door te voeren.');
            window.location.reload();
        } catch (error) {
            console.error('Kon chatgeschiedenis niet wissen:', error);
            alert('Er is een fout opgetreden bij het wissen van de geschiedenis.');
        }
    }
  };
  
  const renderMainView = () => {
    const activeAgent = agents.find(a => a.id === activeAgentId);
    const activeProject = projects.find(p => p.id === activeProjectId);

    switch (activeView) {
      case 'dashboard':
        return <DashboardView currentUser={currentUser} projects={userProjects} onSelectProject={handleSelectProject} />;
      case 'chat':
        return (
           <ChatView 
              key={activeAgentId} 
              agent={activeAgent} 
              selectedModelId={selectedModelId}
              models={AVAILABLE_MODELS}
              onSelectModel={setSelectedModelId}
              onViewArtifact={handleViewArtifact}
              initialPrompt={chatPrompt}
              onClearInitialPrompt={() => setChatPrompt(null)}
              onAgentHandoff={handleAgentHandoff}
              onStartOrchestration={handleStartOrchestration}
              agents={agents}
            />
        );
      case 'agents':
        return (
          <AgentsMarketplace 
            agents={agents}
            onSelectAgent={handleSelectAgent} 
            onOpenCreateModal={() => setCreateAgentModalOpen(true)}
            agentMode={agentMode}
            setAgentMode={setAgentMode}
          />
        );
      case 'projects':
        return <ProjectsView projects={userProjects} onSelectProject={handleSelectProject} currentUser={currentUser} onOpenCreateModal={() => setCreateProjectModalOpen(true)} />;
      case 'projectDetail':
        if(activeProject) {
            return <ProjectDetailView project={activeProject} onUpdateProject={handleUpdateProject} agents={agents} allProjects={projects} onStartTask={handleStartTask} />
        }
        return <ProjectsView projects={userProjects} onSelectProject={handleSelectProject} currentUser={currentUser} onOpenCreateModal={() => setCreateProjectModalOpen(true)} />;
      case 'reports':
        return <ReportsView projects={userProjects} agents={agents} />;
      case 'settings':
        return <SettingsView onClearHistory={handleClearAllHistory} />;
      case 'orchestration':
        return (
            <OrchestrationView
                initialOrchestration={activeOrchestration!}
                agents={agents}
                onComplete={() => {
                    setActiveView('dashboard');
                    setActiveOrchestration(null);
                }}
            />
        );
      default:
        return <DashboardView currentUser={currentUser} projects={userProjects} onSelectProject={handleSelectProject} />;
    }
  };

  return (
    <div className="flex h-screen w-full font-sans bg-brand-bg-alt text-brand-text">
       <Sidebar 
        activeView={activeView} 
        setActiveView={(view) => {
            if (view !== 'projectDetail' && view !== 'orchestration') setActiveProjectId(null);
            // Keep agent context, but don't force view switch
            if (view === 'chat' && !activeAgentId) {
                setActiveAgentId(localStorage.getItem('lastActiveAgentId') || agents[0]?.id);
            }
            setActiveView(view);
        }} 
    />
      
      <main className="flex-1 flex flex-col bg-brand-bg overflow-hidden">
        <header className="flex items-center justify-between px-6 py-2 h-16 shrink-0 bg-brand-surface border-b border-brand-border">
            <Breadcrumbs
                activeView={activeView}
                project={projects.find(p => p.id === activeProjectId)}
                agent={agents.find(a => a.id === activeAgentId)}
                orchestration={activeOrchestration}
                onNavigate={handleNavigate}
            />
            <UserSelector users={PREDEFINED_USERS} currentUser={currentUser} onSelectUser={handleSelectUser} />
        </header>
        {renderMainView()}
      </main>

      {artifact && (
        <CanvasView code={artifact} onClose={handleCloseArtifact} />
      )}

      {isCreateAgentModalOpen && (
        <CreateAgentModal 
            onClose={() => setCreateAgentModalOpen(false)}
            onSave={handleSaveCustomAgent}
            agents={agents}
        />
      )}

      {isCreateProjectModalOpen && (
        <CreateProjectModal
            onClose={() => setCreateProjectModalOpen(false)}
            onSave={handleCreateProject}
        />
      )}
    </div>
  );
};

export default App;