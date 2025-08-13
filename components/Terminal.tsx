import React, { useState, useRef, useEffect, useImperativeHandle, forwardRef } from 'react';
import type { TerminalLine } from '../types';
import { TerminalLineType } from '../types';
import { CloseIcon } from './Icons';

interface TerminalProps {
    onClose: () => void;
}

export interface TerminalRef {
    runScript: (script: string, language?: string) => void;
    focusInput: () => void;
}

const Terminal = forwardRef<TerminalRef, TerminalProps>(({ onClose }, ref) => {
    const [lines, setLines] = useState<TerminalLine[]>([
        { id: 0, type: TerminalLineType.SYSTEM, text: 'Gesimuleerde terminal gereed. Typ "help" voor commando\'s.' }
    ]);
    const [command, setCommand] = useState('');
    const [history, setHistory] = useState<string[]>([]);
    const [historyIndex, setHistoryIndex] = useState(-1);
    const [cwd, setCwd] = useState<string>('/');
    const [filesystem, setFilesystem] = useState<any>({ '/': { type: 'dir', content: {} } });
    const inputRef = useRef<HTMLInputElement>(null);
    const endRef = useRef<HTMLDivElement>(null);

    const scrollToBottom = () => {
        endRef.current?.scrollIntoView();
    };

    useEffect(scrollToBottom, [lines]);

    useImperativeHandle(ref, () => ({
        runScript: (script, language) => handleRunScript(script, language),
        focusInput: () => inputRef.current?.focus(),
    }));

    const addLine = (type: TerminalLineType, text: string) => {
        setLines(prev => [...prev, { id: prev.length, type, text }]);
    };
    
    const resolvePath = (path: string) => {
        if (path.startsWith('/')) return path;
        const parts = (cwd + (cwd.endsWith('/') ? '' : '/') + path).split('/').filter(p => p);
        const resolved: string[] = [];
        for (const part of parts) {
            if (part === '..') {
                resolved.pop();
            } else if (part !== '.') {
                resolved.push(part);
            }
        }
        return '/' + resolved.join('/');
    }
    
    const getPathTarget = (path: string) => {
        const parts = path.split('/').filter(p => p);
        let current = filesystem['/'];
        for (const part of parts) {
            if (current && current.type === 'dir' && current.content[part]) {
                current = current.content[part];
            } else {
                return null;
            }
        }
        return current;
    }

    const executeShellCommand = (cmd: string) => {
        const [commandName, ...args] = cmd.trim().split(' ');
        
        switch (commandName) {
            case 'ls':
                const targetPath = args[0] ? resolvePath(args[0]) : cwd;
                const target = getPathTarget(targetPath);
                if (target && target.type === 'dir') {
                    addLine(TerminalLineType.OUTPUT, Object.keys(target.content).join('  '));
                } else {
                    addLine(TerminalLineType.ERROR, `ls: geen toegang tot '${args[0] || '.'}': Bestand of map niet gevonden`);
                }
                break;
            case 'pwd':
                addLine(TerminalLineType.OUTPUT, cwd);
                break;
            case 'cd':
                const newPath = resolvePath(args[0] || '/');
                if (getPathTarget(newPath)?.type === 'dir') {
                    setCwd(newPath);
                } else {
                    addLine(TerminalLineType.ERROR, `cd: bestand of map niet gevonden: ${args[0]}`);
                }
                break;
            case 'mkdir':
                const dirPath = resolvePath(args[0]);
                const parentPath = dirPath.substring(0, dirPath.lastIndexOf('/')) || '/';
                const dirName = dirPath.substring(dirPath.lastIndexOf('/') + 1);
                const parent = getPathTarget(parentPath);
                if (parent && parent.type === 'dir' && dirName) {
                    parent.content[dirName] = { type: 'dir', content: {} };
                    setFilesystem({...filesystem});
                } else {
                    addLine(TerminalLineType.ERROR, `mkdir: kan map niet aanmaken '${args[0]}': Bestand of map niet gevonden`);
                }
                break;
            case 'echo':
                const contentMatch = cmd.match(/echo "(.*?)"/);
                const fileMatch = cmd.match(/> (.*)/);
                if(contentMatch && fileMatch) {
                    const filePath = resolvePath(fileMatch[1]);
                    const parentPath = filePath.substring(0, filePath.lastIndexOf('/')) || '/';
                    const fileName = filePath.substring(filePath.lastIndexOf('/') + 1);
                    const parent = getPathTarget(parentPath);
                     if (parent && parent.type === 'dir' && fileName) {
                        parent.content[fileName] = { type: 'file', content: contentMatch[1] };
                        setFilesystem({...filesystem});
                    } else {
                        addLine(TerminalLineType.ERROR, `echo: kan bestand niet aanmaken '${fileMatch[1]}'`);
                    }
                }
                break;
             case 'cat':
                const catPath = resolvePath(args[0]);
                const fileToRead = getPathTarget(catPath);
                if(fileToRead && fileToRead.type === 'file') {
                    addLine(TerminalLineType.OUTPUT, fileToRead.content);
                } else {
                    addLine(TerminalLineType.ERROR, `cat: ${args[0]}: Bestand of map niet gevonden`);
                }
                break;
            default:
                if(cmd.trim()) addLine(TerminalLineType.ERROR, `commando niet gevonden: ${commandName}`);
        }
    };


    const handleRunScript = (script: string, language: string = 'bash') => {
        addLine(TerminalLineType.SYSTEM, `Bezig met uitvoeren van ${language} script...`);
        const scriptLines = script.split('\n');
        
        switch (language.toLowerCase()) {
            case 'bash':
            case 'sh':
            case 'shell':
                scriptLines.forEach(line => executeShellCommand(line));
                break;
            case 'javascript':
            case 'js':
                const jsLogs = script.matchAll(/console\.log\((`|'|")(.*?)(`|'|")\)/g);
                for (const match of jsLogs) {
                    addLine(TerminalLineType.OUTPUT, match[2]);
                }
                break;
            case 'python':
            case 'py':
                const pyPrints = script.matchAll(/print\((`|'|")(.*?)(`|'|")\)/g);
                for (const match of pyPrints) {
                    addLine(TerminalLineType.OUTPUT, match[2]);
                }
                break;
            default:
                 addLine(TerminalLineType.OUTPUT, `Gesimuleerde uitvoering van ${language} script voltooid.`);

        }
        addLine(TerminalLineType.SYSTEM, 'Uitvoering voltooid.');
    };

    const processCommand = (cmd: string) => {
        addLine(TerminalLineType.INPUT, `${cwd === '/' ? '' : cwd}$ ${cmd}`);
        
        switch (cmd.toLowerCase()) {
            case 'help':
                addLine(TerminalLineType.OUTPUT, 'Beschikbare commando\'s: help, clear, date, ls, pwd, cd, mkdir, cat');
                break;
            case 'clear':
                setLines([]);
                break;
            case 'date':
                addLine(TerminalLineType.OUTPUT, new Date().toString());
                break;
            default:
                executeShellCommand(cmd);
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
        if (e.key === 'Enter' && command) {
            processCommand(command);
            if (command) setHistory(prev => [command, ...prev].slice(0, 50));
            setCommand('');
            setHistoryIndex(-1);
        } else if (e.key === 'ArrowUp') {
            e.preventDefault();
            if (historyIndex < history.length - 1) {
                const newIndex = historyIndex + 1;
                setHistoryIndex(newIndex);
                setCommand(history[newIndex]);
            }
        } else if (e.key === 'ArrowDown') {
            e.preventDefault();
            if (historyIndex > 0) {
                const newIndex = historyIndex - 1;
                setHistoryIndex(newIndex);
                setCommand(history[newIndex]);
            } else if (historyIndex === 0) {
                setHistoryIndex(-1);
                setCommand('');
            }
        }
    };

    return (
        <div className="bg-[#020617] text-white font-mono text-sm flex flex-col h-full border-t-2 border-brand-accent">
            <header className="bg-brand-surface p-2 flex items-center justify-between flex-shrink-0">
                <h3 className="font-semibold px-2">Gesimuleerde Terminal</h3>
                <button onClick={onClose} className="text-brand-secondary hover:text-brand-text p-1 rounded-md hover:bg-brand-bg">
                    <CloseIcon className="w-5 h-5" />
                </button>
            </header>
            <div className="flex-1 p-4 overflow-y-auto" onClick={() => inputRef.current?.focus()}>
                {lines.map(line => (
                    <div key={line.id} className={'whitespace-pre-wrap ' + 
                        (line.type === TerminalLineType.ERROR ? 'text-red-400' :
                        line.type === TerminalLineType.INPUT ? 'text-blue-400' :
                        line.type === TerminalLineType.SYSTEM ? 'text-cyan-400' :
                        'text-gray-200')
                    }>
                        {line.text}
                    </div>
                ))}
                <div ref={endRef} />
            </div>
            <div className="p-2 flex gap-2 border-t border-brand-border/50">
                <span className="text-cyan-400">~{cwd !== '/' ? cwd : ''}$</span>
                <input
                    ref={inputRef}
                    type="text"
                    value={command}
                    onChange={(e) => setCommand(e.target.value)}
                    onKeyDown={handleKeyDown}
                    className="flex-1 bg-transparent outline-none"
                    autoFocus
                />
            </div>
        </div>
    );
});

export default Terminal;