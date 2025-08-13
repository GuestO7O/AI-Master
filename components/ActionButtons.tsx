import React from 'react';
import { SparklesIcon, PlayIcon, CodeBracketIcon } from './Icons';
import type { CodePart } from '../types';

interface ActionButtonsProps {
    codeParts: CodePart[];
    onGenerateScript: () => void;
    onGenerateZip: () => void;
    onViewArtifact: (code: CodePart[]) => void;
}

const ActionButton: React.FC<{ onClick: () => void; children: React.ReactNode; className?: string }> = ({ onClick, children, className }) => (
    <button
        onClick={onClick}
        className={`flex-1 text-center px-4 py-3 text-sm font-medium text-brand-secondary hover:text-brand-primary hover:bg-brand-bg-alt transition-colors first:rounded-l-xl last:rounded-r-xl flex items-center justify-center gap-2 ${className}`}
    >
        {children}
    </button>
);

const ActionButtons: React.FC<ActionButtonsProps> = ({ codeParts, onGenerateScript, onGenerateZip, onViewArtifact }) => {
    
    const handleView = () => {
        onViewArtifact(codeParts);
    };
    
    const hasHtml = codeParts.some(p => p.language === 'html');
    
    return (
        <div className="bg-brand-surface border border-brand-border rounded-xl shadow-lg flex justify-around overflow-hidden">
            <ActionButton onClick={handleView} className="text-brand-primary font-semibold">
                {hasHtml ? <PlayIcon className="w-4 h-4" /> : <CodeBracketIcon className="w-4 h-4" />}
                {hasHtml ? 'Run in Canvas' : 'View Artifact'}
            </ActionButton>
            <div className="w-px bg-brand-border/50"></div>
            <ActionButton onClick={onGenerateScript}>
                <SparklesIcon className="w-4 h-4" />
                Genereer Install Script
            </ActionButton>
            <div className="w-px bg-brand-border/50"></div>
            <ActionButton onClick={onGenerateZip}>
                 <SparklesIcon className="w-4 h-4" />
                Verpak Bestanden
            </ActionButton>
        </div>
    );
};

export default ActionButtons;