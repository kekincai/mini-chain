// Toast 通知 - Notion 风格
import { useEffect, useState } from 'react';
import { CheckCircle, XCircle, Info } from 'lucide-react';

interface ToastProps {
    message: string;
    type?: 'success' | 'error' | 'info';
    duration?: number;
    onClose: () => void;
}

export function Toast({ message, type = 'info', duration = 3000, onClose }: ToastProps) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(onClose, 200);
        }, duration);
        return () => clearTimeout(timer);
    }, [duration, onClose]);

    const icons = {
        success: <CheckCircle className="w-4 h-4 text-green-600" />,
        error: <XCircle className="w-4 h-4 text-[#e03e3e]" />,
        info: <Info className="w-4 h-4 text-[#2383e2]" />,
    };

    return (
        <div
            className={`fixed bottom-6 right-6 flex items-center gap-3 px-4 py-3 
                  bg-white border border-[#e9e9e7] rounded-lg shadow-lg
                  transition-all duration-200
                  ${visible ? 'opacity-100 translate-y-0' : 'opacity-0 translate-y-2'}`}
        >
            {icons[type]}
            <span className="text-sm text-[#37352f]">{message}</span>
        </div>
    );
}

export function useToast() {
    const [toast, setToast] = useState<{
        message: string;
        type: 'success' | 'error' | 'info';
    } | null>(null);

    const showToast = (message: string, type: 'success' | 'error' | 'info' = 'info') => {
        setToast({ message, type });
    };

    const ToastComponent = toast ? (
        <Toast
            message={toast.message}
            type={toast.type}
            onClose={() => setToast(null)}
        />
    ) : null;

    return { showToast, ToastComponent };
}
