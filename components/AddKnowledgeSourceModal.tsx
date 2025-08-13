import React, { useRef } from 'react';
import type { KnowledgeSource } from '../types';
import { KnowledgeSourceType } from '../types';
import { CloseIcon, GoogleDriveIcon, FileUploadIcon, FolderIcon, GitHubIcon, LinkIcon, YouTubeIcon, TextIcon } from './Icons';

interface AddKnowledgeSourceModalProps {
    onClose: () => void;
    onAddSource: (source: Omit<KnowledgeSource, 'id' | 'addedDate'>) => void;
}

const SourceOption: React.FC<{ icon: React.ReactNode; title: string; description: string; onClick: () => void; }> = ({ icon, title, description, onClick }) => (
    <button onClick={onClick} className="flex flex-col items-center text-center p-4 rounded-lg bg-brand-bg-alt border border-brand-border hover:bg-brand-surface hover:border-brand-primary transition-colors">
        <div className="w-12 h-12 flex items-center justify-center text-brand-primary mb-3">{icon}</div>
        <h4 className="font-semibold text-brand-text">{title}</h4>
        <p className="text-xs text-brand-secondary mt-1">{description}</p>
    </button>
);


const AddKnowledgeSourceModal: React.FC<AddKnowledgeSourceModalProps> = ({ onClose, onAddSource }) => {
    const fileInputRef = useRef<HTMLInputElement>(null);
    const folderInputRef = useRef<HTMLInputElement>(null);

    const handleFileSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const file = event.target.files?.[0];
        if (file) {
            onAddSource({
                type: KnowledgeSourceType.LOCAL_FILE,
                name: file.name,
                content: `Bestand: ${file.name} (${(file.size / 1024).toFixed(2)} KB)`,
                icon: <FileUploadIcon className="w-6 h-6" />
            });
            onClose();
        }
    };
    
    const handleFolderSelect = (event: React.ChangeEvent<HTMLInputElement>) => {
        const files = event.target.files;
        if (files && files.length > 0) {
            // webkitdirectory gives a flat list of files with webkitRelativePath
            const folderName = files[0].webkitRelativePath.split('/')[0];
            onAddSource({
                type: KnowledgeSourceType.LOCAL_FOLDER,
                name: folderName,
                content: `${files.length} bestand(en) in map`,
                icon: <FolderIcon className="w-6 h-6" />
            });
            onClose();
        }
    };

    const handleUrlInput = (type: KnowledgeSourceType, promptText: string, namePrefix: string, icon: React.ReactNode) => {
        const url = prompt(promptText);
        if(url) {
            try {
                const hostname = new URL(url).hostname;
                onAddSource({
                    type,
                    name: `${namePrefix}: ${hostname}`,
                    content: url,
                    icon
                });
                onClose();
            } catch (e) {
                alert("Ongeldige URL ingevoerd.");
            }
        }
    };

    const handleTextInput = () => {
        const text = prompt("Plak hier uw tekstfragment:");
        if(text && text.trim()) {
            onAddSource({
                type: KnowledgeSourceType.TEXT,
                name: "Tekstfragment",
                content: `"${text.substring(0, 50)}..."`,
                icon: <TextIcon className="w-6 h-6" />
            });
            onClose();
        }
    };

    const handleGoogleDrive = () => {
        // This is a placeholder for a real Google Drive integration which would require OAuth2
        alert("Integratie met Google Drive is nog niet geïmplementeerd. Dit is een demonstratie.");
        onAddSource({
            type: KnowledgeSourceType.GOOGLE_DRIVE,
            name: "Google Drive Document",
            content: "Voorbeeld: 'Projectspecificaties.gdoc'",
            icon: <GoogleDriveIcon className="w-6 h-6" />
        });
        onClose();
    };


    return (
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-50 flex items-center justify-center fade-in" onClick={onClose}>
            <input type="file" ref={fileInputRef} onChange={handleFileSelect} className="hidden" />
            <input type="file" ref={folderInputRef} onChange={handleFolderSelect} className="hidden" {...{multiple: true, webkitdirectory: ""}} />
            
            <div className="bg-brand-surface rounded-xl shadow-2xl w-full max-w-4xl border border-brand-border" onClick={e => e.stopPropagation()}>
                <header className="flex items-center justify-between p-6 border-b border-brand-border">
                    <h2 className="text-xl font-bold text-brand-text">Kennisbron Toevoegen</h2>
                    <button onClick={onClose} className="p-2 rounded-full text-brand-secondary hover:bg-brand-bg-alt hover:text-brand-text">
                        <CloseIcon className="w-5 h-5" />
                    </button>
                </header>
                <main className="p-6">
                     <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
                        <SourceOption icon={<FileUploadIcon className="w-8 h-8"/>} title="Bestand" description="Upload een individueel bestand." onClick={() => fileInputRef.current?.click()} />
                        <SourceOption icon={<FolderIcon className="w-8 h-8"/>} title="Map" description="Upload een volledige map." onClick={() => folderInputRef.current?.click()} />
                        <SourceOption icon={<GitHubIcon className="w-8 h-8"/>} title="GitHub Repo" description="Link naar een openbare repository." onClick={() => handleUrlInput(KnowledgeSourceType.GITHUB, "Voer de GitHub repository URL in:", "GitHub Repo", <GitHubIcon className="w-6 h-6"/>)} />
                        <SourceOption icon={<LinkIcon className="w-8 h-8"/>} title="Website" description="Extraheer informatie van een webpagina." onClick={() => handleUrlInput(KnowledgeSourceType.WEBSITE, "Voer de URL van de website in:", "Website", <LinkIcon className="w-6 h-6"/>)} />
                        <SourceOption icon={<YouTubeIcon className="w-8 h-8 text-red-500"/>} title="YouTube" description="Gebruik de transcriptie van een video." onClick={() => handleUrlInput(KnowledgeSourceType.YOUTUBE, "Voer de YouTube video URL in:", "YouTube Video", <YouTubeIcon className="w-6 h-6"/>)} />
                        <SourceOption icon={<GoogleDriveIcon className="w-8 h-8"/>} title="Google Drive" description="Importeer bestanden van uw Drive." onClick={handleGoogleDrive} />
                        <SourceOption icon={<TextIcon className="w-8 h-8"/>} title="Tekst" description="Plak een stuk onbewerkte tekst." onClick={handleTextInput} />
                     </div>
                </main>
            </div>
        </div>
    );
};

export default AddKnowledgeSourceModal;
