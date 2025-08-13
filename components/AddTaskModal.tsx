import React, { useState, useEffect } from 'react';
import type { Agent, Task, Project } from '../types';
import { TaskPriority, TaskStatus } from '../types';
import { CloseIcon, SparklesIcon } from './Icons';

interface AddTaskModalProps {
    onClose: () => void;
    onAddTask: (task: Omit<Task, 'id' | 'creationDate' | 'status'>) => void;
    agents: Agent[];
    projects: Project[];
}

const PriorityButton: React.FC<{
    priority: TaskPriority;
    selected: boolean;
    onSelect: () => void;
    selectedClasses: string;
}> = ({ priority, selected, onSelect, selectedClasses }) => (
    <button
        type="button"
        onClick={onSelect}
        className={`flex-1 p-3 rounded-lg border-2 text-sm font-semibold transition-all ${
            selected
                ? selectedClasses
                : 'bg-brand-bg-alt border-brand-border text-brand-secondary hover:border-brand-primary/50'
        }`}
    >
        {priority}
    </button>
);

const inferCategory = (taskName: string): string | null => {
    const lowerCaseName = taskName.toLowerCase();
    if (/\b(react|css|frontend|ui|ux|html|tailwind)\b/.test(lowerCaseName)) return 'frontend';
    if (/\b(python|script|pandas|analyse|data)\b/.test(lowerCaseName)) return 'scripting';
    if (/\b(node|server|api|backend|firebase|discord)\b/.test(lowerCaseName)) return 'backend';
    if (/\b(docker|ci\/cd|deploy|pipeline|devops)\b/.test(lowerCaseName)) return 'devops';
    if (/\b(database|sql|query|schema)\b/.test(lowerCaseName)) return 'database';
    if (/\b(security|audit|authenticatie|vulnerability)\b/.test(lowerCaseName)) return 'security';
    return null;
};


const AddTaskModal: React.FC<AddTaskModalProps> = ({ onClose, onAddTask, agents, projects }) => {
    const [name, setName] = useState('');
    const [priority, setPriority] = useState<TaskPriority>(TaskPriority.MEDIUM);
    const [assigneeId, setAssigneeId] = useState<string | undefined>(undefined);
    const [nameError, setNameError] = useState('');
    const [suggestedAgent, setSuggestedAgent] = useState<{agent: Agent, avgTime: number} | null>(null);

    useEffect(() => {
        if (!name.trim()) {
            setSuggestedAgent(null);
            return;
        }

        const category = inferCategory(name);
        if (!category) {
            setSuggestedAgent(null);
            return;
        }

        const allTasks = projects.flatMap(p => p.tasks);
        const relevantTasks = allTasks.filter(t =>
            t.category === category &&
            t.status === TaskStatus.DONE &&
            t.assigneeId &&
            t.completedAt &&
            t.creationDate
        );

        if (relevantTasks.length === 0) {
            setSuggestedAgent(null);
            return;
        }
        
        const agentTimes: { [agentId: string]: { totalTime: number, count: number } } = {};

        relevantTasks.forEach(task => {
            const agentId = task.assigneeId!;
            const duration = new Date(task.completedAt!).getTime() - new Date(task.creationDate!).getTime();
            if (!agentTimes[agentId]) {
                agentTimes[agentId] = { totalTime: 0, count: 0 };
            }
            agentTimes[agentId].totalTime += duration;
            agentTimes[agentId].count += 1;
        });

        let bestAgentId: string | null = null;
        let minAvgTime = Infinity;

        Object.entries(agentTimes).forEach(([agentId, data]) => {
            const avgTime = data.totalTime / data.count;
            if (avgTime < minAvgTime) {
                minAvgTime = avgTime;
                bestAgentId = agentId;
            }
        });

        if (bestAgentId) {
            const agentDetails = agents.find(a => a.id === bestAgentId);
            if (agentDetails) {
                setSuggestedAgent({ agent: agentDetails, avgTime: minAvgTime });
            }
        } else {
            setSuggestedAgent(null);
        }

    }, [name, projects, agents]);


    const handleSave = () => {
        if (!name.trim()) {
            setNameError('Naam is een verplicht veld.');
            return;
        }
        const category = inferCategory(name);
        onAddTask({ name, priority, assigneeId, category: category || undefined });
        onClose();
    };

    const isSaveDisabled = !name.trim() || !!nameError;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center fade-in" onClick={onClose}>
            <div className="bg-brand-surface rounded-xl shadow-2xl w-full max-w-lg border border-brand-border" onClick={e => e.stopPropagation()}>
                <header className="flex items-center justify-between p-6 border-b border-brand-border">
                    <h2 className="text-xl font-bold text-brand-text">Nieuwe Taak Toevoegen</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-brand-secondary hover:bg-brand-bg-alt hover:text-brand-text">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </header>
                <main className="p-6 space-y-6">
                    <div>
                        <label htmlFor="task-name" className="block text-sm font-medium text-brand-text mb-2">Taaknaam</label>
                        <input
                            id="task-name"
                            type="text"
                            value={name}
                            onChange={e => { setName(e.target.value); if (nameError) setNameError(''); }}
                            placeholder="bv. 'API endpoint voor gebruikers opzetten'"
                            className={`w-full bg-brand-bg-alt border rounded-lg p-3 text-brand-text placeholder-brand-secondary focus:ring-2 focus:outline-none transition-colors ${nameError ? 'border-red-500 ring-red-500/50' : 'border-brand-border focus:ring-brand-accent'}`}
                            required
                        />
                         {nameError && <p className="text-red-500 text-xs mt-1.5">{nameError}</p>}
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-brand-text mb-2">Prioriteit</label>
                        <div className="flex gap-2">
                           <PriorityButton priority={TaskPriority.LOW} selected={priority === TaskPriority.LOW} onSelect={() => setPriority(TaskPriority.LOW)} selectedClasses="bg-gray-500/10 border-gray-500 text-gray-400" />
                           <PriorityButton priority={TaskPriority.MEDIUM} selected={priority === TaskPriority.MEDIUM} onSelect={() => setPriority(TaskPriority.MEDIUM)} selectedClasses="bg-blue-500/10 border-blue-500 text-blue-400" />
                           <PriorityButton priority={TaskPriority.HIGH} selected={priority === TaskPriority.HIGH} onSelect={() => setPriority(TaskPriority.HIGH)} selectedClasses="bg-orange-500/10 border-orange-500 text-orange-400" />
                           <PriorityButton priority={TaskPriority.CRITICAL} selected={priority === TaskPriority.CRITICAL} onSelect={() => setPriority(TaskPriority.CRITICAL)} selectedClasses="bg-red-500/10 border-red-500 text-red-400" />
                        </div>
                    </div>
                    {suggestedAgent && (
                        <div className="bg-blue-500/10 border border-blue-500/30 rounded-lg p-3 text-sm fade-in">
                            <h4 className="font-semibold text-blue-300 flex items-center gap-2">
                                <SparklesIcon className="w-4 h-4" /> Aanbevolen Agent
                            </h4>
                            <p className="text-blue-400/80 mt-1">
                                Snelste voor dit type taak: <strong>{suggestedAgent.agent.name}</strong> (gem. {(suggestedAgent.avgTime / 1000).toFixed(2)}s).
                            </p>
                            <button 
                                type="button"
                                onClick={() => {
                                    setAssigneeId(suggestedAgent.agent.id);
                                    setSuggestedAgent(null); // Hide after selection
                                }}
                                className="mt-2 text-xs font-bold text-white bg-blue-500 px-3 py-1 rounded hover:bg-blue-400 transition-colors"
                            >
                                Selecteer {suggestedAgent.agent.name}
                            </button>
                        </div>
                    )}
                     <div>
                        <label htmlFor="assignee" className="block text-sm font-medium text-brand-text mb-2">Toewijzen aan</label>
                        <select
                            id="assignee"
                            value={assigneeId || ''}
                            onChange={e => setAssigneeId(e.target.value || undefined)}
                            className="w-full bg-brand-bg-alt border border-brand-border rounded-lg p-3 text-brand-text focus:ring-2 focus:ring-brand-accent focus:outline-none"
                        >
                            <option value="">Niemand</option>
                            {agents.map(agent => (
                                <option key={agent.id} value={agent.id}>{agent.name}</option>
                            ))}
                        </select>
                    </div>

                </main>
                <footer className="flex justify-end p-6 border-t border-brand-border bg-brand-bg-alt/50 rounded-b-xl">
                    <div className="flex gap-4">
                        <button onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-brand-text bg-brand-surface rounded-lg border border-brand-border hover:bg-brand-bg-alt">
                            Annuleren
                        </button>
                        <button onClick={handleSave} disabled={isSaveDisabled} className="px-5 py-2.5 text-sm font-semibold text-white bg-brand-primary rounded-lg hover:bg-brand-accent disabled:bg-brand-secondary disabled:cursor-not-allowed">
                            Taak Opslaan
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default AddTaskModal;