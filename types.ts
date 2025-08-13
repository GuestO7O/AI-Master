import type { Chat } from "@google/genai";
import React from "react";

export type View = 'dashboard' | 'chat' | 'agents' | 'projects' | 'projectDetail' | 'reports' | 'settings' | 'orchestration';

export enum Role {
  USER = "user",
  MODEL = "model",
  SYSTEM = "system",
}

export interface TextPart {
  type: 'text';
  content: string;
}

export interface CodePart {
  type: 'code';
  content: string;
  language?: string;
}

export interface ImagePart {
  type: 'image';
  url: string;
  alt: string;
}

export interface SearchResultItem {
  uri: string;
  title: string;
}

export interface SearchResultsPart {
  type: 'searchResults';
  results: SearchResultItem[];
}

export interface HandoffPart {
  type: 'handoff';
  agentId: string; // toAgentId
  prompt: string;
  fromAgentId?: string; // The delegating agent
}

export interface ThinkingPart {
  type: 'thinking';
  content: string;
}

export interface OrchestratePart {
    type: 'orchestrate';
    orchestration: Orchestration;
}

export type MessagePart = TextPart | CodePart | ImagePart | SearchResultsPart | HandoffPart | ThinkingPart | OrchestratePart;

export interface Message {
  id: string;
  role: Role;
  parts: MessagePart[];
  isResolving?: boolean;
  agentId?: string;
}

export interface ChatSession {
  geminiChat: Chat;
  history: Message[];
}

export enum TerminalLineType {
    INPUT = 'input',
    OUTPUT = 'output',
    ERROR = 'error',
    SYSTEM = 'system',
}

export interface TerminalLine {
    id: number;
    type: TerminalLineType;
    text: string;
}

export interface Agent {
  id: string;
  name: string;
  description: string;
  systemInstruction: string;
  icon: React.ReactElement<{ className?: string }>;
  iconId: string;
  isCustom?: boolean;
  tools?: {
    webSearch?: boolean;
  };
  capabilities: {
    codeExecution: boolean;
    fileSystemAccess: boolean;
    humanHandoff: boolean;
  };
}

export enum KnowledgeSourceType {
    GOOGLE_DRIVE = 'google_drive',
    LOCAL_FILE = 'local_file',
    LOCAL_FOLDER = 'local_folder',
    GITHUB = 'github',
    WEBSITE = 'website',
    YOUTUBE = 'youtube',
    TEXT = 'text',
}

export interface KnowledgeSource {
  id: string;
  type: KnowledgeSourceType;
  name:string;
  content: string; // URL, file name, or text snippet
  addedDate: string;
  icon: React.ReactNode;
}

export enum TaskPriority {
    LOW = 'Low',
    MEDIUM = 'Medium',
    HIGH = 'High',
    CRITICAL = 'Critical',
}

export enum TaskStatus {
    TODO = 'Te doen',
    IN_PROGRESS = 'In uitvoering',
    DONE = 'Voltooid',
    ON_HOLD = 'Gepauzeerd',
}

export interface Task {
  id: string;
  name: string;
  priority: TaskPriority;
  status: TaskStatus;
  creationDate: string;
  assigneeId?: string;
  startedAt?: string;
  completedAt?: string;
  category?: string;
}

export interface Project {
  id: string;
  name: string;
  description: string;
  status: 'In uitvoering' | 'Voltooid' | 'Gepauzeerd';
  techStack: string[];
  lastUpdated: string;
  creationDate: string;
  knowledgeSources: KnowledgeSource[];
  tasks: Task[];
  userId: string;
}

export interface Model {
  id: string;
  name: string;
  provider: 'gemini' | 'ollama';
  description?: string;
}

export interface User {
  id: string;
  name: string;
  initials: string;
}

export enum OrchestrationStatus {
    QUEUED = 'In de wachtrij',
    IN_PROGRESS = 'Bezig...',
    COMPLETED = 'Voltooid',
    FAILED = 'Mislukt',
}

export interface OrchestrationTask {
    id: string;
    name: string;
    prompt: string;
    agentId: string;
    status: OrchestrationStatus;
    result: string; // Live-streamed result from the agent
}

export interface Orchestration {
    projectName: string;
    tasks: OrchestrationTask[];
}