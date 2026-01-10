// 加载状态组件
export function Loading({ text = '加载中...' }: { text?: string }) {
    return (
        <div className="flex flex-col items-center justify-center py-16">
            <div className="w-10 h-10 border-3 border-blue-500 border-t-transparent rounded-full animate-spin mb-4"></div>
            <span className="text-slate-500">{text}</span>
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
            className={`btn btn-primary flex items-center justify-center gap-2
                  ${loading || props.disabled ? 'opacity-60 cursor-not-allowed' : ''}
                  ${props.className || ''}`}
        >
            {loading ? (
                <>
                    <svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24">
                        <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                        <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    处理中...
                </>
            ) : children}
        </button>
    );
}
