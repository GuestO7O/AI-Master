import React, { useState } from 'react';
import type { Model } from '../types';
import { CheckIcon, SparklesIcon, OllamaIcon } from './Icons';

const ProviderIcon: React.FC<{ provider: Model['provider'] }> = ({ provider }) => {
    if (provider === 'gemini') {
        return <SparklesIcon className="w-4 h-4 text-brand-primary" />;
    }
    return <OllamaIcon className="w-4 h-4 text-green-400" />;
};


interface ModelSelectorProps {
    models: Model[];
    selectedModelId: string;
    onSelectModel: (modelId: string) => void;
}

const ModelSelector: React.FC<ModelSelectorProps> = ({ models, selectedModelId, onSelectModel }) => {
    const [isOpen, setIsOpen] = useState(false);
    const selectedModel = models.find(m => m.id === selectedModelId) || models[0];

    return (
        <div className="relative w-52">
            <button
                onClick={() => setIsOpen(!isOpen)}
                className="flex items-center justify-between w-full px-3 py-2 text-sm text-left bg-brand-surface border border-brand-border rounded-md shadow-sm hover:bg-brand-bg focus:outline-none focus:ring-2 focus:ring-brand-accent"
            >
                <div className="flex items-center gap-2">
                    <ProviderIcon provider={selectedModel.provider} />
                    <span className="font-semibold text-brand-text">{selectedModel.name}</span>
                </div>
                <svg className={`w-5 h-5 ml-2 -mr-1 text-brand-secondary transition-transform ${isOpen ? 'transform rotate-180' : ''}`} xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 20" fill="currentColor">
                    <path fillRule="evenodd" d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" clipRule="evenodd" />
                </svg>
            </button>

            {isOpen && (
                <div 
                    className="absolute z-10 w-full mt-2 origin-top-right bg-brand-surface border border-brand-border rounded-md shadow-lg ring-1 ring-black ring-opacity-5 focus:outline-none"
                    role="menu"
                >
                    <div className="py-1">
                        {models.map((model) => (
                            <button
                                key={model.id}
                                onClick={() => {
                                    onSelectModel(model.id);
                                    setIsOpen(false);
                                }}
                                className="flex items-center justify-between w-full px-4 py-2 text-sm text-left text-brand-text hover:bg-brand-bg"
                                role="menuitem"
                            >
                                <div className="flex flex-col">
                                    <div className="flex items-center gap-2">
                                       <ProviderIcon provider={model.provider} />
                                        <span>{model.name}</span>
                                    </div>
                                    <p className="text-xs text-brand-secondary mt-1">{model.description}</p>
                                </div>
                                {model.id === selectedModelId && <CheckIcon className="w-5 h-5 text-brand-primary" />}
                            </button>
                        ))}
                    </div>
                </div>
            )}
        </div>
    );
};

export default ModelSelector;
