import React from 'react';

interface SettingsViewProps {
  onClearHistory: () => void;
}

const SettingsCard: React.FC<{ title: string; description: string; children: React.ReactNode }> = ({ title, description, children }) => (
    <div className="bg-brand-surface border border-brand-border rounded-xl">
        <div className="p-6">
            <h3 className="text-lg font-semibold text-brand-text">{title}</h3>
            <p className="text-sm text-brand-secondary mt-1">{description}</p>
        </div>
        <div className="bg-brand-bg-alt/50 px-6 py-4 rounded-b-xl border-t border-brand-border">
            {children}
        </div>
    </div>
);

const SettingsView: React.FC<SettingsViewProps> = ({ onClearHistory }) => {
  return (
    <div className="flex-1 overflow-y-auto p-8 bg-brand-bg-alt">
      <div className="max-w-4xl mx-auto space-y-8">
        <SettingsCard
            title="Gegevensbeheer"
            description="Beheer uw opgeslagen gegevens, zoals chatgeschiedenis."
        >
            <div className="flex items-center justify-between">
                <div>
                    <h4 className="text-brand-text font-medium">Chatgeschiedenis Wissen</h4>
                    <p className="text-xs text-brand-secondary mt-1">Dit verwijdert permanent alle opgeslagen gesprekken met alle agenten.</p>
                </div>
                <button
                    onClick={onClearHistory}
                    className="bg-red-600/20 text-red-400 border border-red-500/50 px-4 py-2 rounded-md text-sm font-semibold hover:bg-red-600/40 hover:text-red-300 transition-colors"
                >
                    Alles Wissen
                </button>
            </div>
        </SettingsCard>
        
        <SettingsCard
            title="Over"
            description="Informatie over deze applicatie."
        >
            <div className="text-brand-secondary text-sm">
                <p><span className="font-semibold text-brand-text">AI Agent Master</span> - Versie 2.0</p>
                <p className="mt-2">Gemaakt door <span className="font-semibold text-brand-primary">JwP</span>.</p>
                <p>Een platform voor het bouwen, beheren en interacteren met gespecialiseerde AI-assistenten.</p>
            </div>
        </SettingsCard>

      </div>
    </div>
  );
};

export default SettingsView;
