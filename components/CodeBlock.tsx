import React, { useState } from 'react';
import { CopyIcon, CheckIcon, TerminalIcon } from './Icons';

interface CodeBlockProps {
    language: string;
    code: string;
    onRunInTerminal?: (code: string, language: string) => void;
}

const CodeBlock: React.FC<CodeBlockProps> = ({ language, code, onRunInTerminal }) => {
    const [copied, setCopied] = useState(false);
    const isRunnable = onRunInTerminal && ['bash', 'sh', 'shell', 'javascript', 'js', 'python', 'py'].includes(language);

    const handleCopy = () => {
        navigator.clipboard.writeText(code).then(() => {
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        });
    };

    return (
        <div className="bg-brand-bg-alt rounded-xl my-4 overflow-hidden border border-brand-border/50 shadow-lg">
            <div className="flex justify-between items-center px-4 py-2 bg-black/20 border-b border-brand-border/50">
                <span className="text-xs font-mono text-brand-secondary">{language}</span>
                <div className="flex items-center gap-4">
                    {isRunnable && (
                         <button
                            onClick={() => onRunInTerminal(code, language)}
                            className="flex items-center gap-1.5 text-xs text-brand-secondary hover:text-brand-text transition-colors"
                        >
                            <TerminalIcon className="w-4 h-4" />
                            Run in Terminal
                        </button>
                    )}
                    <button
                        onClick={handleCopy}
                        className="flex items-center gap-1.5 text-xs text-brand-secondary hover:text-brand-text transition-colors"
                    >
                        {copied ? (
                            <>
                                <CheckIcon className="w-4 h-4 text-green-400" />
                                Gekopieerd!
                            </>
                        ) : (
                            <>
                                <CopyIcon className="w-4 h-4" />
                                Kopieer code
                            </>
                        )}
                    </button>
                </div>
            </div>
            <pre className="p-4 text-sm overflow-x-auto text-brand-text scrollbar-hide">
                <code className={`language-${language}`}>{code}</code>
            </pre>
        </div>
    );
};

export default CodeBlock;