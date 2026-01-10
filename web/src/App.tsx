// 主应用组件
import { Routes, Route, NavLink } from 'react-router-dom';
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

// 导航链接样式
const navLinkClass = ({ isActive }: { isActive: boolean }) =>
    `px-3 py-2 rounded transition-colors ${isActive
        ? 'bg-blue-600 text-white'
        : 'text-gray-300 hover:bg-gray-700 hover:text-white'
    }`;

export default function App() {
    return (
        <div className="min-h-screen">
            {/* 顶部导航 */}
            <nav className="bg-gray-800 border-b border-gray-700">
                <div className="max-w-7xl mx-auto px-4">
                    <div className="flex items-center justify-between h-14">
                        {/* Logo */}
                        <div className="flex items-center space-x-4">
                            <span className="text-xl font-bold text-blue-400">⛓️ Mini-Chain</span>
                            <NodeSelector />
                        </div>

                        {/* 导航链接 */}
                        <div className="flex items-center space-x-1">
                            <NavLink to="/" className={navLinkClass}>概览</NavLink>
                            <NavLink to="/blocks" className={navLinkClass}>区块</NavLink>
                            <NavLink to="/mempool" className={navLinkClass}>交易池</NavLink>
                            <NavLink to="/wallet" className={navLinkClass}>钱包</NavLink>
                            <NavLink to="/miner" className={navLinkClass}>挖矿</NavLink>
                            <NavLink to="/peers" className={navLinkClass}>节点</NavLink>
                            <NavLink to="/settings" className={navLinkClass}>设置</NavLink>
                        </div>
                    </div>
                </div>
            </nav>

            {/* 主内容区 */}
            <main className="max-w-7xl mx-auto px-4 py-6">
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
    );
}
