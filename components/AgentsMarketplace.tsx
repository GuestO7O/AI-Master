import React, { useState, useMemo } from 'react';
import type { Agent } from '../types';
import { PlusIcon, GlobeIcon, CodeBracketIcon, FolderOpenIcon, UserGroupIcon, MagnifyingGlassIcon, ShieldCheckIcon, BotIcon, RootKitIcon } from './Icons';

interface AgentsMarketplaceProps {
    agents: Agent[];
    onSelectAgent: (agentId: string) => void;
    onOpenCreateModal: () => void;
    agentMode: 'normal' | 'hacker' | 'heavy_hacker';
    setAgentMode: (mode: 'normal' | 'hacker' | 'heavy_hacker') => void;
}

const CapabilityIcon: React.FC<{ capability: keyof Agent['capabilities'] | 'webSearch' }> = ({ capability }) => {
    const iconMap = {
        webSearch: { icon: <GlobeIcon className="w-4 h-4 text-cyan-400" />, title: "Web Search" },
        codeExecution: { icon: <CodeBracketIcon className="w-4 h-4 text-purple-400" />, title: "Code Execution" },
        fileSystemAccess: { icon: <FolderOpenIcon className="w-4 h-4 text-orange-400" />, title: "File System Access" },
        humanHandoff: { icon: <UserGroupIcon className="w-4 h-4 text-rose-400" />, title: "Human Handoff" },
    };

    if (!iconMap[capability]) return null;

    return (
        <div className="flex items-center gap-1.5 bg-brand-bg-alt px-2.5 py-1 rounded-full text-xs text-brand-secondary" title={iconMap[capability].title}>
            {iconMap[capability].icon}
            <span>{iconMap[capability].title}</span>
        </div>
    );
};


const AgentCard: React.FC<{ agent: Agent; onSelect: () => void }> = ({ agent, onSelect }) => (
    <button 
        onClick={onSelect}
        className="w-full text-left p-6 rounded-xl flex flex-col transition-all duration-300 bg-brand-surface border border-brand-border hover:border-brand-primary hover:shadow-lg hover:-translate-y-1"
    >
        <div className="flex items-center gap-4 mb-4">
            <div className="w-12 h-12 flex-shrink-0 flex items-center justify-center rounded-lg bg-brand-bg-alt">
                {agent.icon}
            </div>
            <div>
                <h3 className="font-bold text-lg text-brand-text">{agent.name}</h3>
                {agent.isCustom && <span className="text-xs text-brand-secondary">Aangepast</span>}
            </div>
        </div>
        <p className="text-sm text-brand-secondary flex-grow mb-4">{agent.description}</p>
        <div className="mt-auto flex items-center gap-2 flex-wrap">
            {agent.tools?.webSearch && <CapabilityIcon capability="webSearch" />}
            {agent.capabilities.codeExecution && <CapabilityIcon capability="codeExecution" />}
            {agent.capabilities.fileSystemAccess && <CapabilityIcon capability="fileSystemAccess" />}
            {agent.capabilities.humanHandoff && <CapabilityIcon capability="humanHandoff" />}
        </div>
    </button>
);


const AgentsMarketplace: React.FC<AgentsMarketplaceProps> = ({ agents, onSelectAgent, onOpenCreateModal, agentMode, setAgentMode }) => {
    const [searchTerm, setSearchTerm] = useState('');

    const filteredAgents = useMemo(() => {
        if (!searchTerm) return agents;
        return agents.filter(agent => 
            agent.name.toLowerCase().includes(searchTerm.toLowerCase())
        );
    }, [agents, searchTerm]);

    const customAgents = filteredAgents.filter(a => a.isCustom);
    const predefinedAgents = filteredAgents.filter(a => !a.isCustom);
    
    const getSectionTitle = () => {
        switch(agentMode) {
            case 'hacker': return 'Hacker Agenten';
            case 'heavy_hacker': return 'Zware Hacktools';
            default: return 'Standaard Agenten';
        }
    };

    return (
        <div className="flex-1 overflow-y-auto p-8 flex flex-col">
            <header className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                <h1 className="text-3xl font-bold text-brand-text">Agenten Marketplace</h1>
                <div className="flex items-center gap-4 w-full md:w-auto">
                    <div className="relative flex-grow md:flex-grow-0">
                        <MagnifyingGlassIcon className="w-5 h-5 text-brand-secondary absolute left-3 top-1/2 -translate-y-1/2" />
                        <input
                            type="text"
                            placeholder="Zoek agent..."
                            value={searchTerm}
                            onChange={(e) => setSearchTerm(e.target.value)}
                            className="w-full bg-brand-surface border border-brand-border rounded-lg pl-10 pr-4 py-2 text-sm text-brand-text placeholder-brand-secondary focus:ring-2 focus:ring-brand-accent focus:outline-none"
                        />
                    </div>
                    <button 
                        onClick={onOpenCreateModal}
                        className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-white bg-brand-primary hover:bg-brand-accent transition-colors"
                    >
                        <PlusIcon className="w-5 h-5" />
                        Nieuwe Agent
                    </button>
                </div>
            </header>

            <div className="mb-8 flex items-center justify-center">
                 <div className="p-1 bg-brand-surface border border-brand-border rounded-xl flex items-center gap-1">
                    <button onClick={() => setAgentMode('normal')} className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${agentMode === 'normal' ? 'bg-brand-primary text-white shadow-md' : 'text-brand-secondary hover:bg-brand-bg-alt'}`}>
                        <BotIcon className="w-5 h-5"/>
                        Standaard
                    </button>
                    <button onClick={() => setAgentMode('hacker')} className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${agentMode === 'hacker' ? 'bg-amber-500 text-white shadow-md' : 'text-brand-secondary hover:bg-brand-bg-alt'}`}>
                        <ShieldCheckIcon className="w-5 h-5"/>
                        Hacker
                    </button>
                     <button onClick={() => setAgentMode('heavy_hacker')} className={`px-4 py-2 rounded-lg text-sm font-semibold flex items-center gap-2 transition-colors ${agentMode === 'heavy_hacker' ? 'bg-red-600 text-white shadow-md' : 'text-brand-secondary hover:bg-brand-bg-alt'}`}>
                        <RootKitIcon className="w-5 h-5"/>
                        Zwaar
                    </button>
                 </div>
            </div>
            
            {customAgents.length > 0 && (
                 <section className="mb-12">
                    <h2 className="text-xl font-bold text-brand-text mb-4">Mijn Aangepaste Agenten</h2>
                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                        {customAgents.map(agent => (
                            <AgentCard 
                                key={agent.id} 
                                agent={agent} 
                                onSelect={() => onSelectAgent(agent.id)} 
                            />
                        ))}
                    </div>
                </section>
            )}

            <section>
                 <h2 className="text-xl font-bold text-brand-text mb-4">{getSectionTitle()}</h2>
                 <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
                    {predefinedAgents.map(agent => (
                        <AgentCard 
                            key={agent.id} 
                            agent={agent} 
                            onSelect={() => onSelectAgent(agent.id)} 
                        />
                    ))}
                </div>
            </section>
        </div>
    );
};

export default AgentsMarketplace;