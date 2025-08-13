import React, { useState, useEffect } from 'react';
import type { Agent } from '../types';
import { CloseIcon, JsIcon, PythonIcon, BotIcon, SparklesIcon, GlobeIcon, ImageIcon, CodeBracketIcon, FolderOpenIcon, UserGroupIcon, DatabaseIcon, ServerStackIcon, CubeIcon, ShieldCheckIcon, SwatchIcon, BugAntIcon, BookOpenIcon } from './Icons';

interface CreateAgentModalProps {
    onClose: () => void;
    onSave: (agent: Agent) => void;
    agents: Agent[];
}

export const ICONS = [
    { id: 'sparkles', component: <SparklesIcon className="w-8 h-8 text-brand-primary" /> },
    { id: 'js', component: <JsIcon className="w-8 h-8 text-blue-400" /> },
    { id: 'python', component: <PythonIcon className="w-8 h-8 text-green-400" /> },
    { id: 'bot', component: <BotIcon className="w-8 h-8 text-purple-400" /> },
    { id: 'globe', component: <GlobeIcon className="w-8 h-8 text-cyan-400" /> },
    { id: 'image', component: <ImageIcon className="w-8 h-8 text-pink-400" /> },
    { id: 'code-bracket', component: <CodeBracketIcon className="w-8 h-8 text-orange-500" /> },
    { id: 'database', component: <DatabaseIcon className="w-8 h-8 text-orange-400" /> },
    { id: 'server-stack', component: <ServerStackIcon className="w-8 h-8 text-red-400" /> },
    { id: 'cube', component: <CubeIcon className="w-8 h-8 text-teal-400" /> },
    { id: 'shield-check', component: <ShieldCheckIcon className="w-8 h-8 text-lime-400" /> },
    { id: 'swatch', component: <SwatchIcon className="w-8 h-8 text-fuchsia-400" /> },
    { id: 'bug-ant', component: <BugAntIcon className="w-8 h-8 text-rose-500" /> },
    { id: 'book-open', component: <BookOpenIcon className="w-8 h-8 text-sky-400" /> },
];

const CapabilityToggle: React.FC<{ icon: React.ReactNode; title: string; description: string; checked: boolean; onChange: (checked: boolean) => void; isPro?: boolean; }> = 
({ icon, title, description, checked, onChange, isPro }) => (
    <label className="flex items-center gap-4 p-4 rounded-lg bg-brand-bg-alt border border-brand-border cursor-pointer hover:bg-brand-surface has-[:checked]:ring-2 has-[:checked]:ring-brand-primary has-[:checked]:border-brand-primary transition-all">
        <div className="w-8 h-8 text-brand-primary">{icon}</div>
        <div className="flex-grow">
            <div className="flex items-center">
                 <span className="font-semibold text-brand-text">{title}</span>
                 {isPro && <span className="pro-badge">PRO</span>}
            </div>
            <p className="text-xs text-brand-secondary">{description}</p>
        </div>
        <input
            type="checkbox"
            checked={checked}
            onChange={e => onChange(e.target.checked)}
            className="w-5 h-5 rounded-sm text-brand-primary bg-brand-surface border-brand-border focus:ring-brand-accent focus:ring-offset-brand-bg-alt"
        />
    </label>
);

const CreateAgentModal: React.FC<CreateAgentModalProps> = ({ onClose, onSave, agents }) => {
    const [name, setName] = useState('');
    const [systemInstruction, setSystemInstruction] = useState('');
    const [selectedIconId, setSelectedIconId] = useState(ICONS[0].id);
    const [tools, setTools] = useState({ webSearch: false });
    const [capabilities, setCapabilities] = useState({ codeExecution: false, fileSystemAccess: false, humanHandoff: false });
    const [nameError, setNameError] = useState('');

    useEffect(() => {
        if (name) {
             if (agents.some(agent => agent.name.trim().toLowerCase() === name.trim().toLowerCase())) {
                setNameError('Deze agentnaam bestaat al.');
            } else {
                setNameError('');
            }
        } else {
            setNameError('');
        }
    }, [name, agents]);

    const handleSave = () => {
        if (!name.trim()) {
            setNameError('Naam is een verplicht veld.');
            return;
        }
        if (nameError) {
            return;
        }
        
        const newAgent: Agent = {
            id: `custom-${Date.now()}`,
            name,
            systemInstruction: systemInstruction || 'Jij bent een behulpzame assistent.',
            description: 'Een aangepaste agent gemaakt door jou.',
            icon: ICONS.find(icon => icon.id === selectedIconId)?.component || ICONS[0].component,
            iconId: selectedIconId,
            isCustom: true,
            tools: tools,
            capabilities: capabilities,
        };
        onSave(newAgent);
        onClose();
    };

    const isSaveDisabled = !name.trim() || !!nameError;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center fade-in" onClick={onClose}>
            <div className="bg-brand-surface rounded-xl shadow-2xl w-full max-w-3xl border border-brand-border" onClick={e => e.stopPropagation()}>
                <header className="flex items-center justify-between p-6 border-b border-brand-border">
                    <h2 className="text-xl font-bold text-brand-text">Nieuwe Agent Maken</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-brand-secondary hover:bg-brand-bg-alt hover:text-brand-text">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </header>
                <main className="p-6 space-y-6 max-h-[70vh] overflow-y-auto">
                    <div>
                        <label htmlFor="agent-name" className="block text-sm font-medium text-brand-text mb-2">Naam Agent</label>
                        <input
                            id="agent-name"
                            type="text"
                            value={name}
                            onChange={e => setName(e.target.value)}
                            placeholder="bv. 'React Component Generator'"
                            className={`w-full bg-brand-bg-alt border rounded-lg p-3 text-brand-text placeholder-brand-secondary focus:ring-2 focus:outline-none transition-colors ${nameError ? 'border-red-500 ring-red-500/50' : 'border-brand-border focus:ring-brand-accent'}`}
                            required
                        />
                        {nameError && <p className="text-red-500 text-xs mt-1.5">{nameError}</p>}
                    </div>
                     <div>
                        <label className="block text-sm font-medium text-brand-text mb-2">Icoon</label>
                        <div className="grid grid-cols-7 gap-2 p-2 bg-brand-bg-alt rounded-lg">
                            {ICONS.map(icon => (
                                <button
                                    key={icon.id}
                                    onClick={() => setSelectedIconId(icon.id)}
                                    className={`p-3 rounded-md transition-colors aspect-square flex items-center justify-center ${selectedIconId === icon.id ? 'bg-brand-primary/20 ring-2 ring-brand-primary' : 'hover:bg-brand-surface'}`}
                                >
                                    {icon.component}
                                </button>
                            ))}
                        </div>
                    </div>
                    <div>
                        <label htmlFor="agent-persona" className="block text-sm font-medium text-brand-text mb-2">Persona (Systeeminstructie)</label>
                        <textarea
                            id="agent-persona"
                            value={systemInstruction}
                            onChange={e => setSystemInstruction(e.target.value)}
                            placeholder="Beschrijf hoe de agent zich moet gedragen. Bijvoorbeeld: 'Jij bent een expert in het schrijven van beknopte en efficiënte Python-scripts...'"
                            className="w-full bg-brand-bg-alt border border-brand-border rounded-lg p-3 text-brand-text placeholder-brand-secondary focus:ring-2 focus:ring-brand-accent focus:outline-none resize-y"
                            rows={6}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-brand-text mb-2">Capaciteiten (Pro)</label>
                        <div className="space-y-3">
                             <CapabilityToggle 
                                icon={<CodeBracketIcon />}
                                title="Code Executie"
                                description="Staat de agent toe code uit te voeren in een beveiligde sandbox."
                                checked={capabilities.codeExecution}
                                onChange={c => setCapabilities(p => ({...p, codeExecution: c}))}
                                isPro
                            />
                            <CapabilityToggle 
                                icon={<FolderOpenIcon />}
                                title="Bestandssysteem Toegang"
                                description="Geeft de agent toestemming om bestanden en mappen te beheren."
                                checked={capabilities.fileSystemAccess}
                                onChange={c => setCapabilities(p => ({...p, fileSystemAccess: c}))}
                                isPro
                            />
                            <CapabilityToggle 
                                icon={<GlobeIcon />}
                                title="Web Search"
                                description="Staat de agent toe om Google te gebruiken voor actuele informatie."
                                checked={tools.webSearch}
                                onChange={c => setTools(p => ({...p, webSearch: c}))}
                            />
                             <CapabilityToggle 
                                icon={<UserGroupIcon />}
                                title="Menselijke Tussenkomst"
                                description="Staat de agent toe om hulp te vragen wanneer hij vastloopt."
                                checked={capabilities.humanHandoff}
                                onChange={c => setCapabilities(p => ({...p, humanHandoff: c}))}
                            />
                        </div>
                    </div>
                </main>
                <footer className="flex justify-end p-6 border-t border-brand-border bg-brand-bg-alt/50 rounded-b-xl">
                    <div className="flex gap-4">
                        <button onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-brand-text bg-brand-surface rounded-lg border border-brand-border hover:bg-brand-bg-alt">
                            Annuleren
                        </button>
                        <button onClick={handleSave} disabled={isSaveDisabled} className="px-5 py-2.5 text-sm font-semibold text-white bg-brand-primary rounded-lg hover:bg-brand-accent disabled:bg-brand-secondary disabled:cursor-not-allowed">
                            Agent Opslaan
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default CreateAgentModal;