// 复制按钮 - Notion 风格
import { useState } from 'react';
import { Copy, Check } from 'lucide-react';

interface Props {
    text: string;
    className?: string;
}

export function CopyButton({ text, className = '' }: Props) {
    const [copied, setCopied] = useState(false);

    const handleCopy = async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 2000);
    };

    return (
        <button
            onClick={handleCopy}
            className={`notion-btn notion-btn-ghost p-1.5 ${className}`}
            title="复制"
        >
            {copied ? (
                <Check className="w-3.5 h-3.5 text-green-600" />
            ) : (
                <Copy className="w-3.5 h-3.5" />
            )}
        </button>
    );
}
