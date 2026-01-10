// 错误提示 - Notion 风格
import { AlertCircle, X } from 'lucide-react';

interface Props {
    message: string;
    onDismiss?: () => void;
}

export function ErrorBanner({ message, onDismiss }: Props) {
    if (!message) return null;

    return (
        <div className="flex items-center gap-3 px-4 py-3 mb-6 rounded-md bg-[#fbe4e4] text-[#e03e3e]">
            <AlertCircle className="w-4 h-4 flex-shrink-0" />
            <span className="text-sm flex-1">{message}</span>
            {onDismiss && (
                <button onClick={onDismiss} className="p-1 hover:bg-[#f5d0d0] rounded">
                    <X className="w-4 h-4" />
                </button>
            )}
        </div>
    );
}
