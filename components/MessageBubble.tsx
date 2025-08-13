import React from 'react';
import type { Message, MessagePart, SearchResultItem, CodePart, Agent, HandoffPart, ThinkingPart, Orchestration, OrchestratePart } from '../types';
import { Role } from '../types';
import CodeBlock from './CodeBlock';
import { SparklesIcon, GlobeIcon, PlayIcon, ArrowRightIcon, ChevronDownIcon } from './Icons';
import ActionButtons from './ActionButtons';
import MarkdownRenderer, { getHostname } from './MarkdownRenderer';

interface MessageBubbleProps {
    message: Message;
    onFollowUp: (prompt: string) => void;
    onRunInTerminal: (code: string, language?: string) => void;
    onViewArtifact: (code: CodePart[]) => void;
    onAgentHandoff: (agentIdOrName: string, prompt: string) => void;
    onStartOrchestration: (orchestration: Orchestration) => void;
    agents: Agent[];
    isThinkerOpen: boolean;
    onToggleThinker: () => void;
}

const ThinkingBlock: React.FC<{ content: string; isOpen: boolean; onToggle: () => void; }> = ({ content, isOpen, onToggle }) => {
    const cleanedContent = content.replace(/\.\.\.$/, '').trim();
    const allSteps = cleanedContent.split('\n').filter(line => line.trim() !== '');
    const lastStep = allSteps.length > 0 ? allSteps[allSteps.length - 1] : 'Bezig met verwerken...';
    
    // Remove markdown list characters for the preview
    const previewStep = lastStep.replace(/^[\s*#-]+\s*/, '');

    return (
        <div className="mt-2 text-sm text-brand-secondary bg-brand-bg-alt rounded-lg border border-brand-border/50 overflow-hidden transition-all duration-300">
            <button
                onClick={onToggle}
                className="w-full flex items-center justify-between p-4 text-left"
                aria-expanded={isOpen}
            >
                <div className="flex items-center gap-2 overflow-hidden">
                     <SparklesIcon className="w-4 h-4 animate-pulse flex-shrink-0" />
                    <h4 className="font-semibold text-brand-secondary flex-shrink-0">Denkproces:</h4>
                    {!isOpen && <p className="text-brand-text truncate" title={previewStep}>{previewStep}</p>}
                </div>
                <ChevronDownIcon className={`w-5 h-5 text-brand-secondary flex-shrink-0 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            
            {isOpen && (
                <div className="px-4 pb-4 border-t border-brand-border/50 animate-in fade-in duration-300">
                    <div className="prose prose-sm max-w-none text-brand-secondary prose-strong:text-brand-text prose-p:my-1 prose-ul:my-1 prose-li:my-0 pt-3">
                         <MarkdownRenderer content={cleanedContent} />
                    </div>
                </div>
            )}
        </div>
    );
};


const DelegationCard: React.FC<{ part: HandoffPart; onAgentHandoff: (agentIdOrName: string, prompt: string) => void; agents: Agent[] }> = ({ part, onAgentHandoff, agents }) => {
    const fromAgent = agents.find(a => a.id === part.fromAgentId);
    const toAgent = agents.find(a => a.id === part.agentId) || agents.find(a => a.name.toLowerCase() === part.agentId.toLowerCase());
    
    if (!fromAgent || !toAgent) {
        return (
            <div className="mt-4 p-4 rounded-lg bg-red-500/10 text-red-400 border border-red-500/20 text-sm">
                Fout bij taakoverdracht: een van de agenten is niet gevonden.
            </div>
        );
    }

    return (
        <div className="mt-4 border border-brand-border rounded-xl bg-brand-bg-alt shadow-md">
            <div className="p-4">
                <div className="flex justify-between items-center">
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 flex items-center justify-center rounded-full bg-brand-surface">{fromAgent.icon}</div>
                        <span className="font-semibold text-brand-text">{fromAgent.name}</span>
                    </div>
                    <ArrowRightIcon className="w-6 h-6 text-brand-secondary"/>
                    <div className="flex items-center gap-2">
                        <div className="w-8 h-8 flex items-center justify-center rounded-full bg-brand-surface">{toAgent.icon}</div>
                        <span className="font-semibold text-brand-text">{toAgent.name}</span>
                    </div>
                </div>
                <div className="mt-4 p-3 bg-brand-surface rounded-lg">
                    <p className="text-sm text-brand-secondary italic">"{part.prompt}"</p>
                </div>
            </div>
            <div className="px-4 py-3 bg-brand-surface rounded-b-xl border-t border-brand-border">
                 <button
                    onClick={() => onAgentHandoff(part.agentId, part.prompt)}
                    className="w-full flex items-center justify-center gap-3 px-4 py-2 bg-brand-primary text-white rounded-lg font-semibold shadow-lg hover:bg-brand-accent transition-all transform hover:scale-105"
                >
                    <PlayIcon className="w-5 h-5" />
                    Start Taak met {toAgent.name}
                </button>
            </div>
        </div>
    );
};

const OrchestrationStarter: React.FC<{ part: OrchestratePart; onStartOrchestration: (orchestration: Orchestration) => void; }> = ({ part, onStartOrchestration }) => {
    return (
        <div className="mt-4 border border-brand-border rounded-xl bg-brand-bg-alt shadow-md">
            <div className="p-4">
                <h4 className="font-bold text-lg text-brand-text mb-2">{part.orchestration.projectName}</h4>
                <p className="text-sm text-brand-secondary mb-4">De Hoofdagent heeft een plan opgesteld met {part.orchestration.tasks.length} stappen. Druk op start om de uitvoering live te volgen.</p>
                <ul className="space-y-2">
                    {part.orchestration.tasks.map((task, index) => (
                        <li key={task.id} className="flex items-center gap-3 text-sm">
                            <div className="w-6 h-6 flex-shrink-0 bg-brand-surface border border-brand-border rounded-full flex items-center justify-center font-mono text-xs text-brand-secondary">{index + 1}</div>
                            <span className="text-brand-text">{task.name}</span>
                        </li>
                    ))}
                </ul>
            </div>
            <div className="px-4 py-3 bg-brand-surface rounded-b-xl border-t border-brand-border">
                 <button
                    onClick={() => onStartOrchestration(part.orchestration)}
                    className="w-full flex items-center justify-center gap-3 px-4 py-2 bg-brand-primary text-white rounded-lg font-semibold shadow-lg hover:bg-brand-accent transition-all transform hover:scale-105"
                >
                    <PlayIcon className="w-5 h-5" />
                    Start Project
                </button>
            </div>
        </div>
    );
};

const SourcesDisplay: React.FC<{ results: SearchResultItem[] }> = ({ results }) => (
    <div className="pt-3">
        <h4 className="text-sm font-semibold text-brand-secondary flex items-center gap-2 mb-3 px-5">
            <GlobeIcon className="w-4 h-4" />
            Bronnen
        </h4>
        <div className="flex overflow-x-auto space-x-3 pb-3 px-5 scrollbar-hide">
            {results.map((result, index) => (
                <a 
                    key={index} 
                    href={result.uri} 
                    target="_blank" 
                    rel="noopener noreferrer" 
                    className="flex-shrink-0 w-64 block bg-brand-bg-alt p-4 rounded-lg border border-brand-border hover:border-brand-primary transition-colors hover:shadow-md"
                    title={result.title}
                >
                    <p className="font-semibold text-sm text-brand-text truncate mb-1">{result.title}</p>
                    <p className="text-xs text-brand-secondary truncate">{getHostname(result.uri)}</p>
                </a>
            ))}
             {/* Add a small spacer at the end for better visual padding on scroll end */}
            <div className="w-2 flex-shrink-0"></div>
        </div>
    </div>
);


const MessageBubble: React.FC<MessageBubbleProps> = (props) => {
    const { message, onFollowUp, onRunInTerminal, onViewArtifact, onAgentHandoff, onStartOrchestration, agents, isThinkerOpen, onToggleThinker } = props;
    const isModel = message.role === Role.MODEL;
    
    const codeParts = message.parts.filter(p => p.type === 'code') as CodePart[];
    const hasCode = codeParts.length > 0;
    const hasSearchResults = message.parts.some(p => p.type === 'searchResults');
    
    // Find the primary agent for the message bubble icon
    const agent = agents.find(a => a.id === message.agentId) || agents[0];

    const renderPart = (part: MessagePart, index: number) => {
        switch (part.type) {
            case 'code':
                return <CodeBlock key={index} language={part.language || 'bash'} code={part.content.replace(/\.\.\.$/, '')} onRunInTerminal={onRunInTerminal} />;
            case 'image':
                 return <img key={index} src={part.url} alt={part.alt} className="rounded-lg mt-2 max-w-full sm:max-w-md border border-brand-border" />;
            case 'text':
                const cleanedContent = part.content.replace(/\.\.\.$/, '').trim();
                return cleanedContent ? <MarkdownRenderer key={index} content={cleanedContent} /> : null;
            case 'handoff':
                return <DelegationCard key={index} part={part} onAgentHandoff={onAgentHandoff} agents={agents} />;
            case 'thinking':
                 return <ThinkingBlock key={index} content={part.content} isOpen={isThinkerOpen} onToggle={onToggleThinker} />;
            case 'orchestrate':
                return <OrchestrationStarter key={index} part={part} onStartOrchestration={onStartOrchestration} />;
            case 'searchResults': return null; // Handled separately
            default: return null;
        }
    };
    
    const searchResultsPart = message.parts.find(p => p.type === 'searchResults') as Extract<MessagePart, {type: 'searchResults'}> | undefined;

    return (
        <div className="w-full">
            <div className={`flex items-start gap-3 fade-in ${isModel ? '' : 'flex-row-reverse'}`}>
                {isModel && (
                    <div className="w-9 h-9 rounded-full bg-brand-surface border border-brand-border flex items-center justify-center flex-shrink-0 mt-1">
                        {agent?.icon}
                    </div>
                )}
                <div className={`w-full max-w-3xl`}>
                     <div className={`rounded-xl shadow-sm overflow-hidden ${ isModel ? 'bg-brand-surface' : 'bg-transparent text-brand-text' } ${ !isModel && message.parts.some(p => p.type === 'image') ? 'bg-transparent text-brand-text shadow-none' : '' }`}>
                         {message.parts.some(p => p.type === 'image') && !isModel ? (
                             <div className="p-1.5 bg-brand-primary rounded-xl inline-block">
                                {message.parts.map(renderPart)}
                             </div>
                         ) : (
                            <div className={isModel ? 'bg-brand-surface' : 'bg-brand-primary text-white'}>
                                <div className="px-5 py-3.5 space-y-3">
                                     {(message.isResolving && message.parts.length === 0) && (
                                        <div className="flex items-center gap-2">
                                           <div className="w-2 h-2 bg-brand-secondary rounded-full animate-pulse"></div>
                                           <div className="w-2 h-2 bg-brand-secondary rounded-full animate-pulse" style={{animationDelay: '0.1s'}}></div>
                                           <div className="w-2 h-2 bg-brand-secondary rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                                        </div>
                                    )}
                                    {message.parts.map(renderPart)}
                                </div>
                                {isModel && hasSearchResults && !message.isResolving && (
                                    <div className="border-t border-brand-border/50 bg-brand-surface/50">
                                        <SourcesDisplay results={searchResultsPart!.results} />
                                    </div>
                                )}
                            </div>
                         )}
                    </div>
                </div>
                {!isModel && (
                     <div className="w-9 h-9 rounded-full bg-brand-primary flex items-center justify-center flex-shrink-0 mt-1 text-white font-bold">
                        A
                    </div>
                )}
            </div>

            {isModel && hasCode && !message.isResolving && (
                <div className="pl-12 w-full max-w-3xl mt-2">
                    <ActionButtons
                        codeParts={codeParts}
                        onViewArtifact={onViewArtifact}
                        onGenerateScript={() => onFollowUp('Genereer een installatiescript voor de zojuist verstrekte code.')}
                        onGenerateZip={() => onFollowUp('Verpak de bestanden in een JSON-object dat een ZIP-structuur vertegenwoordigt.')}
                    />
                </div>
            )}
        </div>
    );
};

export default MessageBubble;