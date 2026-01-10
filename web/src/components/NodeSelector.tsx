// 节点选择器组件
import { useNodeStore } from '../store/nodeStore';

export function NodeSelector() {
    const { currentNode, nodes, setCurrentNode } = useNodeStore();

    // 从 URL 提取端口号用于显示
    const getNodeLabel = (url: string) => {
        const match = url.match(/:(\d+)$/);
        return match ? `Node ${match[1].slice(-1)}` : url;
    };

    return (
        <div className="flex items-center gap-2">
            <div className="flex items-center gap-1.5 px-3 py-1.5 bg-green-50 text-green-700 rounded-full text-sm">
                <span className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></span>
                <span>已连接</span>
            </div>
            <select
                value={currentNode}
                onChange={(e) => setCurrentNode(e.target.value)}
                className="px-4 py-2 bg-slate-100 text-slate-700 rounded-xl border-0
                   focus:outline-none focus:ring-2 focus:ring-blue-500/20
                   cursor-pointer font-medium text-sm"
            >
                {nodes.map((node) => (
                    <option key={node} value={node}>
                        {getNodeLabel(node)} ({node.split(':').pop()})
                    </option>
                ))}
            </select>
        </div>
    );
}
