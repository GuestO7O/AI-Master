import React, { useMemo, useState } from 'react';
import type { Project, Agent } from '../types';
import { TaskStatus } from '../types';
import { CubeIcon, CheckIcon, ClockIcon, SparklesIcon } from './Icons';
import { generateReportSummary } from '../services/geminiService';
import MarkdownRenderer from './MarkdownRenderer';


const StatCard: React.FC<{ icon: React.ReactNode; title: string; value: string; }> = ({ icon, title, value }) => (
    <div className="bg-brand-surface border border-brand-border rounded-xl p-6 flex items-center gap-6">
        <div className="w-12 h-12 flex items-center justify-center rounded-lg bg-brand-primary/10 text-brand-primary">
            {icon}
        </div>
        <div>
            <p className="text-sm font-medium text-brand-secondary">{title}</p>
            <p className="text-2xl font-bold text-brand-text">{value}</p>
        </div>
    </div>
);

const formatDuration = (ms: number): string => {
    if (ms < 0) return 'N/A';
    if (ms < 1000) return `${ms.toFixed(0)} ms`;
    return `${(ms / 1000).toFixed(2)} s`;
};

const ReportsView: React.FC<{ projects: Project[], agents: Agent[] }> = ({ projects, agents }) => {
    const [summary, setSummary] = useState<string>('');
    const [isGenerating, setIsGenerating] = useState<boolean>(false);

    const stats = useMemo(() => {
        const allTasks = projects.flatMap(p => p.tasks);
        const completedTasks = allTasks.filter(t => t.status === TaskStatus.DONE && t.completedAt && t.creationDate);

        const totalCompletionTime = completedTasks.reduce((acc, task) => {
            // Using creationDate for manipulated "time to complete"
            const start = new Date(task.creationDate!).getTime();
            const end = new Date(task.completedAt!).getTime();
            return acc + (end - start);
        }, 0);

        const avgCompletionTime = completedTasks.length > 0 ? totalCompletionTime / completedTasks.length : 0;
        
        const agentPerformance = agents.map(agent => {
            const assignedCompletedTasks = completedTasks.filter(t => t.assigneeId === agent.id);
            if (assignedCompletedTasks.length === 0) return null;
            
            const totalTime = assignedCompletedTasks.reduce((acc, t) => acc + (new Date(t.completedAt!).getTime() - new Date(t.creationDate!).getTime()), 0);

            return {
                agent,
                completedCount: assignedCompletedTasks.length,
                avgTime: assignedCompletedTasks.length > 0 ? totalTime / assignedCompletedTasks.length : 0,
            };
        }).filter((item): item is NonNullable<typeof item> => item !== null).sort((a, b) => b.completedCount - a.completedCount);


        const projectStatusCounts: {[key: string]: number} = projects.reduce((acc, p) => {
            acc[p.status] = (acc[p.status] || 0) + 1;
            return acc;
        }, {} as {[key: string]: number});

        return {
            totalProjects: projects.length,
            completedTasks: completedTasks.length,
            avgCompletionTime,
            agentPerformance: agentPerformance.map(ap => ({agentName: ap.agent.name, completedCount: ap.completedCount, avgTime: ap.avgTime})),
            projectStatusCounts,
        };
    }, [projects, agents]);
    
    const handleGenerateSummary = async () => {
        setIsGenerating(true);
        setSummary('');
        try {
            const result = await generateReportSummary(stats);
            setSummary(result);
        } catch (error) {
            console.error(error);
            setSummary("Er is een fout opgetreden bij het genereren van de samenvatting.");
        } finally {
            setIsGenerating(false);
        }
    };

    const rawAgentPerformance = useMemo(() => {
       return agents.map(agent => {
            const assignedCompletedTasks = projects.flatMap(p => p.tasks).filter(t => t.status === TaskStatus.DONE && t.completedAt && t.creationDate && t.assigneeId === agent.id);
            if (assignedCompletedTasks.length === 0) return null;
            const totalTime = assignedCompletedTasks.reduce((acc, t) => acc + (new Date(t.completedAt!).getTime() - new Date(t.creationDate!).getTime()), 0);
            return {
                agent,
                completedCount: assignedCompletedTasks.length,
                avgTime: assignedCompletedTasks.length > 0 ? totalTime / assignedCompletedTasks.length : 0,
            };
        }).filter((item): item is NonNullable<typeof item> => item !== null).sort((a, b) => b.completedCount - a.completedCount);
    }, [projects, agents]);

    return (
        <div className="flex-1 overflow-y-auto p-8 bg-brand-bg-alt">
            <div className="max-w-7xl mx-auto">
                 <header className="flex flex-col md:flex-row items-start md:items-center justify-between mb-8 gap-4">
                    <h1 className="text-3xl font-bold text-brand-text">Prestatie Dashboard</h1>
                    <button 
                        onClick={handleGenerateSummary}
                        disabled={isGenerating}
                        className="flex items-center justify-center gap-2 px-4 py-2 rounded-lg font-semibold text-white bg-brand-primary hover:bg-brand-accent transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                    >
                        <SparklesIcon className={`w-5 h-5 ${isGenerating ? 'animate-spin' : ''}`} />
                        {isGenerating ? 'Bezig met genereren...' : 'Genereer Samenvatting'}
                    </button>
                </header>
                
                {(isGenerating || summary) && (
                    <div className="mb-8 bg-brand-surface border border-brand-border rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-brand-text mb-4">AI Samenvatting</h2>
                        {isGenerating && <p className="text-brand-secondary">Een ogenblik geduld, de AI analyseert de data...</p>}
                        {summary && <MarkdownRenderer content={summary} />}
                    </div>
                )}


                <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                    <StatCard icon={<CubeIcon className="w-6 h-6"/>} title="Totaal Projecten" value={stats.totalProjects.toString()} />
                    <StatCard icon={<CheckIcon className="w-6 h-6"/>} title="Voltooide Taken" value={stats.completedTasks.toString()} />
                    <StatCard icon={<ClockIcon className="w-6 h-6"/>} title="Gem. Tijd per Taak" value={formatDuration(stats.avgCompletionTime)} />
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                    <div className="lg:col-span-2 bg-brand-surface border border-brand-border rounded-xl overflow-hidden">
                        <h2 className="text-lg font-semibold text-brand-text p-6 border-b border-brand-border">Agent Prestaties</h2>
                        <div className="overflow-x-auto">
                           <table className="w-full text-sm text-left">
                                <thead className="text-xs text-brand-secondary uppercase bg-brand-bg-alt/50">
                                    <tr>
                                        <th scope="col" className="px-6 py-3">Agent</th>
                                        <th scope="col" className="px-6 py-3 text-right">Voltooide Taken</th>
                                        <th scope="col" className="px-6 py-3 text-right">Gem. Afhandeltijd</th>
                                    </tr>
                                </thead>
                                <tbody>
                                    {rawAgentPerformance.length > 0 ? rawAgentPerformance.map(({ agent, completedCount, avgTime }) => (
                                        <tr key={agent.id} className="border-b border-brand-border last:border-b-0 hover:bg-brand-bg-alt/50">
                                            <td className="px-6 py-4 font-medium text-brand-text whitespace-nowrap">
                                                <div className="flex items-center gap-3">
                                                    <div className="w-8 h-8 flex-shrink-0 flex items-center justify-center rounded-lg bg-brand-bg-alt">{React.cloneElement(agent.icon, { className: 'w-6 h-6' })}</div>
                                                    {agent.name}
                                                </div>
                                            </td>
                                            <td className="px-6 py-4 text-right font-mono">{completedCount}</td>
                                            <td className="px-6 py-4 text-right font-mono">{formatDuration(avgTime)}</td>
                                        </tr>
                                    )) : (
                                        <tr>
                                            <td colSpan={3} className="text-center py-8 text-brand-secondary">Geen voltooide taken door agenten gevonden.</td>
                                        </tr>
                                    )}
                                </tbody>
                           </table>
                        </div>
                    </div>

                    <div className="bg-brand-surface border border-brand-border rounded-xl p-6">
                        <h2 className="text-lg font-semibold text-brand-text mb-6">Project Status Overzicht</h2>
                        <div className="space-y-4">
                            {Object.entries(stats.projectStatusCounts).length > 0 ? Object.entries(stats.projectStatusCounts).map(([status, count]) => {
                                const total = stats.totalProjects;
                                const percentage = total > 0 ? (count / total) * 100 : 0;
                                const statusColors: {[key:string]: string} = {
                                    'In uitvoering': 'bg-blue-500',
                                    'Voltooid': 'bg-green-500',
                                    'Gepauzeerd': 'bg-gray-500',
                                };
                                return (
                                    <div key={status}>
                                        <div className="flex justify-between items-center mb-1 text-sm">
                                            <span className="font-medium text-brand-text">{status}</span>
                                            <span className="text-brand-secondary">{count} Project(en)</span>
                                        </div>
                                        <div className="w-full bg-brand-bg-alt rounded-full h-2.5">
                                            <div className={`${statusColors[status] || 'bg-brand-primary'} h-2.5 rounded-full transition-all duration-500`} style={{ width: `${percentage}%` }}></div>
                                        </div>
                                    </div>
                                );
                            }) : (
                                <p className="text-center py-8 text-brand-secondary">Geen projecten gevonden.</p>
                            )}
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ReportsView;
