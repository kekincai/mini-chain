// 复制按钮组件
import { useState } from 'react';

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
            className={`text-xs px-2 py-1 rounded transition-colors
                  ${copied
                    ? 'bg-green-600 text-white'
                    : 'bg-gray-600 hover:bg-gray-500 text-gray-200'
                } ${className}`}
        >
            {copied ? '已复制' : '复制'}
        </button>
    );
}
