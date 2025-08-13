import React, { useState, useMemo } from 'react';
import type { Project, User } from '../types';
import { JsIcon, PythonIcon, PlusIcon, ChevronDownIcon } from './Icons';

const getStatusClass = (status: Project['status']) => {
    switch (status) {
        case 'In uitvoering':
            return 'bg-blue-500/20 text-blue-300';
        case 'Voltooid':
            return 'bg-green-500/20 text-green-300';
        case 'Gepauzeerd':
            return 'bg-gray-500/20 text-gray-400';
    }
};

const TechIcon: React.FC<{ tech: string }> = ({ tech }) => {
    const iconMap: { [key: string]: React.ReactNode } = {
        'React': <JsIcon className="w-4 h-4 text-cyan-400" />,
        'Firebase': <svg className="w-4 h-4 text-yellow-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12.44,4.28l-5.6,14.61,1.94.74,2.94-7.69,5.2,3.31,1.38-2.17L12.44,4.28ZM3.44,20.28l6.19-16.2L11.57,5,6.72,13.8,11.3,17l-1.38,2.17-6.48-4.15Z"/></svg>,
        'TailwindCSS': <svg className="w-4 h-4 text-sky-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12.001,4.8c-3.086,0-5.584,2.5-5.584,5.584c0,3.086,2.498,5.584,5.584,5.584s5.584-2.498,5.584-5.584C17.585,7.3,15.087,4.8,12.001,4.8z M6.001,12c0-3.086,2.5-5.584,5.584-5.584c1.18,0,2.26,0.37,3.186,0.992c-0.89,0.85-2.06,1.39-3.37,1.39c-2.58,0-4.67-2.09-4.67-4.67c0-1.31,0.54-2.48,1.39-3.37C7.361,6.73,6.001,9.21,6.001,12z"/></svg>,
        'Python': <PythonIcon className="w-4 h-4 text-yellow-400" />,
        'Pandas': <svg className="w-4 h-4 text-indigo-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm-2 14.5v-9h2v9h-2zm4 0v-9h2v9h-2z"/></svg>,
        'Node.js': <svg className="w-4 h-4 text-lime-500" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M9,22.46L4.54,20,8,18V6L4.54,4,9,1.54V22.46M11,2V14.13L16.63,17.54C16.8,17.65 17,17.69 17.16,17.69C17.6,17.69 18,17.38 18,16.92V7.08C18,6.62 17.6,6.31 17.16,6.31C17,6.31 16.8,6.35 16.63,6.46L11,9.87V2Z" /></svg>,
        'Discord.js': <JsIcon className="w-4 h-4 text-indigo-400" />,
        'API': <svg className="w-4 h-4 text-teal-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M13,3a9,9,0,0,0-9,9H1l4,4,4-4H6a7,7,0,0,1,7-7,7,7,0,0,1,7,7,7,7,0,0,1-7,7v2a9,9,0,0,0,9-9A9,9,0,0,0,13,3Z" /></svg>,
        'Security': <svg className="w-4 h-4 text-lime-400" xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="currentColor"><path d="M12,1L3,5V11C3,16.55 6.84,21.74 12,23C17.16,21.74 21,16.55 21,11V5L12,1Z" /></svg>,
    };
    return iconMap[tech] || null;
};

const ProjectCard: React.FC<{ project: Project; onSelect: () => void }> = ({ project, onSelect }) => (
    <button
        onClick={onSelect}
        className="bg-brand-surface border border-brand-border rounded-xl p-6 flex flex-col transition-all duration-300 hover:border-brand-primary hover:shadow-lg hover:-translate-y-1 group w-full text-left"
    >
        <div className="flex justify-between items-start mb-3">
            <h3 className="font-bold text-lg text-brand-text group-hover:text-brand-primary transition-colors">{project.name}</h3>
            <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${getStatusClass(project.status)}`}>
                {project.status}
            </span>
        </div>
        <p className="text-brand-secondary text-sm flex-grow mb-6">{project.description}</p>
        <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 flex-wrap">
                {project.techStack.map(tech => (
                    <div key={tech} title={tech} className="flex items-center gap-1.5 bg-brand-bg-alt px-2.5 py-1 rounded-full text-xs text-brand-secondary">
                        <TechIcon tech={tech} />
                        <span>{tech}</span>
                    </div>
                ))}
            </div>
            <span className="text-xs text-brand-secondary">{project.lastUpdated}</span>
        </div>
    </button>
);

function Dropdown<T extends string>({
    label,
    options,
    value,
    onChange,
}: {
    label: string;
    options: ReadonlyArray<{ readonly value: T; readonly label: string }>;
    value: T;
    onChange: (value: T) => void;
}) {
    const [isOpen, setIsOpen] = useState(false);
    const selectedLabel = options.find(o => o.value === value)?.label;

    return (
        <div className="relative">
            <button onClick={() => setIsOpen(!isOpen)} className="flex items-center gap-2 text-sm text-brand-secondary hover:text-brand-text bg-brand-surface px-4 py-2 rounded-lg border border-brand-border">
                {label}: <span className="font-semibold text-brand-text">{selectedLabel}</span>
                <ChevronDownIcon className={`w-4 h-4 transition-transform ${isOpen ? 'rotate-180' : ''}`} />
            </button>
            {isOpen && (
                <div className="absolute right-0 mt-2 w-48 bg-brand-surface border border-brand-border rounded-lg shadow-xl z-10">
                    {options.map(option => (
                        <button
                            key={option.value}
                            onClick={() => { onChange(option.value); setIsOpen(false); }}
                            className="w-full text-left px-4 py-2 text-sm text-brand-text hover:bg-brand-bg-alt"
                        >
                            {option.label}
                        </button>
                    ))}
                </div>
            )}
        </div>
    );
};

interface ProjectsViewProps {
    projects: Project[];
    onSelectProject: (projectId: string) => void;
    currentUser: User;
    onOpenCreateModal: () => void;
}

const ProjectsView: React.FC<ProjectsViewProps> = ({ projects, onSelectProject, currentUser, onOpenCreateModal }) => {
    const [filterStatus, setFilterStatus] = useState<Project['status'] | 'All'>('All');
    const [sortBy, setSortBy] = useState<'creationDate' | 'name'>('creationDate');

    const displayedProjects = useMemo(() => {
        const filtered = projects.filter(p => filterStatus === 'All' || p.status === filterStatus);
        return filtered.sort((a, b) => {
            if (sortBy === 'name') {
                return a.name.localeCompare(b.name);
            }
            if (sortBy === 'creationDate') {
                return new Date(b.creationDate).getTime() - new Date(a.creationDate).getTime();
            }
            return 0;
        });
    }, [projects, filterStatus, sortBy]);
    
    const filterOptions = [
        { value: 'All', label: 'Alles' },
        { value: 'In uitvoering', label: 'In uitvoering' },
        { value: 'Voltooid', label: 'Voltooid' },
        { value: 'Gepauzeerd', label: 'Gepauzeerd' },
    ] as const;
    
    const sortOptions = [
        { value: 'creationDate', label: 'Nieuwste' },
        { value: 'name', label: 'Naam (A-Z)' },
    ] as const;

    return (
        <div className="flex-1 overflow-y-auto p-8 flex flex-col">
            <header className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                <h1 className="text-3xl font-bold text-brand-text">Projecten van {currentUser.name}</h1>
                <div className="flex items-center gap-4 flex-wrap">
                    <Dropdown label="Filter" options={filterOptions} value={filterStatus} onChange={value => setFilterStatus(value)} />
                    <Dropdown label="Sorteer" options={sortOptions} value={sortBy} onChange={value => setSortBy(value)} />
                    <button 
                        onClick={onOpenCreateModal}
                        className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-white bg-brand-primary hover:bg-brand-accent transition-colors"
                    >
                        <PlusIcon className="w-5 h-5" />
                        Nieuw Project
                    </button>
                </div>
            </header>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                 {displayedProjects.map(project => (
                    <ProjectCard key={project.id} project={project} onSelect={() => onSelectProject(project.id)} />
                ))}
            </div>
        </div>
    );
};

export default ProjectsView;
