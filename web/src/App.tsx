// 主应用组件
import { Routes, Route, NavLink, useLocation } from 'react-router-dom';
import { NodeSelector } from './components/NodeSelector';
import Dashboard from './pages/Dashboard';
import Blocks from './pages/Blocks';
import BlockDetail from './pages/BlockDetail';
import Mempool from './pages/Mempool';
import TxDetail from './pages/TxDetail';
import Wallet from './pages/Wallet';
import Miner from './pages/Miner';
import Peers from './pages/Peers';
import Settings from './pages/Settings';

// 导航项配置
const navItems = [
    { path: '/', label: '概览', icon: '📊' },
    { path: '/blocks', label: '区块', icon: '🧱' },
    { path: '/mempool', label: '交易池', icon: '📋' },
    { path: '/wallet', label: '钱包', icon: '💼' },
    { path: '/miner', label: '挖矿', icon: '⛏️' },
    { path: '/peers', label: '节点', icon: '🌐' },
    { path: '/settings', label: '设置', icon: '⚙️' },
];

export default function App() {
    const location = useLocation();

    return (
        <div className="min-h-screen">
            {/* 顶部导航 */}
            <header className="bg-white/80 backdrop-blur-md border-b border-slate-200/60 sticky top-0 z-50">
                <div className="max-w-7xl mx-auto px-6">
                    <div className="flex items-center justify-between h-16">
                        {/* Logo */}
                        <div className="flex items-center gap-3">
                            <div className="w-10 h-10 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white text-xl shadow-lg shadow-blue-500/25">
                                ⛓
                            </div>
                            <div>
                                <h1 className="font-bold text-slate-800">Mini-Chain</h1>
                                <p className="text-xs text-slate-500">区块链浏览器</p>
                            </div>
                        </div>

                        {/* 节点选择器 */}
                        <NodeSelector />
                    </div>
                </div>
            </header>

            <div className="max-w-7xl mx-auto px-6 py-6 flex gap-6">
                {/* 侧边导航 */}
                <aside className="w-48 flex-shrink-0">
                    <nav className="sticky top-24 space-y-1">
                        {navItems.map((item) => {
                            const isActive = item.path === '/'
                                ? location.pathname === '/'
                                : location.pathname.startsWith(item.path);
                            return (
                                <NavLink
                                    key={item.path}
                                    to={item.path}
                                    className={`flex items-center gap-3 px-4 py-2.5 rounded-xl transition-all duration-200
                    ${isActive
                                            ? 'bg-blue-500 text-white shadow-lg shadow-blue-500/25'
                                            : 'text-slate-600 hover:bg-slate-100'
                                        }`}
                                >
                                    <span className="text-lg">{item.icon}</span>
                                    <span className="font-medium">{item.label}</span>
                                </NavLink>
                            );
                        })}
                    </nav>
                </aside>

                {/* 主内容区 */}
                <main className="flex-1 min-w-0">
                    <Routes>
                        <Route path="/" element={<Dashboard />} />
                        <Route path="/blocks" element={<Blocks />} />
                        <Route path="/blocks/:height" element={<BlockDetail />} />
                        <Route path="/mempool" element={<Mempool />} />
                        <Route path="/tx/:txid" element={<TxDetail />} />
                        <Route path="/wallet" element={<Wallet />} />
                        <Route path="/miner" element={<Miner />} />
                        <Route path="/peers" element={<Peers />} />
                        <Route path="/settings" element={<Settings />} />
                    </Routes>
                </main>
            </div>
        </div>
    );
}
