import React, { useState } from 'react';
import type { OrchestrationTask, Agent, MessagePart } from '../types';
import { OrchestrationStatus } from '../types';
import { ClockIcon, CheckCircleIcon, XCircleIcon, SparklesIcon, ChevronDownIcon } from './Icons';
import MarkdownRenderer from './MarkdownRenderer';
import CodeBlock from './CodeBlock';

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
                <div className="px-4 pb-4 border-t border-brand-border/50 fade-in">
                    <div className="prose prose-sm max-w-none text-brand-secondary prose-strong:text-brand-text prose-p:my-1 prose-ul:my-1 prose-li:my-0 pt-3">
                         <MarkdownRenderer content={cleanedContent} />
                    </div>
                </div>
            )}
        </div>
    );
};

// A parser for task results that handles thinking blocks and code blocks.
export const parseTaskResult = (text: string): MessagePart[] => {
    const parts: MessagePart[] = [];
    if (!text) return parts;
    
    const blockRegex = /(`?\s*thinking\s*`?[\s\S]*?`?\s*end_thinking\s*`?)|(```([^\n]*)\n([\s\S]+?)\n```)/g;
    let lastIndex = 0;
    let match;

    while ((match = blockRegex.exec(text)) !== null) {
        // Capture text before the matched block
        if (match.index > lastIndex) {
            const content = text.substring(lastIndex, match.index).trim();
            if (content) parts.push({ type: 'text', content });
        }

        const thinkingBlock = match[1];
        const codeBlock = match[2];
        const codeLang = match[3];
        const codeContent = match[4];

        if (thinkingBlock) {
            const thinkingContent = thinkingBlock.replace(/`?\s*thinking\s*`?|`?\s*end_thinking\s*`?/g, '').trim();
            parts.push({ type: 'thinking', content: thinkingContent });
        } else if (codeBlock) {
            parts.push({ type: 'code', content: codeContent, language: codeLang?.trim() || 'plaintext' });
        }
        
        lastIndex = match.index + match[0].length;
    }

    // Capture any remaining text after the last block
    if (lastIndex < text.length) {
        const content = text.substring(lastIndex).trim();
        if (content) parts.push({ type: 'text', content });
    }

    if (parts.length === 0 && text.trim().length > 0) {
        return [{ type: 'text', content: text }];
    }
    
    return parts;
};

const renderPart = (part: MessagePart, index: number, isThinkerOpen: boolean, onToggleThinker: () => void) => {
    switch (part.type) {
        case 'code':
            return <CodeBlock key={index} language={part.language || 'bash'} code={part.content} />;
        case 'text':
             const cleanedContent = part.content.replace(/\.\.\.$/, '').trim();
             return cleanedContent ? <MarkdownRenderer key={index} content={cleanedContent} /> : null;
        case 'thinking':
            return <ThinkingBlock key={index} content={part.content} isOpen={isThinkerOpen} onToggle={onToggleThinker} />;
        default:
            return null;
    }
};

const getStatusStyles = (status: OrchestrationStatus) => {
    switch (status) {
        case OrchestrationStatus.QUEUED:
            return {
                icon: <div className="w-3 h-3 rounded-full bg-brand-secondary" />,
                textColor: 'text-brand-secondary',
                borderColor: 'border-brand-border',
            };
        case OrchestrationStatus.IN_PROGRESS:
            return {
                icon: <ClockIcon className="w-5 h-5 text-blue-400 animate-spin" />,
                textColor: 'text-blue-400',
                borderColor: 'border-blue-500 ring-4 ring-blue-500/20',
            };
        case OrchestrationStatus.COMPLETED:
            return {
                icon: <CheckCircleIcon className="w-5 h-5 text-green-400" />,
                textColor: 'text-green-400',
                borderColor: 'border-green-500',
            };
        case OrchestrationStatus.FAILED:
            return {
                icon: <XCircleIcon className="w-5 h-5 text-red-400" />,
                textColor: 'text-red-400',
                borderColor: 'border-red-500',
            };
        default:
            return { icon: null, textColor: 'text-brand-secondary', borderColor: 'border-brand-border' };
    }
};


interface TaskCardProps {
    task: OrchestrationTask;
    agent?: Agent;
    isCurrent: boolean;
    taskNumber: number;
    isExpanded: boolean;
    onToggleExpansion: () => void;
}

const TaskCard: React.FC<TaskCardProps> = ({ task, agent, isCurrent, taskNumber, isExpanded, onToggleExpansion }) => {
    const { icon: statusIcon, textColor, borderColor } = getStatusStyles(task.status);
    const [isThinkerOpen, setIsThinkerOpen] = useState(true);
    const parts = parseTaskResult(task.result);

    const hasContent = task.status !== OrchestrationStatus.QUEUED;

    return (
        <div className={`bg-brand-surface rounded-xl border-l-4 transition-all duration-500 ${isCurrent ? 'shadow-lg' : ''} ${borderColor}`}>
             <header onClick={hasContent ? onToggleExpansion : undefined} className={`p-4 flex items-center gap-4 ${hasContent ? 'cursor-pointer' : ''}`}>
                 <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center bg-brand-bg-alt border border-brand-border rounded-full font-mono text-sm text-brand-text">{taskNumber}</div>
                 <div className="flex-grow">
                     <h3 className="font-semibold text-brand-text">{task.name}</h3>
                     {agent && (
                        <div className="flex items-center gap-2 mt-1 text-xs text-brand-secondary">
                            <div className="w-4 h-4">{React.cloneElement(agent.icon, { className: "w-full h-full" })}</div>
                            <span>{agent.name}</span>
                        </div>
                     )}
                 </div>
                 <div className={`flex items-center gap-2 font-semibold text-sm ${textColor}`}>
                     {statusIcon}
                     <span>{task.status}</span>
                 </div>
                  {hasContent && (
                    <ChevronDownIcon className={`w-5 h-5 text-brand-secondary flex-shrink-0 transition-transform ${isExpanded ? 'rotate-180' : ''}`} />
                 )}
             </header>

            {isExpanded && (
                 <div className="border-t border-brand-border bg-brand-bg-alt/50 p-4 fade-in">
                    {task.status === OrchestrationStatus.IN_PROGRESS && parts.length === 0 && (
                        <div className="flex items-center gap-2 text-brand-secondary">
                            <div className="w-2 h-2 bg-brand-secondary rounded-full animate-pulse"></div>
                            <div className="w-2 h-2 bg-brand-secondary rounded-full animate-pulse" style={{animationDelay: '0.1s'}}></div>
                            <div className="w-2 h-2 bg-brand-secondary rounded-full animate-pulse" style={{animationDelay: '0.2s'}}></div>
                        </div>
                    )}
                    {task.status === OrchestrationStatus.FAILED && (
                        <pre className="p-4 text-sm whitespace-pre-wrap overflow-x-auto bg-red-900/50 text-red-300 rounded-lg border border-red-500/30">
                            {task.result}
                        </pre>
                    )}
                     <div className="space-y-4">
                        {parts.map((p, i) => renderPart(p, i, isThinkerOpen, () => setIsThinkerOpen(o => !o)))}
                     </div>
                 </div>
            )}
        </div>
    );
};

export default TaskCard;