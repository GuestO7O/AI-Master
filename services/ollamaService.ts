import type { Message, TextPart, CodePart } from '../types';
import { Role } from '../types';

const mapMessagesToOllama = (messages: Message[], systemInstruction: string) => {
    const ollamaMessages = messages.map(msg => ({
        role: msg.role === Role.MODEL ? 'assistant' : 'user',
        content: msg.parts.filter(p => p.type === 'text' || p.type === 'code').map(p => (p as TextPart | CodePart).content).join('\n'),
    }));
    
    const filteredMessages = ollamaMessages.filter((msg, index) => {
        return !(index === 0 && msg.role === 'assistant');
    });

    return [
        { role: 'system', content: systemInstruction },
        ...filteredMessages,
    ];
};

export async function* sendMessageStreamOllama(
    model: string,
    history: Message[],
    systemInstruction: string
): AsyncGenerator<{ text: string }> {
    const ollamaHistory = mapMessagesToOllama(history, systemInstruction);

    try {
        const response = await fetch('http://localhost:11434/api/chat', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
            },
            body: JSON.stringify({
                model: model,
                messages: ollamaHistory,
                stream: true,
            }),
        });

        if (!response.ok) {
            const errorText = await response.text();
            console.error('Ollama API Error:', errorText);
            throw new Error(`Ollama API request failed: ${response.statusText}.\nIs Ollama running and the model '${model}' downloaded?`);
        }

        const reader = response.body?.getReader();
        if (!reader) {
            throw new Error('Could not get reader from response body');
        }

        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            
            const lines = buffer.split('\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                if (line.trim() === '') continue;
                try {
                    const parsed = JSON.parse(line);
                    if (parsed.message && parsed.message.content) {
                        yield { text: parsed.message.content };
                    }
                    if (parsed.done) {
                        return;
                    }
                } catch (e) {
                    console.error('Error parsing Ollama stream chunk:', e, 'Chunk:', line);
                }
            }
        }
    } catch (error) {
        console.error('Failed to send message to Ollama:', error);
        if (error instanceof TypeError) { // Catches network errors
             throw new Error('Could not connect to Ollama. Is the Ollama server running at http://localhost:11434?');
        }
        throw error;
    }
}