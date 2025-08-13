import React from 'react';

// A simple function to parse a hostname from a URL
export const getHostname = (url: string): string => {
    try {
        return new URL(url).hostname.replace(/^www\./, '');
    } catch (e) {
        return url;
    }
};

const parseMarkdown = (text: string) => {
    const elements: React.ReactNode[] = [];
    if (!text) return elements;

    const lines = text.split('\n');
    let currentList: React.ReactNode[] = [];
    let key = 0;

    const flushList = () => {
        if (currentList.length > 0) {
            elements.push(<ul key={`ul-${key++}`} className="list-disc list-outside space-y-1 pl-6 my-3">{currentList}</ul>);
            currentList = [];
        }
    };

    const renderLine = (lineContent: string): React.ReactNode[] => {
        const parts = lineContent.split(/(\*\*.*?\*\*)/g);
        return parts.map((part, i) => {
            if (part.startsWith('**') && part.endsWith('**')) {
                return <strong key={i}>{part.slice(2, -2)}</strong>;
            }
            return part;
        });
    };

    lines.forEach(line => {
        // Match headings like "2. Some Title:"
        const headingMatch = line.match(/^(\d+\.\s+.*):$/);
        if (headingMatch) {
            flushList();
            elements.push(<h3 key={`h3-${key++}`} className="text-base font-semibold mt-4 mb-2">{renderLine(headingMatch[1])}</h3>);
            return;
        }

        // Match list items like "- item" or "* item"
        const listItemMatch = line.match(/^\s*[-\*]\s+(.*)/);
        if (listItemMatch) {
            // Check for sub-headings within list items like "Lead generation: text..."
            const subHeadingMatch = listItemMatch[1].match(/^(.*?):\s*(.*)/);
            if (subHeadingMatch) {
                currentList.push(<li key={`li-${key++}`}><strong className="font-medium">{renderLine(subHeadingMatch[1])}:</strong> {renderLine(subHeadingMatch[2])}</li>);
            } else {
                currentList.push(<li key={`li-${key++}`}>{renderLine(listItemMatch[1])}</li>);
            }
            return;
        }

        flushList();
        if (line.trim()) {
            // Handle text that looks like a subheading but isn't in a list
            const subHeadingMatch = line.match(/^(.*?):\s*(.*)/);
            if(subHeadingMatch) {
                elements.push(<p key={`p-${key++}`} className="my-2"><strong className="font-medium">{renderLine(subHeadingMatch[1])}:</strong> {renderLine(subHeadingMatch[2])}</p>);
            } else {
                elements.push(<p key={`p-${key++}`} className="my-2">{renderLine(line)}</p>);
            }
        }
    });

    flushList(); // Add any remaining list items at the end

    return elements;
};

interface MarkdownRendererProps {
    content: string;
}

const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
    const renderedContent = parseMarkdown(content);
    return <div className="prose prose-sm max-w-none text-brand-text prose-strong:text-brand-text">{renderedContent}</div>;
};

export default MarkdownRenderer;
