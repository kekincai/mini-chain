// 加载组件 - Notion 风格
import { Loader2 } from 'lucide-react';

export function Loading({ text = '加载中...' }: { text?: string }) {
    return (
        <div className="flex flex-col items-center justify-center py-20">
            <Loader2 className="w-6 h-6 text-[#787774] animate-spin mb-3" />
            <span className="text-sm text-[#787774]">{text}</span>
        </div>
    );
}

export function LoadingButton({ loading, children, ...props }: {
    loading: boolean;
    children: React.ReactNode;
} & React.ButtonHTMLAttributes<HTMLButtonElement>) {
    return (
        <button
            {...props}
            disabled={loading || props.disabled}
            className={`notion-btn notion-btn-primary
                  ${loading || props.disabled ? 'opacity-50 cursor-not-allowed' : ''}
                  ${props.className || ''}`}
        >
            {loading ? (
                <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>处理中...</span>
                </>
            ) : children}
        </button>
    );
}
