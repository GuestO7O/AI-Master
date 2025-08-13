import React, { useMemo } from 'react';
import type { Project, User, Task } from '../types';
import { TaskStatus, TaskPriority } from '../types';
import { CubeIcon, PlayIcon, CheckCircleIcon, ChevronRightIcon } from './Icons';

interface DashboardViewProps {
    currentUser: User;
    projects: Project[];
    onSelectProject: (projectId: string) => void;
}

const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string | number; }> = ({ icon, title, value }) => (
    <div className="bg-brand-surface border border-brand-border rounded-xl p-5 flex items-center gap-5">
        <div className="w-11 h-11 flex-shrink-0 flex items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-brand-secondary">{title}</p>
            <p className="text-3xl font-bold text-brand-text">{value}</p>
        </div>
    </div>
);

const ActiveTaskItem: React.FC<{ task: Task; project: Project; onSelectProject: (projectId: string) => void; }> = ({ task, project, onSelectProject }) => {
    const priorityColors: {[key in TaskPriority]: string} = {
        [TaskPriority.CRITICAL]: 'bg-red-500',
        [TaskPriority.HIGH]: 'bg-orange-500',
        [TaskPriority.MEDIUM]: 'bg-blue-500',
        [TaskPriority.LOW]: 'bg-gray-500',
    };

    return (
        <button onClick={() => onSelectProject(project.id)} className="flex items-center gap-4 w-full text-left p-3 rounded-lg hover:bg-brand-bg-alt transition-colors">
            <div className={`w-2.5 h-2.5 rounded-full flex-shrink-0 ${priorityColors[task.priority]}`} title={`Prioriteit: ${task.priority}`}></div>
            <div className="flex-grow overflow-hidden">
                <p className="font-semibold text-brand-text truncate">{task.name}</p>
                <p className="text-xs text-brand-secondary truncate">in {project.name}</p>
            </div>
            <ChevronRightIcon className="w-5 h-5 text-brand-secondary flex-shrink-0" />
        </button>
    );
};

const RecentProjectCard: React.FC<{ project: Project; onSelect: () => void }> = ({ project, onSelect }) => (
    <button
        onClick={onSelect}
        className="bg-brand-surface border border-brand-border rounded-xl p-4 flex flex-col transition-all duration-300 hover:border-brand-primary hover:shadow-md group w-full text-left"
    >
        <h3 className="font-bold text-base text-brand-text group-hover:text-brand-primary transition-colors mb-1 truncate">{project.name}</h3>
        <p className="text-brand-secondary text-xs flex-grow mb-3 truncate">{project.description}</p>
        <div className="flex items-center justify-between mt-auto">
             <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${project.status === 'In uitvoering' ? 'bg-blue-500/20 text-blue-300' : 'bg-green-500/20 text-green-300'}`}>
                {project.status}
            </span>
            <span className="text-xs text-brand-secondary">{project.lastUpdated}</span>
        </div>
    </button>
);


const DashboardView: React.FC<DashboardViewProps> = ({ currentUser, projects, onSelectProject }) => {

    const stats = useMemo(() => {
        const allTasks = projects.flatMap(p => p.tasks);
        return {
            totalProjects: projects.length,
            activeTasks: allTasks.filter(t => t.status === TaskStatus.IN_PROGRESS).length,
            completedTasks: allTasks.filter(t => t.status === TaskStatus.DONE).length,
        };
    }, [projects]);
    
    const myActiveTasks = useMemo(() => {
        const tasks: {task: Task, project: Project}[] = [];
        projects.forEach(project => {
            project.tasks.forEach(task => {
                if (task.assigneeId && task.status === TaskStatus.IN_PROGRESS) {
                    // This is a simplified check. In a real app, you'd check `task.assigneeId === currentUser.id`
                    // For this demo, we'll show all assigned active tasks.
                     tasks.push({ task, project });
                }
            });
        });
        return tasks;
    }, [projects, currentUser.id]);

    const recentProjects = useMemo(() => {
        return [...projects]
            .sort((a, b) => new Date(b.creationDate).getTime() - new Date(a.creationDate).getTime())
            .slice(0, 3);
    }, [projects]);
    
    return (
        <div className="flex-1 overflow-y-auto p-8 bg-brand-bg-alt">
             <div className="max-w-7xl mx-auto">
                <header className="mb-8">
                    <h1 className="text-3xl font-bold text-brand-text">Welkom terug, {currentUser.name}!</h1>
                    <p className="text-brand-secondary mt-1">Hier is een overzicht van je werkruimte.</p>
                </header>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <StatCard icon={<CubeIcon className="w-7 h-7" />} title="Totaal Projecten" value={stats.totalProjects} />
                    <StatCard icon={<PlayIcon className="w-7 h-7" />} title="Actieve Taken" value={stats.activeTasks} />
                    <StatCard icon={<CheckCircleIcon className="w-7 h-7" />} title="Voltooide Taken" value={stats.completedTasks} />
                </div>
                
                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-brand-surface border border-brand-border rounded-xl p-6">
                        <h2 className="text-xl font-bold text-brand-text mb-4">Mijn Actieve Taken</h2>
                        <div className="space-y-2">
                            {myActiveTasks.length > 0 ? (
                                myActiveTasks.slice(0, 5).map(({ task, project }) => (
                                    <ActiveTaskItem key={task.id} task={task} project={project} onSelectProject={onSelectProject} />
                                ))
                            ) : (
                                <div className="text-center py-10">
                                    <p className="text-brand-secondary">Je hebt momenteel geen actieve taken.</p>
                                </div>
                            )}
                        </div>
                    </div>
                    <div className="bg-brand-surface border border-brand-border rounded-xl p-6">
                         <h2 className="text-xl font-bold text-brand-text mb-4">Recente Projecten</h2>
                         <div className="space-y-4">
                            {recentProjects.length > 0 ? (
                                recentProjects.map(project => (
                                    <RecentProjectCard key={project.id} project={project} onSelect={() => onSelectProject(project.id)} />
                                ))
                            ) : (
                                 <div className="text-center py-10">
                                    <p className="text-brand-secondary">Geen projecten gevonden.</p>
                                </div>
                            )}
                         </div>
                    </div>
                </div>
             </div>
        </div>
    )
};

export default DashboardView;