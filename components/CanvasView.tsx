import React, { useState, useMemo, useEffect } from 'react';
import type { CodePart } from '../types';
import { CloseIcon, ArrowPathIcon } from './Icons';

const ReadOnlyCodeBlock: React.FC<{ language: string; code: string }> = ({ language, code }) => (
    <div className="bg-brand-bg rounded-lg overflow-hidden border border-brand-border h-full">
        <div className="px-4 py-2 bg-brand-surface/50">
            <span className="text-xs font-mono text-brand-secondary">{language.toUpperCase()}</span>
        </div>
        <pre className="p-4 text-sm overflow-auto text-brand-text h-[calc(100%-2.5rem)] scrollbar-hide">
            <code className={`language-${language}`}>{code}</code>
        </pre>
    </div>
);


interface CanvasViewProps {
    code?: CodePart[];
    htmlContent?: string;
    onClose: () => void;
}

const CanvasView: React.FC<CanvasViewProps> = ({ code = [], htmlContent, onClose }) => {
    const [activeTabId, setActiveTabId] = useState<string>('');
    const [iframeKey, setIframeKey] = useState(0);

    const hasPreview = useMemo(() => !!htmlContent || code.some(p => p.language === 'html'), [htmlContent, code]);

    const srcDoc = useMemo(() => {
        if (htmlContent) {
            return htmlContent;
        }

        if (!hasPreview) return '';
        
        const htmlPart = code.find(p => p.language === 'html');
        const cssPart = code.find(p => p.language === 'css');
        const jsPart = code.find(p => p.language === 'javascript' || p.language === 'js');

        return `
            <!DOCTYPE html>
            <html lang="nl">
                <head>
                    <meta charset="UTF-8">
                    <meta name="viewport" content="width=device-width, initial-scale=1.0">
                    <title>Code Preview</title>
                    <script src="https://cdn.tailwindcss.com"></script>
                    <style>${cssPart?.content || ''}</style>
                </head>
                <body>
                    ${htmlPart?.content || ''}
                    <script>${jsPart?.content || ''}</script>
                </body>
            </html>
        `;
    }, [code, htmlContent, hasPreview]);

    const tabs = useMemo(() => {
        const generatedTabs: {id: string, label: string}[] = [];
        if (hasPreview) {
            generatedTabs.push({ id: 'preview', label: 'Preview' });
        }
        code.forEach((part, index) => {
             generatedTabs.push({ id: `code-${index}`, label: part.language?.toUpperCase() || 'TEXT' });
        });
        return generatedTabs;
    }, [code, hasPreview]);
    
    useEffect(() => {
        if (tabs.length > 0) {
            setActiveTabId(tabs[0].id);
        } else if (htmlContent) {
            setActiveTabId('preview');
        }
    }, [tabs, htmlContent]);


    const handleRefresh = () => {
        setIframeKey(prev => prev + 1);
    };

    const TabButton: React.FC<{ tab: {id: string, label: string} }> = ({ tab }) => (
        <button
            onClick={() => setActiveTabId(tab.id)}
            className={`px-4 py-2 font-medium text-sm rounded-md transition-colors ${
                activeTabId === tab.id ? 'bg-brand-primary text-white shadow-sm' : 'text-brand-secondary hover:bg-brand-bg-alt'
            }`}
        >
            {tab.label}
        </button>
    );

    const getActiveCodePart = () => {
        if (!activeTabId.startsWith('code-') || code.length === 0) return null;
        const index = parseInt(activeTabId.split('-')[1]);
        return code[index];
    }
    
    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center fade-in" onClick={onClose}>
            <div className="bg-brand-surface rounded-xl shadow-2xl w-full max-w-6xl h-[90vh] border border-brand-border flex flex-col" onClick={e => e.stopPropagation()}>
                <header className="flex items-center justify-between p-2 pr-4 border-b border-brand-border bg-brand-surface h-16 shrink-0">
                    <div className="flex items-center gap-2 p-1 bg-brand-bg-alt rounded-lg">
                        {tabs.length === 0 && htmlContent && <TabButton tab={{id: 'preview', label: 'Preview'}} />}
                        {tabs.map(tab => <TabButton key={tab.id} tab={tab} />)}
                    </div>
                    <div className="flex items-center gap-2">
                        {activeTabId === 'preview' && (
                            <button onClick={handleRefresh} className="p-2 rounded-full text-brand-secondary hover:bg-brand-bg-alt hover:text-brand-text" title="Refresh Canvas">
                                <ArrowPathIcon className="w-5 h-5" />
                            </button>
                        )}
                        <button onClick={onClose} className="p-2 rounded-full text-brand-secondary hover:bg-brand-bg-alt hover:text-brand-text" title="Close Canvas">
                            <CloseIcon className="w-6 h-6" />
                        </button>
                    </div>
                </header>
                <main className="flex-1 overflow-auto p-4 bg-brand-bg-alt">
                    {activeTabId === 'preview' && (
                        <iframe
                            key={iframeKey}
                            srcDoc={srcDoc}
                            title="Code Preview"
                            sandbox="allow-scripts allow-modals"
                            className="w-full h-full bg-white border border-brand-border rounded-lg"
                        />
                    )}
                    {activeTabId.startsWith('code-') && getActiveCodePart() && (
                        <ReadOnlyCodeBlock language={getActiveCodePart()!.language || 'text'} code={getActiveCodePart()!.content} />
                    )}
                </main>
            </div>
        </div>
    );
};

export default CanvasView;