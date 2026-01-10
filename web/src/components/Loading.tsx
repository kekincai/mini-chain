// 加载状态组件
export function Loading({ text = '加载中...' }: { text?: string }) {
    return (
        <div className="flex items-center justify-center p-8">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-500 mr-3"></div>
            <span className="text-gray-400">{text}</span>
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
            className={`px-4 py-2 rounded font-medium transition-colors
                  ${loading || props.disabled
                    ? 'bg-gray-600 cursor-not-allowed'
                    : 'bg-blue-600 hover:bg-blue-700'
                } ${props.className || ''}`}
        >
            {loading ? (
                <span className="flex items-center">
                    <span className="animate-spin rounded-full h-4 w-4 border-b-2 border-white mr-2"></span>
                    处理中...
                </span>
            ) : children}
        </button>
    );
}
