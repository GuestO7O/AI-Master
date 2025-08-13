import { GoogleGenAI, type Content, type GenerateContentParameters, Type } from "@google/genai";
import type { Message, TextPart, CodePart, OrchestrationTask } from '../types';
import { Role, TaskPriority } from '../types';

if (!process.env.API_KEY) {
  throw new Error("API_KEY environment variable not set");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const mapMessagesToGemini = (messages: Message[]): Content[] => {
    return messages
        .filter((msg, index) => {
             // Filter out the initial greeting
            if (msg.role === Role.MODEL && index === 0) {
                return false;
            }
            return true;
        })
        .map(msg => ({
            role: msg.role,
            parts: msg.parts
                .filter(p => p.type === 'text' || p.type === 'code')
                .map(p => ({ text: (p as TextPart | CodePart).content }))
        }));
};

export async function generateProjectFromPrompt(prompt: string): Promise<any> {
    const agentIds = 'general, frontend, web-page-builder, python, db-guru, devops-dynamo, api-architect, cyber-sentinel, ui-ux-visionary, qa-automaton, docu-scribe';
    
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `You are a project planning AI. Based on the user's request, create a structured project plan.
            User Request: "${prompt}"
            
            Your response must be a JSON object that adheres to the provided schema.
            - For 'techStack', list the key technologies.
            - For 'tasks', create a list of actionable steps.
            - For 'assigneeId' in each task, choose the most appropriate agent ID from this list: ${agentIds}. If no specific agent fits, use 'general'.
            - For 'category', infer one from: frontend, backend, devops, scripting, security, database, design, testing, documentation.
            `,
            config: {
                responseMimeType: "application/json",
                responseSchema: {
                    type: Type.OBJECT,
                    properties: {
                        name: { type: Type.STRING, description: 'A short, descriptive name for the project.' },
                        description: { type: Type.STRING, description: 'A one-sentence summary of the project.' },
                        techStack: { type: Type.ARRAY, items: { type: Type.STRING }, description: 'A list of relevant technologies.' },
                        tasks: {
                            type: Type.ARRAY,
                            description: 'A list of initial tasks to complete the project.',
                            items: {
                                type: Type.OBJECT,
                                properties: {
                                    name: { type: Type.STRING, description: 'The name of the task.' },
                                    priority: { type: Type.STRING, enum: Object.values(TaskPriority), description: 'The priority of the task.' },
                                    assigneeId: { type: Type.STRING, description: `The ID of the agent best suited for this task. Choose from: ${agentIds}` },
                                    category: { type: Type.STRING, description: 'An inferred category for the task.' },
                                },
                                required: ['name', 'priority'],
                            },
                        },
                    },
                    required: ['name', 'description', 'techStack', 'tasks'],
                }
            }
        });

        const jsonStr = response.text.trim();
        return JSON.parse(jsonStr);
    } catch (error) {
        console.error("Gemini Project Generation Error:", error);
        throw new Error("Kon het project niet genereren vanuit de prompt.");
    }
}

export async function generateReportSummary(stats: object): Promise<string> {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `You are a project management analyst AI. The following JSON object contains performance statistics for a set of projects.
            
            Stats:
            ${JSON.stringify(stats, null, 2)}
            
            Based on these stats, generate a concise and insightful summary in Dutch. Use Markdown for formatting.
            - Start with a brief, high-level overview.
            - Highlight key achievements (e.g., fastest agent, most productive).
            - Identify potential bottlenecks or areas for improvement (e.g., an agent that is slow, a high number of paused projects).
            - Conclude with a positive and encouraging sentence.`,
        });

        return response.text;
    } catch (error) {
        console.error("Gemini Report Generation Error:", error);
        return "Fout bij het genereren van de samenvatting.";
    }
}


export async function generateImage(prompt: string): Promise<string> {
    try {
        const response = await ai.models.generateImages({
            model: 'imagen-3.0-generate-002',
            prompt: prompt,
            config: {
                numberOfImages: 1,
                outputMimeType: 'image/jpeg',
                aspectRatio: '1:1',
            },
        });
        
        const base64ImageBytes: string = response.generatedImages[0].image.imageBytes;
        return `data:image/jpeg;base64,${base64ImageBytes}`;
    } catch (error) {
        console.error("Gemini Image Generation Error:", error);
        throw new Error("Kon afbeelding niet genereren. Controleer de prompt en je API-sleutel.");
    }
}


export async function* sendMessageStreamGemini(
    history: Message[],
    systemInstruction: string,
    image?: { data: string; mimeType: string } | null,
    useSearch?: boolean,
): AsyncGenerator<{ text?: string, groundingMetadata?: any }> {
    
    const userPrompt = (history[history.length - 1].parts[0] as TextPart).content;
    const model = 'gemini-2.5-flash';

    let request: GenerateContentParameters = {
        model: model,
        config: {
            systemInstruction: systemInstruction,
        },
        contents: []
    };

    if (image) {
        const imagePart = { inlineData: { data: image.data, mimeType: image.mimeType } };
        const textPart = { text: userPrompt };
        const historyContents = mapMessagesToGemini(history.slice(0, -1));
        const lastMessageContent = { role: 'user', parts: [imagePart, textPart] };
        request.contents = [...historyContents, lastMessageContent];
    } else {
        request.contents = mapMessagesToGemini(history);
    }

    if (useSearch) {
        request.config = { ...request.config, tools: [{googleSearch: {}}] };
    }
    
    try {
        const responseStream = await ai.models.generateContentStream(request);
        let finalGroundingMetadata: any = null;

        for await (const chunk of responseStream) {
            if (chunk.text) {
                yield { text: chunk.text };
            }
            const groundingMetadata = chunk.candidates?.[0]?.groundingMetadata;
            if (groundingMetadata) {
                finalGroundingMetadata = groundingMetadata;
            }
        }
        
        if (finalGroundingMetadata && finalGroundingMetadata.groundingChunks?.length > 0) {
             yield { groundingMetadata: finalGroundingMetadata };
        }

    } catch(error) {
        console.error("Gemini API Error:", error);
        throw new Error("Kon geen antwoord van Gemini krijgen. Controleer je API-sleutel en netwerk.");
    }
}

export async function* executeAgentTask(
    systemInstruction: string,
    prompt: string,
): AsyncGenerator<{ text?: string }> {
    const model = 'gemini-2.5-flash';

    const request: GenerateContentParameters = {
        model: model,
        config: {
            systemInstruction: systemInstruction,
        },
        contents: [{ role: 'user', parts: [{ text: prompt }] }],
    };

    try {
        const responseStream = await ai.models.generateContentStream(request);

        for await (const chunk of responseStream) {
            if (chunk.text) {
                yield { text: chunk.text };
            }
        }
    } catch(error) {
        console.error("Gemini Agent Task Execution Error:", error);
        throw new Error("Kon de agent taak niet uitvoeren via Gemini.");
    }
}

export async function runDebugProcess(tasks: OrchestrationTask[]): Promise<string> {
    const allCode = tasks.map(task => `
--- START OF TASK: ${task.name} (Agent: ${task.agentId}) ---
${task.result}
--- END OF TASK: ${task.name} ---
`).join('\n\n');

    const prompt = `You are an expert debugger AI. The following code parts were generated by different AI agents for a single project. The code may contain syntax errors, integration issues, or might be incomplete. Your task is to analyze all the code, fix all errors, and return a *single, complete, and runnable HTML file* that correctly combines all functionality.

**Requirements:**
1.  **Combine and Fix:** Merge HTML, CSS, and JavaScript into one valid HTML file.
2.  **Ensure Correctness:** Fix syntax errors, broken logic, and integration problems between parts.
3.  **Single File Output:** Your entire response must be a single HTML code block. Do not add any explanation or text outside the code block.
4.  **Completeness:** The final code must be fully functional and ready to be displayed. Add TailwindCSS via CDN if necessary.

**Aggregated Code from Project:**
${allCode}
`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });

        const text = response.text.trim();
        // Look for a code block, but also handle cases where the AI just returns raw HTML.
        const codeMatch = text.match(/```(?:html)?\n([\s\S]+?)```/);
        
        if (codeMatch) {
            return codeMatch[1];
        }
        // If no markdown block, assume the whole response is the HTML code.
        return text;

    } catch (error) {
        console.error("Gemini Debug Process Error:", error);
        throw new Error("Kon het debug-proces niet uitvoeren.");
    }
}