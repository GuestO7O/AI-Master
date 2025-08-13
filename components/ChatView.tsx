import React, { useState, useEffect, useRef, useCallback } from 'react';
import { Role, type Message, type Agent, type MessagePart, type CodePart, type TextPart, type Model, type HandoffPart, type ThinkingPart, type OrchestratePart, type Orchestration, OrchestrationStatus } from '../types';
import { generateImage, sendMessageStreamGemini } from '../services/geminiService';
import { sendMessageStreamOllama } from '../services/ollamaService';
import { SendIcon, MicrophoneIcon, TerminalIcon, PaperclipIcon, ImageIcon, CloseIcon, SparklesIcon, BotIcon } from './Icons';
import MessageBubble from './MessageBubble';
import Terminal, { type TerminalRef } from './Terminal';
import ModelSelector from './ModelSelector';

const parseResponse = (text: string): MessagePart[] => {
    const parts: MessagePart[] = [];
    const blockRegex = /( thinking[\s\S]+?end_thinking|```json\s*\[action:(handoff|orchestrate)\]\n([\s\S]+?)\n```|```([^\n]*)\n([\s\S]+?)\n```)/g;
    let lastIndex = 0;
    let match;

    while ((match = blockRegex.exec(text)) !== null) {
        if (match.index > lastIndex) {
            const content = text.substring(lastIndex, match.index).trim();
            if (content) parts.push({ type: 'text', content });
        }

        const blockContent = match[0];
        const action = match[2];
        const jsonContent = match[3];
        const codeLang = match[4];
        const codeContent = match[5];

        if (blockContent.startsWith(' thinking')) {
            const thinkingContent = blockContent.replace(/^ thinking|end_thinking$/g, '').trim();
            parts.push({ type: 'thinking', content: thinkingContent });
        } else if (action === 'handoff') {
            try {
                const jsonData = JSON.parse(jsonContent);
                parts.push({
                    type: 'handoff',
                    fromAgentId: jsonData.fromAgentId,
                    agentId: jsonData.agentId,
                    prompt: jsonData.prompt,
                } as HandoffPart);
            } catch (e) {
                console.error("Could not parse handoff action:", e);
                parts.push({ type: 'code', content: jsonContent, language: 'json' });
            }
        } else if (action === 'orchestrate') {
            try {
                const jsonData = JSON.parse(jsonContent);
                const initialTasks = jsonData.tasks.map((task: any) => ({
                    ...task,
                    status: OrchestrationStatus.QUEUED,
                    result: '',
                }));
                 parts.push({
                    type: 'orchestrate',
                    orchestration: { ...jsonData, tasks: initialTasks },
                } as OrchestratePart);
            } catch (e) {
                console.error("Could not parse orchestrate action:", e);
                parts.push({ type: 'code', content: jsonContent, language: 'json' });
            }
        } else {
             parts.push({ type: 'code', content: codeContent, language: codeLang || 'plaintext' });
        }
        lastIndex = match.index + blockContent.length;
    }

    if (lastIndex < text.length) {
        const content = text.substring(lastIndex).trim();
        if (content) parts.push({ type: 'text', content });
    }

    if (parts.length === 0 && text.trim().length > 0) {
        return [{ type: 'text', content: text }];
    }

    return parts;
};

interface ChatViewProps {
    agent?: Agent;
    selectedModelId: string;
    models: Model[];
    onSelectModel: (modelId: string) => void;
    onViewArtifact: (code: CodePart[]) => void;
    initialPrompt: string | null;
    onClearInitialPrompt: () => void;
    onAgentHandoff: (agentIdOrName: string, prompt: string) => void;
    onStartOrchestration: (orchestration: Orchestration) => void;
    agents: Agent[];
}

const ChatView: React.FC<ChatViewProps> = ({ agent, selectedModelId, models, onSelectModel, onViewArtifact, initialPrompt, onClearInitialPrompt, onAgentHandoff, onStartOrchestration, agents }) => {
    const [messages, setMessages] = useState<Message[]>([]);
    const [input, setInput] = useState<string>('');
    const [isLoading, setIsLoading] = useState<boolean>(false);
    const [isTerminalVisible, setIsTerminalVisible] = useState<boolean>(false);
    const [isListening, setIsListening] = useState<boolean>(false);
    const [uploadedImage, setUploadedImage] = useState<{ data: string; mimeType: string; name: string; url: string } | null>(null);
    const [openThinkers, setOpenThinkers] = useState<Set<string>>(new Set());

    const messagesEndRef = useRef<HTMLDivElement>(null);
    const terminalRef = useRef<TerminalRef>(null);
    const recognitionRef = useRef<any>(null);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleToggleThinker = useCallback((messageId: string) => {
        setOpenThinkers(prev => {
            const newSet = new Set(prev);
            if (newSet.has(messageId)) {
                newSet.delete(messageId);
            } else {
                newSet.add(messageId);
            }
            return newSet;
        });
    }, []);

    useEffect(() => {
        if (initialPrompt) {
            setInput(initialPrompt);
            onClearInitialPrompt();
        }
    }, [initialPrompt, onClearInitialPrompt]);
    
    useEffect(() => {
        if (!('webkitSpeechRecognition' in window)) return;
        const recognition = new (window as any).webkitSpeechRecognition();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'nl-NL';
        recognition.onresult = (event: any) => {
            let finalTranscript = '';
            for (let i = event.resultIndex; i < event.results.length; ++i) {
                if (event.results[i].isFinal) finalTranscript += event.results[i][0].transcript;
            }
            if(finalTranscript) setInput(prev => prev + finalTranscript);
        };
        recognitionRef.current = recognition;
    }, []);
    
    useEffect(() => {
        if (!agent) return;
        try {
            const savedMessages = localStorage.getItem(`chatHistory_${agent.id}`);
            if (savedMessages) setMessages(JSON.parse(savedMessages));
            else setMessages([{ id: 'init', role: Role.MODEL, parts: [{ type: 'text', content: `Hallo! Ik ben ${agent.name}. Hoe kan ik je vandaag helpen?` }], agentId: agent.id }]);
        } catch (error) { console.error("Kon chatgeschiedenis niet laden:", error); }
        if (!initialPrompt) setInput('');
        setUploadedImage(null);
    }, [agent, initialPrompt]);
    
    useEffect(() => {
        if (!agent || messages.length === 0) return;
        try {
            // Only save non-empty and non-initial history
            if (messages.length > 1 || messages[0]?.id !== 'init') {
                 localStorage.setItem(`chatHistory_${agent.id}`, JSON.stringify(messages));
            }
        } catch (error) { console.error("Kon chatgeschiedenis niet opslaan:", error); }
    }, [messages, agent]);

    useEffect(() => {
        messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
    }, [messages, isTerminalVisible]);
    
    const handleRunInTerminal = useCallback((code: string, language?: string) => {
        setIsTerminalVisible(true);
        setTimeout(() => terminalRef.current?.runScript(code, language), 100);
    }, []);

    const handleViewArtifactCallback = useCallback((code: CodePart[]) => {
        onViewArtifact(code);
    }, [onViewArtifact]);

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file && file.type.startsWith('image/')) {
            const reader = new FileReader();
            reader.onload = (e) => {
                const dataUrl = e.target?.result as string;
                setUploadedImage({ data: dataUrl.split(',')[1], mimeType: file.type, name: file.name, url: dataUrl });
            };
            reader.readAsDataURL(file);
        }
        if (event.target) event.target.value = '';
    };

    const handleImageGeneration = async (prompt: string) => {
        if (!prompt.trim() || !agent) return;
        setIsLoading(true);
        const userMessage: Message = { id: Date.now().toString(), role: Role.USER, parts: [{ type: 'text', content: prompt }], agentId: agent.id };
        const modelMessageId = (Date.now() + 1).toString();
        const modelPlaceholder: Message = { id: modelMessageId, role: Role.MODEL, parts: [], isResolving: true, agentId: agent.id };
        setMessages(prev => [...prev.filter(m => m.id !== 'init'), userMessage, modelPlaceholder]);
        setInput('');

        try {
            const imageUrl = await generateImage(prompt);
            setMessages(prev => prev.map(msg => msg.id === modelMessageId ? { ...msg, isResolving: false, parts: [{ type: 'image', url: imageUrl, alt: prompt }] } : msg));
        } catch (error) {
            const errorMessage = error instanceof Error ? error.message : "Er is een fout opgetreden.";
            setMessages(prev => prev.map(msg => msg.id === modelMessageId ? { ...msg, parts: [{ type: 'text', content: errorMessage }], isResolving: false } : msg));
        } finally {
            setIsLoading(false);
        }
    };

    const handleSendMessage = useCallback(async (messageText: string) => {
        if ((!messageText.trim() && !uploadedImage) || !agent) return;

        if (agent.id === 'image-gen') { await handleImageGeneration(messageText); return; }

        setIsLoading(true);
        const userParts: MessagePart[] = uploadedImage ? [{ type: 'image', url: uploadedImage.url, alt: uploadedImage.name }] : [];
        if (messageText.trim()) userParts.push({ type: 'text', content: messageText });

        const userMessage: Message = { id: Date.now().toString(), role: Role.USER, parts: userParts, agentId: agent.id };
        const historyWithoutInit = messages.filter(m => m.id !== 'init');
        const historyForApi = [...historyWithoutInit, userMessage];
        
        const modelMessageId = (Date.now() + 1).toString();
        const modelPlaceholder: Message = { id: modelMessageId, role: Role.MODEL, parts: [], isResolving: true, agentId: agent.id };
        
        setMessages([...historyWithoutInit, userMessage, modelPlaceholder]);
        setInput('');
        setUploadedImage(null);

        const selectedModel = models.find(m => m.id === selectedModelId)!;
        const systemInstruction = agent.systemInstruction;

        try {
            const useSearch = agent.tools?.webSearch === true;
            const stream = selectedModel.provider === 'ollama'
                ? sendMessageStreamOllama(selectedModel.id, historyForApi, systemInstruction)
                : sendMessageStreamGemini(historyForApi, systemInstruction, uploadedImage, useSearch);
            
            let streamedText = '';
            let groundingMetadata: any = null;

            for await (const chunk of stream) {
                if (chunk.text) {
                    streamedText += chunk.text;
                    // Add a temporary ellipsis to indicate streaming
                    const tempParts = parseResponse(streamedText + "...");
                    setMessages(prev => prev.map(msg => msg.id === modelMessageId ? { ...msg, parts: tempParts, isResolving: true } : msg));
                }
                if ('groundingMetadata' in chunk && chunk.groundingMetadata) groundingMetadata = chunk.groundingMetadata;
            }

            const finalParts = parseResponse(streamedText);
            if (groundingMetadata?.groundingChunks?.length > 0) {
                const webResults = groundingMetadata.groundingChunks.map((c: any) => c.web).filter((w: any) => w?.uri && w.title);
                if (webResults.length > 0) finalParts.push({ type: 'searchResults', results: webResults });
            }

            setMessages(prev => prev.map(msg => msg.id === modelMessageId ? { ...msg, parts: finalParts, isResolving: false } : msg));
        } catch (error) {
            console.error(error);
            const errorMessage = error instanceof Error ? error.message : "Er is een onbekende fout opgetreden.";
            setMessages(prev => prev.map(msg => msg.id === modelMessageId ? { ...msg, parts: [{ type: 'text', content: errorMessage }], isResolving: false } : msg));
        } finally {
            setIsLoading(false);
        }
    }, [agent, messages, selectedModelId, uploadedImage, models, onAgentHandoff, onStartOrchestration, agents]);
    
    const submitMessage = () => { if ((input.trim().length > 0 || uploadedImage) && !isLoading) handleSendMessage(input); };
    
    const toggleListening = () => {
        if (isListening) { recognitionRef.current?.stop(); setIsListening(false); }
        else { recognitionRef.current?.start(); setIsListening(true); }
    };

    const selectedModel = models.find(m => m.id === selectedModelId);
    if (!agent || !selectedModel) {
        return (
            <div className="flex-1 flex flex-col items-center justify-center text-center p-8">
                <BotIcon className="w-24 h-24 text-brand-border" />
                <h1 className="text-2xl font-bold mt-6 text-brand-text">Welkom bij AI Agent Master</h1>
                <p className="mt-2 max-w-md text-brand-secondary">
                    Selecteer een agent uit de Agenten-marketplace om een gesprek te starten, of creëer je eigen gespecialiseerde AI-assistent.
                </p>
            </div>
        );
    }
    
    const isOllama = selectedModel.provider === 'ollama';

    return (
        <div className="flex flex-col h-full overflow-hidden">
             <header className="flex items-center justify-between p-4 border-b border-brand-border h-16 shrink-0">
                <div className="flex items-center gap-3">
                    {agent.icon}
                    <h1 className="text-xl font-semibold text-brand-text">{agent.name}</h1>
                </div>
                <div className="flex items-center gap-4">
                    <ModelSelector models={models} selectedModelId={selectedModelId} onSelectModel={onSelectModel} />
                    <div className="w-9 h-9 rounded-full bg-brand-primary flex items-center justify-center text-white font-bold text-lg">A</div>
                </div>
            </header>
            <div className="flex-1 overflow-y-auto p-6 space-y-6">
                {messages.map((msg) => (
                    <MessageBubble 
                        key={msg.id} 
                        message={msg} 
                        onFollowUp={handleSendMessage} 
                        onRunInTerminal={handleRunInTerminal} 
                        onViewArtifact={handleViewArtifactCallback} 
                        onAgentHandoff={onAgentHandoff} 
                        onStartOrchestration={onStartOrchestration} 
                        agents={agents} 
                        isThinkerOpen={openThinkers.has(msg.id)}
                        onToggleThinker={() => handleToggleThinker(msg.id)}
                    />
                ))}
                <div ref={messagesEndRef} />
            </div>

            {isTerminalVisible && <div className="h-1/3 max-h-96 flex-shrink-0"><Terminal ref={terminalRef} onClose={() => setIsTerminalVisible(false)} /></div>}

            <div className="p-4 bg-brand-surface border-t border-brand-border flex-shrink-0">
                {uploadedImage && <div className="mb-2 p-2 bg-brand-bg rounded-lg flex items-center justify-between animate-in fade-in duration-300">
                    <div className="flex items-center gap-2 text-sm"><ImageIcon className="w-5 h-5 text-brand-secondary" /><span className="text-brand-text truncate max-w-xs">{uploadedImage.name}</span></div>
                    <button onClick={() => setUploadedImage(null)} className="p-1 text-brand-secondary hover:text-brand-text rounded-full hover:bg-brand-border"><CloseIcon className="w-4 h-4" /></button>
                </div>}
                <div className="relative">
                    <input type="file" ref={fileInputRef} onChange={handleFileSelect} accept="image/*" className="hidden" />
                    <textarea value={input} onChange={(e) => setInput(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); submitMessage(); }}}
                        placeholder={agent.id === 'image-gen' ? "Beschrijf de afbeelding die je wilt maken..." : "Stel een vraag of geef een commando..."}
                        className="w-full bg-brand-bg-alt border border-brand-border rounded-xl p-3 pr-40 text-brand-text placeholder-brand-secondary focus:ring-2 focus:ring-brand-accent focus:outline-none resize-none transition-colors"
                        rows={1} disabled={isLoading} />
                    <div className="absolute right-2 top-1/2 -translate-y-1/2 flex items-center gap-1">
                        <button onClick={() => fileInputRef.current?.click()} className="p-2 rounded-lg text-brand-secondary hover:text-brand-primary disabled:opacity-50" title={isOllama ? "Beeld-upload wordt niet ondersteund" : "Afbeelding bijvoegen"} disabled={isLoading || isOllama || agent.id === 'image-gen'}><PaperclipIcon className="w-5 h-5" /></button>
                        <button onClick={toggleListening} className={`p-2 rounded-lg ${isListening ? 'text-red-400 bg-red-500/10 animate-pulse' : 'text-brand-secondary hover:text-brand-primary'}`} title={isListening ? "Stop met luisteren" : "Spraakinvoer"} disabled={isLoading}><MicrophoneIcon className="w-5 h-5" /></button>
                        <button onClick={submitMessage} disabled={isLoading || (!input.trim() && !uploadedImage)} className="bg-brand-primary text-white rounded-lg px-4 py-2.5 flex items-center gap-2 text-sm font-semibold disabled:bg-brand-secondary disabled:cursor-not-allowed hover:bg-brand-accent transition-all"><SendIcon className="w-4 h-4" /></button>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default ChatView;