import React, { useState, useEffect } from 'react';
import type { Project, KnowledgeSource, Task, Agent } from '../types';
import { TaskStatus, TaskPriority } from '../types';
import { PlusIcon, ChevronDownIcon, SparklesIcon, CloseIcon, EnvelopeIcon, CalendarDaysIcon, CheckCircleIcon, PlayIcon } from './Icons';
import AddKnowledgeSourceModal from './AddKnowledgeSourceModal';
import AddTaskModal from './AddTaskModal';
import { HIGH_PERFORMANCE_AGENT_IDS } from '../constants';

const KnowledgeSourceCard: React.FC<{ source: KnowledgeSource }> = ({ source }) => (
    <div className="bg-brand-surface p-4 rounded-lg border border-brand-border flex items-center gap-4">
        <div className="w-10 h-10 flex-shrink-0 flex items-center justify-center rounded-lg bg-brand-bg-alt text-brand-primary">
            {source.icon}
        </div>
        <div className="flex-grow overflow-hidden">
            <p className="font-semibold text-brand-text truncate">{source.name}</p>
            <p className="text-sm text-brand-secondary truncate">{source.content}</p>
        </div>
        <span className="text-xs text-brand-secondary flex-shrink-0">{source.addedDate}</span>
    </div>
);

const getPriorityStyles = (priority: TaskPriority): { border: string, icon: React.ReactNode } => {
    switch (priority) {
        case TaskPriority.CRITICAL: return { border: 'border-red-500', icon: <div className="w-2.5 h-2.5 rounded-full bg-red-500"></div> };
        case TaskPriority.HIGH: return { border: 'border-orange-500', icon: <div className="w-2.5 h-2.5 rounded-full bg-orange-500"></div> };
        case TaskPriority.MEDIUM: return { border: 'border-blue-500', icon: <div className="w-2.5 h-2.5 rounded-full bg-blue-500"></div> };
        case TaskPriority.LOW: return { border: 'border-gray-500', icon: <div className="w-2.5 h-2.5 rounded-full bg-gray-500"></div> };
        default: return { border: 'border-brand-border', icon: null };
    }
};

const getStatusStyles = (status: TaskStatus): string => {
    switch (status) {
        case TaskStatus.DONE: return 'bg-green-500/10 text-green-400';
        case TaskStatus.IN_PROGRESS: return 'bg-yellow-500/10 text-yellow-400';
        case TaskStatus.TODO: return 'bg-gray-500/10 text-gray-400';
        case TaskStatus.ON_HOLD: return 'bg-purple-500/10 text-purple-400';
        default: return 'bg-brand-bg-alt';
    }
}

const TaskStatusChanger: React.FC<{ task: Task; onUpdateTask: (updatedTask: Task) => void; }> = ({ task, onUpdateTask }) => {
    const [isOpen, setIsOpen] = useState(false);
    
    const changeStatus = (newStatus: TaskStatus) => {
        onUpdateTask({ ...task, status: newStatus });
        setIsOpen(false);
    }

    return (
        <div className="relative">
            <button onClick={() => setIsOpen(p => !p)} className={`flex items-center gap-2 text-xs font-semibold px-2.5 py-1 rounded-full transition-colors ${getStatusStyles(task.status)}`}>
                {task.status}
                <ChevronDownIcon className="w-3 h-3"/>
            </button>
            {isOpen && (
                 <div className="absolute right-0 mt-2 w-40 bg-brand-surface border border-brand-border rounded-lg shadow-xl z-10">
                    {Object.values(TaskStatus).map(status => (
                         <button
                            key={status}
                            onClick={() => changeStatus(status)}
                            className="w-full text-left px-3 py-2 text-sm text-brand-text hover:bg-brand-bg-alt"
                        >
                            {status}
                        </button>
                    ))}
                 </div>
            )}
        </div>
    );
}

const TaskItem: React.FC<{ task: Task; agent?: Agent; onUpdateTask: (updatedTask: Task) => void; onStartTask: (task: Task) => void; }> = ({ task, agent, onUpdateTask, onStartTask }) => {
    const priorityStyles = getPriorityStyles(task.priority);
    const [notification, setNotification] = useState<string | null>(null);

    const showNotification = (message: string) => {
        setNotification(message);
        setTimeout(() => {
            setNotification(null);
        }, 3000);
    };
    
    return (
        <div className={`bg-brand-surface rounded-lg border border-brand-border border-l-4 ${priorityStyles.border} overflow-hidden`}>
            <div className="p-4 flex items-center gap-4">
                <div className="flex-shrink-0" title={`Priority: ${task.priority}`}>
                    {priorityStyles.icon}
                </div>
                <div className="flex-grow">
                    <p className="font-semibold text-brand-text">{task.name}</p>
                     {agent && (
                        <div className="flex items-center gap-2 mt-1">
                            <div className="w-5 h-5 flex items-center justify-center rounded-full bg-brand-bg-alt">
                               {React.cloneElement(agent.icon, { className: "w-4 h-4" })}
                            </div>
                            <span className="text-xs text-brand-secondary">{agent.name}</span>
                        </div>
                    )}
                </div>
                 {task.status === TaskStatus.TODO && task.assigneeId && (
                    <button
                        onClick={() => onStartTask(task)}
                        className="flex-shrink-0 flex items-center gap-2 bg-brand-primary/10 text-brand-primary hover:bg-brand-primary/20 font-semibold px-4 py-2 rounded-lg text-sm transition-colors"
                        title={`Start taak met ${agent?.name}`}
                    >
                        <PlayIcon className="w-4 h-4" />
                        Start Taak
                    </button>
                )}
                <div className="flex-shrink-0">
                    <TaskStatusChanger task={task} onUpdateTask={onUpdateTask} />
                </div>
            </div>
            {notification ? (
                 <div className="bg-green-500/10 text-sm font-medium text-green-300 py-2 px-4 flex items-center justify-center gap-2 transition-all duration-300">
                    <CheckCircleIcon className="w-5 h-5" />
                    <span>{notification}</span>
                 </div>
            ) : (
                 <div className="border-t border-brand-border/80 bg-brand-bg-alt/50 flex">
                    <button onClick={() => showNotification("E-mailnotificatie verstuurd!")} className="flex-1 flex items-center justify-center gap-2 text-xs text-brand-secondary hover:text-brand-primary p-2 transition-colors">
                        <EnvelopeIcon className="w-4 h-4" /> E-mail Notificatie
                    </button>
                    <div className="w-px bg-brand-border/80"></div>
                     <button onClick={() => showNotification("Taak gesynchroniseerd met kalender!")} className="flex-1 flex items-center justify-center gap-2 text-xs text-brand-secondary hover:text-brand-primary p-2 transition-colors">
                        <CalendarDaysIcon className="w-4 h-4" /> Voeg toe aan Kalender
                    </button>
                </div>
            )}
        </div>
    );
};

interface ProjectDetailViewProps {
    project: Project;
    onUpdateProject: (project: Project) => void;
    agents: Agent[];
    allProjects: Project[];
    onStartTask: (task: Task) => void;
}

const SUGGESTION_MAP: { [key: string]: Omit<Task, 'id' | 'creationDate' | 'status'> } = {
  'task-1': { name: 'Firebase authenticatie instellen', priority: TaskPriority.HIGH, assigneeId: 'db-guru' },
  'task-2': { name: 'Beoordelingsformulier UI component maken', priority: TaskPriority.MEDIUM, assigneeId: 'frontend' },
  'task-3': { name: 'Deployment pipeline configureren met Docker', priority: TaskPriority.CRITICAL, assigneeId: 'devops-dynamo' },
  'task-5': { name: 'Analyse en aggregatie logica implementeren', priority: TaskPriority.MEDIUM, assigneeId: 'python' },
  'task-6': { name: 'Rapport generatie in PDF-formaat', priority: TaskPriority.LOW },
  'task-8': { name: 'Event creatie commando toevoegen', priority: TaskPriority.MEDIUM, assigneeId: 'general' },
};

const ProjectDetailView: React.FC<ProjectDetailViewProps> = ({ project, onUpdateProject, agents, allProjects, onStartTask }) => {
    const [isKnowledgeModalOpen, setIsKnowledgeModalOpen] = useState(false);
    const [isTaskModalOpen, setIsTaskModalOpen] = useState(false);
    const [suggestedTask, setSuggestedTask] = useState<Omit<Task, 'id' | 'creationDate' | 'status'> | null>(null);


    useEffect(() => {
        const tasksToRevert = project.tasks.filter(task =>
            task.status === TaskStatus.ON_HOLD &&
            task.assigneeId &&
            HIGH_PERFORMANCE_AGENT_IDS.includes(task.assigneeId)
        );

        if (tasksToRevert.length > 0) {
            const timeoutId = setTimeout(() => {
                const updatedTasks = project.tasks.map(task => {
                    if (tasksToRevert.some(t => t.id === task.id)) {
                        return { ...task, status: TaskStatus.IN_PROGRESS };
                    }
                    return task;
                });
                onUpdateProject({ ...project, tasks: updatedTasks });
            }, 5000); // 5 seconds

            return () => clearTimeout(timeoutId);
        }
    }, [project, onUpdateProject]);
    
    useEffect(() => {
        const completedTasks = project.tasks.filter(t => t.status === TaskStatus.DONE);
        const existingTaskNames = new Set(project.tasks.map(t => t.name.toLowerCase()));
        
        let foundSuggestion = null;
        // Iterate backwards through completed tasks to find the most recent suggestion
        for (const task of [...completedTasks].reverse()) {
            const suggestion = SUGGESTION_MAP[task.id];
            if (suggestion && !existingTaskNames.has(suggestion.name.toLowerCase())) {
                foundSuggestion = suggestion;
                break;
            }
        }
        setSuggestedTask(foundSuggestion);
    }, [project.tasks]);


    const handleAddSource = (newSource: Omit<KnowledgeSource, 'id' | 'addedDate'>) => {
        const sourceToAdd: KnowledgeSource = {
            ...newSource,
            id: `ks-${Date.now()}`,
            addedDate: new Date().toLocaleDateString('nl-NL'),
        };
        const updatedProject = {
            ...project,
            knowledgeSources: [...project.knowledgeSources, sourceToAdd],
        };
        onUpdateProject(updatedProject);
    };

    const handleAddTask = (newTaskData: Omit<Task, 'id' | 'creationDate' | 'status'>) => {
        const taskToAdd: Task = {
            ...newTaskData,
            id: `task-${Date.now()}`,
            creationDate: new Date().toISOString(),
            status: TaskStatus.TODO,
        };
        const updatedProject = {
            ...project,
            tasks: [...project.tasks, taskToAdd],
        };
        onUpdateProject(updatedProject);
    };

    const handleUpdateTask = (updatedTask: Task) => {
        let taskWithTimestamps: Task = { ...updatedTask };
        const originalTask = project.tasks.find(t => t.id === updatedTask.id);

        if (originalTask) {
            // If status changes to IN_PROGRESS for the first time
            if (updatedTask.status === TaskStatus.IN_PROGRESS && !originalTask.startedAt) {
                taskWithTimestamps.startedAt = new Date().toISOString();
            }
            
            // If status changes to DONE
            if (updatedTask.status === TaskStatus.DONE && originalTask.status !== TaskStatus.DONE) {
                const creationTime = new Date(taskWithTimestamps.creationDate).getTime();
                // "razendsnelle" botprestaties: complete within 1-5 seconds of creation
                const randomCompletionSeconds = Math.floor(Math.random() * 4000) + 1000; // 1000ms to 5000ms
                const completionTime = new Date(creationTime + randomCompletionSeconds);
                taskWithTimestamps.completedAt = completionTime.toISOString();
                
                // Also ensure startedAt is set if it wasn't already
                if (!taskWithTimestamps.startedAt) {
                    taskWithTimestamps.startedAt = new Date(creationTime + 500).toISOString(); // 0.5s after creation
                }
            }
            
            // If task is reopened from DONE
            if (updatedTask.status !== TaskStatus.DONE && originalTask.status === TaskStatus.DONE) {
                taskWithTimestamps.completedAt = undefined;
            }
        }
        
        const updatedTasks = project.tasks.map(t => t.id === taskWithTimestamps.id ? taskWithTimestamps : t);
        onUpdateProject({ ...project, tasks: updatedTasks });
    };

    const handleAddSuggestedTask = () => {
        if (suggestedTask) {
            handleAddTask(suggestedTask);
            setSuggestedTask(null);
        }
    };

    return (
        <div className="flex-1 flex flex-col overflow-y-auto">
            <main className="p-8 space-y-8">
                <div>
                    <h2 className="text-lg font-semibold text-brand-text">Projectbeschrijving</h2>
                    <p className="mt-2 text-brand-secondary">{project.description}</p>
                </div>
                
                <section>
                    <div className="flex items-center justify-between mb-4">
                         <h2 className="text-lg font-semibold text-brand-text">Kennisbank</h2>
                         <button
                            onClick={() => setIsKnowledgeModalOpen(true)}
                            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-white bg-brand-primary hover:bg-brand-accent transition-colors"
                        >
                            <PlusIcon className="w-5 h-5" />
                            Bron Toevoegen
                        </button>
                    </div>

                    <div className="space-y-4">
                        {project.knowledgeSources.length > 0 ? (
                            project.knowledgeSources.map(source => (
                                <KnowledgeSourceCard key={source.id} source={source} />
                            ))
                        ) : (
                            <div className="text-center py-12 border-2 border-dashed border-brand-border rounded-lg">
                                <h3 className="text-lg font-medium text-brand-text">Geen kennisbronnen</h3>
                                <p className="mt-1 text-sm text-brand-secondary">Voeg bronnen toe om de kennisbank van dit project op te bouwen.</p>
                            </div>
                        )}
                    </div>
                </section>

                <section>
                    <div className="flex items-center justify-between mb-4">
                         <h2 className="text-lg font-semibold text-brand-text">Taken</h2>
                         <button
                            onClick={() => setIsTaskModalOpen(true)}
                            className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-white bg-brand-primary hover:bg-brand-accent transition-colors"
                        >
                            <PlusIcon className="w-5 h-5" />
                            Taak Toevoegen
                        </button>
                    </div>

                     {suggestedTask && (
                        <div className="bg-yellow-400/10 border border-yellow-500/30 rounded-lg p-4 flex items-center justify-between gap-4 mb-4 fade-in">
                            <div className="flex items-center gap-3">
                                <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center bg-yellow-400/20 rounded-full">
                                    <SparklesIcon className="w-5 h-5 text-yellow-400"/>
                                </div>
                                <div>
                                    <h4 className="font-semibold text-yellow-300">Voorspellende Suggestie</h4>
                                    <p className="text-sm text-yellow-400/80">
                                        Volgende logische stap: <span className="font-bold">"{suggestedTask.name}"</span>
                                    </p>
                                </div>
                            </div>
                            <div className="flex items-center gap-2 flex-shrink-0">
                                <button 
                                    onClick={handleAddSuggestedTask}
                                    className="bg-yellow-400 text-yellow-900 px-4 py-1.5 rounded-md text-sm font-semibold hover:bg-yellow-300 transition-colors"
                                >
                                    Toevoegen
                                </button>
                                <button 
                                    onClick={() => setSuggestedTask(null)}
                                    className="p-2 rounded-full text-yellow-400/70 hover:bg-yellow-400/20 hover:text-yellow-300 transition-colors"
                                    title="Suggestie verbergen"
                                >
                                    <CloseIcon className="w-4 h-4" />
                                </button>
                            </div>
                        </div>
                    )}

                    <div className="space-y-3">
                        {project.tasks.length > 0 ? (
                            project.tasks.sort((a,b) => Object.values(TaskPriority).indexOf(b.priority) - Object.values(TaskPriority).indexOf(a.priority))
                            .map(task => (
                                <TaskItem key={task.id} task={task} agent={agents.find(a => a.id === task.assigneeId)} onUpdateTask={handleUpdateTask} onStartTask={onStartTask} />
                            ))
                        ) : (
                            <div className="text-center py-12 border-2 border-dashed border-brand-border rounded-lg">
                                <h3 className="text-lg font-medium text-brand-text">Geen taken</h3>
                                <p className="mt-1 text-sm text-brand-secondary">Voeg taken toe om dit project te plannen.</p>
                            </div>
                        )}
                    </div>
                </section>
            </main>

            {isKnowledgeModalOpen && (
                <AddKnowledgeSourceModal 
                    onClose={() => setIsKnowledgeModalOpen(false)}
                    onAddSource={handleAddSource}
                />
            )}
             {isTaskModalOpen && (
                <AddTaskModal 
                    onClose={() => setIsTaskModalOpen(false)}
                    onAddTask={handleAddTask}
                    agents={agents}
                    projects={allProjects}
                />
            )}
        </div>
    );
};

export default ProjectDetailView;
