// 主应用组件 - Notion 风格
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import {
    LayoutDashboard,
    Box,
    Clock,
    Wallet,
    Pickaxe,
    Globe,
    Settings,
    ChevronDown
} from 'lucide-react';
import { useNodeStore } from './store/nodeStore';
import Dashboard from './pages/Dashboard';
import Blocks from './pages/Blocks';
import BlockDetail from './pages/BlockDetail';
import Mempool from './pages/Mempool';
import TxDetail from './pages/TxDetail';
import WalletPage from './pages/Wallet';
import Miner from './pages/Miner';
import Peers from './pages/Peers';
import SettingsPage from './pages/Settings';

// 导航项配置
const navItems = [
    { path: '/', label: '概览', icon: LayoutDashboard },
    { path: '/blocks', label: '区块', icon: Box },
    { path: '/mempool', label: '交易池', icon: Clock },
    { path: '/wallet', label: '钱包', icon: Wallet },
    { path: '/miner', label: '挖矿', icon: Pickaxe },
    { path: '/peers', label: '节点', icon: Globe },
    { path: '/settings', label: '设置', icon: Settings },
];

export default function App() {
    const location = useLocation();
    const { currentNode, nodes, setCurrentNode } = useNodeStore();

    return (
        <div className="min-h-screen flex">
            {/* 侧边栏 */}
            <aside className="w-60 border-r border-[#e9e9e7] bg-[#fbfbfa] flex flex-col">
                {/* Logo */}
                <div className="p-4 flex items-center gap-3">
                    <div className="w-8 h-8 bg-[#37352f] rounded flex items-center justify-center">
                        <span className="text-white text-sm font-bold">M</span>
                    </div>
                    <span className="font-semibold text-[#37352f]">Mini-Chain</span>
                </div>

                {/* 节点选择 */}
                <div className="px-3 mb-2">
                    <div className="relative">
                        <select
                            value={currentNode}
                            onChange={(e) => setCurrentNode(e.target.value)}
                            className="w-full px-3 py-2 pr-8 text-sm rounded-md hover:bg-[#efefef] 
                         transition-colors cursor-pointer text-[#37352f]"
                        >
                            {nodes.map((node) => (
                                <option key={node} value={node}>
                                    {node.replace('http://', '')}
                                </option>
                            ))}
                        </select>
                        <ChevronDown className="absolute right-2 top-1/2 -translate-y-1/2 w-4 h-4 text-[#787774] pointer-events-none" />
                    </div>
                </div>

                {/* 导航 */}
                <nav className="flex-1 px-2 py-3">
                    {navItems.map((item) => {
                        const Icon = item.icon;
                        const isActive = item.path === '/'
                            ? location.pathname === '/'
                            : location.pathname.startsWith(item.path);
                        return (
                            <NavLink
                                key={item.path}
                                to={item.path}
                                className={`flex items-center gap-3 px-3 py-2 rounded-md mb-1
                           text-[15px] transition-colors duration-100
                           ${isActive
                                        ? 'bg-[#efefef] text-[#37352f] font-medium'
                                        : 'text-[#787774] hover:bg-[#f7f6f3]'
                                    }`}
                            >
                                <Icon className="w-[18px] h-[18px]" strokeWidth={1.5} />
                                <span>{item.label}</span>
                            </NavLink>
                        );
                    })}
                </nav>

                {/* 底部状态 */}
                <div className="p-3 border-t border-[#e9e9e7]">
                    <div className="flex items-center gap-2 text-xs text-[#787774]">
                        <span className="w-2 h-2 bg-green-500 rounded-full"></span>
                        <span>已连接</span>
                    </div>
                </div>
            </aside>

            {/* 主内容区 */}
            <main className="flex-1 overflow-auto">
                <div className="max-w-4xl mx-auto px-12 py-10">
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/blocks" element={<Blocks />} />
                        <Route path="/blocks/:height" element={<BlockDetail />} />
                        <Route path="/mempool" element={<Mempool />} />
                        <Route path="/tx/:txid" element={<TxDetail />} />
                        <Route path="/wallet" element={<WalletPage />} />
                        <Route path="/miner" element={<Miner />} />
                        <Route path="/peers" element={<Peers />} />
                        <Route path="/settings" element={<SettingsPage />} />
                    </Routes>
                </div>
            </main>
        </div>
    );
}
