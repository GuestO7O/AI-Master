import React, { useState } from 'react';
import type { Project } from '../types';
import { CloseIcon, SparklesIcon } from './Icons';
import { generateProjectFromPrompt } from '../services/geminiService';

interface CreateProjectModalProps {
    onClose: () => void;
    onSave: (project: Omit<Project, 'id' | 'status' | 'lastUpdated' | 'creationDate' | 'userId' | 'knowledgeSources'>) => void;
}

const CreateProjectModal: React.FC<CreateProjectModalProps> = ({ onClose, onSave }) => {
    const [prompt, setPrompt] = useState('');
    const [isLoading, setIsLoading] = useState(false);
    const [error, setError] = useState('');

    const handleGenerate = async () => {
        if (!prompt.trim()) {
            setError('Beschrijving is een verplicht veld.');
            return;
        }
        
        setIsLoading(true);
        setError('');
        try {
            const projectData = await generateProjectFromPrompt(prompt);
            onSave(projectData);
            onClose();
        } catch (e) {
            console.error(e);
            const errorMessage = e instanceof Error ? e.message : 'Een onbekende fout is opgetreden.';
            setError(`Kon project niet genereren: ${errorMessage}`);
        } finally {
            setIsLoading(false);
        }
    };

    const isGenerateDisabled = !prompt.trim() || isLoading;

    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center fade-in" onClick={onClose}>
            <div className="bg-brand-surface rounded-xl shadow-2xl w-full max-w-2xl border border-brand-border" onClick={e => e.stopPropagation()}>
                <header className="flex items-center justify-between p-6 border-b border-brand-border">
                    <h2 className="text-xl font-bold text-brand-text">Nieuw Project Genereren met AI</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-brand-secondary hover:bg-brand-bg-alt hover:text-brand-text">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </header>
                <main className="p-6 space-y-6">
                    <div>
                        <label htmlFor="project-prompt" className="block text-sm font-medium text-brand-text mb-2">Projectbeschrijving</label>
                        <p className="text-sm text-brand-secondary mb-3">Beschrijf de applicatie of het project dat je wilt bouwen. De AI zal een projectnaam, beschrijving, tech stack en een lijst met taken voor je genereren.</p>
                        <textarea
                            id="project-prompt"
                            value={prompt}
                            onChange={e => setPrompt(e.target.value)}
                            placeholder="bv. 'Een webapp voor het bijhouden van boeken, gebouwd met React en Firebase, waar gebruikers boeken kunnen toevoegen, beoordelen en markeren als gelezen.'"
                            className={`w-full bg-brand-bg-alt border rounded-lg p-3 text-brand-text placeholder-brand-secondary focus:ring-2 focus:outline-none resize-y transition-colors ${error ? 'border-red-500 ring-red-500/50' : 'border-brand-border focus:ring-brand-accent'}`}
                            rows={5}
                            required
                        />
                        {error && <p className="text-red-500 text-xs mt-1.5">{error}</p>}
                    </div>
                </main>
                <footer className="flex justify-end p-6 border-t border-brand-border bg-brand-bg-alt/50 rounded-b-xl">
                    <div className="flex gap-4">
                        <button onClick={onClose} className="px-5 py-2.5 text-sm font-semibold text-brand-text bg-brand-surface rounded-lg border border-brand-border hover:bg-brand-bg-alt">
                            Annuleren
                        </button>
                        <button onClick={handleGenerate} disabled={isGenerateDisabled} className="px-5 py-2.5 text-sm font-semibold text-white bg-brand-primary rounded-lg hover:bg-brand-accent disabled:bg-brand-secondary disabled:cursor-not-allowed flex items-center gap-2">
                           <SparklesIcon className={`w-5 h-5 ${isLoading ? 'animate-spin' : ''}`} />
                           {isLoading ? 'Bezig met genereren...' : 'Genereer Project'}
                        </button>
                    </div>
                </footer>
            </div>
        </div>
    );
};

export default CreateProjectModal;
