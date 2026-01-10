// 节点选择器组件
import { useNodeStore } from '../store/nodeStore';

export function NodeSelector() {
    const { currentNode, nodes, setCurrentNode } = useNodeStore();

    return (
        <select
            value={currentNode}
            onChange={(e) => setCurrentNode(e.target.value)}
            className="bg-gray-700 text-white px-3 py-1.5 rounded border border-gray-600 
                 focus:outline-none focus:border-blue-500 text-sm"
        >
            {nodes.map((node) => (
                <option key={node} value={node}>
                    {node}
                </option>
            ))}
        </select>
    );
}
