import React, { useState, useEffect, useCallback } from 'react';
import type { Orchestration, OrchestrationTask, Agent, MessagePart, CodePart } from '../types';
import { OrchestrationStatus } from '../types';
import { executeAgentTask, runDebugProcess } from '../services/geminiService';
import TaskCard from './TaskCard';
import { parseTaskResult } from './TaskCard';
import CanvasView from './CanvasView';
import CodeBlock from './CodeBlock';
import { CloseIcon, CheckCircleIcon, PlayIcon, BugAntIcon, SparklesIcon } from './Icons';

interface OrchestrationViewProps {
    initialOrchestration: Orchestration;
    agents: Agent[];
    onComplete: () => void;
}

const OrchestrationView: React.FC<OrchestrationViewProps> = ({ initialOrchestration, agents, onComplete }) => {
    const [orchestration, setOrchestration] = useState<Orchestration>(initialOrchestration);
    const [isComplete, setIsComplete] = useState<boolean>(false);
    const [currentTaskIndex, setCurrentTaskIndex] = useState<number>(-1);
    const [expandedTasks, setExpandedTasks] = useState<Set<string>>(new Set());
    
    // State for post-completion actions
    const [showPreview, setShowPreview] = useState<boolean>(false);
    const [isDebugging, setIsDebugging] = useState<boolean>(false);
    const [debugError, setDebugError] = useState<string | null>(null);
    const [suggestedFix, setSuggestedFix] = useState<string | null>(null);
    const [finalHtml, setFinalHtml] = useState<string | null>(null);

    const toggleTaskExpansion = useCallback((taskId: string) => {
        setExpandedTasks(prev => {
            const newSet = new Set(prev);
            if (newSet.has(taskId)) {
                newSet.delete(taskId);
            } else {
                newSet.add(taskId);
            }
            return newSet;
        });
    }, []);

    const runTask = useCallback(async (taskIndex: number) => {
        const currentTask = orchestration.tasks[taskIndex];
        if (!currentTask) return;

        const agent = agents.find(a => a.id === currentTask.agentId);
        if (!agent) {
            setOrchestration(prev => ({
                ...prev,
                tasks: prev.tasks.map((t, i) => i === taskIndex ? { ...t, status: OrchestrationStatus.FAILED, result: `Fout: Agent met ID '${currentTask.agentId}' niet gevonden.` } : t),
            }));
            return;
        }

        let prompt = currentTask.prompt;
        if (taskIndex > 0) {
            const previousTaskResult = orchestration.tasks[taskIndex - 1].result || '';
            prompt = prompt.replace(/{{previous_task_output}}/g, `\n\n\`\`\`text\n${previousTaskResult}\n\`\`\``);
        }

        setOrchestration(prev => ({
            ...prev,
            tasks: prev.tasks.map((t, i) => i === taskIndex ? { ...t, status: OrchestrationStatus.IN_PROGRESS } : t),
        }));
        setCurrentTaskIndex(taskIndex);

        try {
            const stream = executeAgentTask(agent.systemInstruction, prompt);
            let streamedResult = '';
            for await (const chunk of stream) {
                if (chunk.text) {
                    streamedResult += chunk.text;
                    setOrchestration(prev => ({
                        ...prev,
                        tasks: prev.tasks.map((t, i) => i === taskIndex ? { ...t, result: streamedResult } : t),
                    }));
                }
            }

            setOrchestration(prev => ({
                ...prev,
                tasks: prev.tasks.map((t, i) => i === taskIndex ? { ...t, status: OrchestrationStatus.COMPLETED } : t),
            }));

        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Er is een onbekende fout opgetreden.";
            setOrchestration(prev => ({
                ...prev,
                tasks: prev.tasks.map((t, i) => i === taskIndex ? { ...t, status: OrchestrationStatus.FAILED, result: errorMessage } : t),
            }));
        }
    }, [orchestration, agents]);


    useEffect(() => {
        // Start the first task if not already started
        if (currentTaskIndex === -1 && !isComplete) {
            runTask(0);
        } else {
            const currentTask = orchestration.tasks[currentTaskIndex];
            if (currentTask && (currentTask.status === OrchestrationStatus.COMPLETED || currentTask.status === OrchestrationStatus.FAILED)) {
                const nextIndex = currentTaskIndex + 1;
                if (nextIndex < orchestration.tasks.length) {
                    runTask(nextIndex);
                } else {
                    setIsComplete(true);
                }
            }
        }
    }, [orchestration.tasks, currentTaskIndex, runTask, isComplete]);

    useEffect(() => {
        if (isComplete) {
            setExpandedTasks(new Set());
        } else if (currentTaskIndex > -1 && currentTaskIndex < orchestration.tasks.length) {
            const currentTaskId = orchestration.tasks[currentTaskIndex].id;
            setExpandedTasks(new Set([currentTaskId]));
        }
    }, [currentTaskIndex, isComplete, orchestration.tasks]);

    const getFinalHtmlContent = useCallback(() => {
        if (!isComplete) return null;
        
        const allCodeParts: CodePart[] = orchestration.tasks
            .flatMap(t => parseTaskResult(t.result))
            .filter(p => p.type === 'code') as CodePart[];

        if (allCodeParts.length === 0) return null;

        const htmlPart = allCodeParts.find(p => p.language === 'html');
        const cssParts = allCodeParts.filter(p => p.language === 'css');
        const jsParts = allCodeParts.filter(p => p.language === 'javascript' || p.language === 'js');

        if (!htmlPart) return null;

        const allCss = cssParts.map(p => p.content).join('\n');
        const allJs = jsParts.map(p => p.content).join('\n');

        return `
            <!DOCTYPE html>
            <html lang="nl">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>${orchestration.projectName}</title>
                    <script src="https://cdn.tailwindcss.com"></script>
                    <style>${allCss}</style>
                </head>
                <body>
                    ${htmlPart.content}
                    <script>${allJs}</script>
                </body>
            </html>
        `;
    }, [orchestration, isComplete]);
    
    useEffect(() => {
        if (isComplete) {
            setFinalHtml(getFinalHtmlContent());
        }
    }, [isComplete, getFinalHtmlContent]);


    const handleDebug = async () => {
        setIsDebugging(true);
        setDebugError(null);
        setSuggestedFix(null);
        try {
            const fix = await runDebugProcess(orchestration.tasks);
            setSuggestedFix(fix);
        } catch (e) {
            setDebugError(e instanceof Error ? e.message : 'Onbekende fout tijdens debuggen.');
        } finally {
            setIsDebugging(false);
        }
    };
    
    const applyFix = () => {
        if (suggestedFix) {
            setFinalHtml(suggestedFix);
            setShowPreview(true);
            setSuggestedFix(null); // Clear suggestion after applying
        }
    };

    return (
        <div className="flex-1 overflow-y-auto p-8 bg-brand-bg-alt">
            <div className="max-w-4xl mx-auto">
                <header className="mb-8 flex justify-between items-center">
                    <div>
                        <h1 className="text-3xl font-bold text-brand-text">{orchestration.projectName}</h1>
                        <p className="text-brand-secondary mt-1">Projectuitvoering wordt live gemonitord.</p>
                    </div>
                    <button onClick={onComplete} className="text-brand-secondary hover:text-brand-text p-2 rounded-full hover:bg-brand-surface">
                        <CloseIcon className="w-6 h-6" />
                    </button>
                </header>
                
                {isComplete && (
                    <div className="mb-6 p-4 rounded-lg bg-green-500/10 text-green-300 border border-green-500/20 flex items-center gap-3 fade-in">
                        <CheckCircleIcon className="w-6 h-6" />
                        <span className="font-semibold">Project Voltooid!</span>
                    </div>
                )}
                
                <div className="space-y-6">
                    {orchestration.tasks.map((task, index) => (
                        <TaskCard
                            key={task.id}
                            task={task}
                            agent={agents.find(a => a.id === task.agentId)}
                            isCurrent={index === currentTaskIndex}
                            taskNumber={index + 1}
                            isExpanded={expandedTasks.has(task.id)}
                            onToggleExpansion={() => toggleTaskExpansion(task.id)}
                        />
                    ))}
                </div>

                {isComplete && (
                    <div className="mt-8 bg-brand-surface border border-brand-border rounded-xl shadow-lg fade-in">
                        <div className="p-6">
                            <h3 className="text-lg font-semibold text-brand-text">Eindresultaat & Acties</h3>
                            <p className="text-sm text-brand-secondary mt-1">Het project is voltooid. Bekijk een preview of laat de AI de code debuggen.</p>
                             <div className="flex gap-4 mt-4">
                                <button 
                                    onClick={() => setShowPreview(true)} 
                                    disabled={!finalHtml}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-white bg-brand-primary hover:bg-brand-accent transition-colors disabled:bg-brand-secondary"
                                >
                                    <PlayIcon className="w-5 h-5"/>
                                    Toon Preview
                                </button>
                                <button 
                                    onClick={handleDebug} 
                                    disabled={isDebugging}
                                    className="flex items-center gap-2 px-4 py-2 rounded-lg font-semibold text-brand-text bg-brand-bg-alt border border-brand-border hover:bg-brand-border transition-colors disabled:opacity-50"
                                >
                                    {isDebugging ? <SparklesIcon className="w-5 h-5 animate-spin" /> : <BugAntIcon className="w-5 h-5" />}
                                    {isDebugging ? 'Bezig met debuggen...' : 'Start Debuggen'}
                                </button>
                            </div>
                        </div>
                        {suggestedFix && (
                             <div className="border-t border-brand-border p-6 bg-brand-bg-alt/50">
                                <h4 className="font-semibold text-brand-text mb-2">Voorgestelde Oplossing</h4>
                                <p className="text-sm text-brand-secondary mb-4">De AI heeft de code geanalyseerd en een gecorrigeerde versie voorbereid.</p>
                                <CodeBlock language="html" code={suggestedFix} />
                                <div className="flex gap-4 mt-4">
                                     <button onClick={applyFix} className="bg-green-500/20 text-green-300 px-4 py-2 rounded-md text-sm font-semibold hover:bg-green-500/40">
                                        Fix Toepassen & Preview
                                    </button>
                                     <button onClick={() => setSuggestedFix(null)} className="text-brand-secondary hover:text-brand-text px-4 py-2 rounded-md text-sm">
                                        Weigeren
                                    </button>
                                </div>
                             </div>
                        )}
                         {debugError && (
                             <div className="border-t border-brand-border p-6 bg-red-500/10 text-red-300 text-sm">
                                <strong>Fout bij debuggen:</strong> {debugError}
                            </div>
                        )}
                    </div>
                )}

                 {showPreview && finalHtml && (
                    <CanvasView htmlContent={finalHtml} onClose={() => setShowPreview(false)} />
                 )}
            </div>
        </div>
    );
};

export default OrchestrationView;