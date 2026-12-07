import { useState, useEffect } from 'react';
import { Link, NavLink, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useSocket } from '../context/SocketContext';
import {
    LayoutDashboard,
    Users,
    Calendar,
    Settings,
    LogOut,
    Menu,
    X,
    HeartPulse,
    Bell,
    ShieldCheck,
    Stethoscope,
    Activity
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import NotificationCenter from './NotificationCenter';

const Navbar = () => {
    const { user, logout } = useAuth();
    const socket = useSocket();
    const navigate = useNavigate();
    const location = useLocation();
    const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
    useEffect(() => {
        if (!socket) return;
        
        // Removed custom notification state since NotificationCenter handles it

    }, [socket]);

    const handleLogout = () => {
        logout();
        navigate('/login');
    };

    const NavItem = ({ to, icon: Icon, children }) => (
        <NavLink
            to={to}
            className={({ isActive }) =>
                `flex items-center gap-2 px-4 py-2 rounded-[14px] transition-all duration-200 font-semibold text-sm ${isActive
                    ? 'bg-[#DDE9DC] text-[#34495E] shadow-xs border border-[#34495E]/10'
                    : 'text-[#64748B] hover:text-[#34495E] hover:bg-white/70'
                }`
            }
            onClick={() => setIsMobileMenuOpen(false)}
        >
            <Icon size={18} />
            <span>{children}</span>
        </NavLink>
    );

    // Hide generic Navbar on Admin Portal (which has its own sidebar and topbar)
    if (user?.role === 'Admin' || location.pathname.startsWith('/admin')) {
        return null;
    }

    return (
        <>
            <nav className="sticky top-0 z-50 bg-[#DCECF5]/95 border-b border-[#34495E]/10 shadow-xs backdrop-blur-md">
                <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                    <div className="flex justify-between h-16 items-center">

                        {/* Logo */}
                        <div className="flex items-center gap-2.5 cursor-pointer" onClick={() => navigate('/')}>
                            <div className="bg-[#34495E] p-2 rounded-[14px] text-white shadow-sm">
                                <HeartPulse size={20} />
                            </div>
                            <span className="text-xl font-bold tracking-tight text-[#34495E] hidden sm:block">
                                Virtual<span className="font-semibold text-[#64748B]">ICU</span>
                            </span>
                        </div>

                        {/* Desktop Navigation */}
                        <div className="hidden md:flex items-center gap-1">
                            {user?.role === 'Admin' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Overview</NavItem>
                                    <NavItem to="/doctors" icon={Stethoscope}>Doctors</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/audit-logs" icon={ShieldCheck}>Audit Logs</NavItem>
                                </>
                            ) : user?.role === 'Doctor' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/schedule" icon={Calendar}>Schedule</NavItem>
                                    <NavItem to="/alerts" icon={Activity}>Alerts</NavItem>
                                </>
                            ) : (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/appointments" icon={Calendar}>My Visits</NavItem>
                                    <NavItem to="/medical-history" icon={Activity}>Health History</NavItem>
                                </>
                            )}
                            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
                        </div>

                        {/* Right Actions */}
                        <div className="flex items-center gap-3">
                            {/* Notification Bell handled by Component */}
                            <NotificationCenter />

                            {/* User Profile */}
                            <div className="hidden md:flex items-center gap-3 pl-3 border-l border-[#34495E]/15">
                                {(user?.role === 'Admin' || user?.role === 'Doctor') && (
                                    <Link to="/icu-command" className="hidden md:flex items-center gap-2 px-3.5 py-2 bg-[#DDE9DC] text-[#34495E] rounded-[14px] hover:bg-[#cfdfce] font-semibold text-xs transition-all border border-[#34495E]/15">
                                        <Activity size={16} /> Live ICU
                                    </Link>
                                )}
                                <div className="text-right">
                                    <p className="text-sm font-semibold text-[#34495E] leading-tight">{user?.name || 'User'}</p>
                                    <p className="text-[11px] font-medium text-[#64748B]">{user?.role || 'Guest'}</p>
                                </div>
                                <div className="h-10 w-10 bg-white rounded-[14px] flex items-center justify-center text-[#34495E] font-bold border border-[#34495E]/15 shadow-xs">
                                    {user?.name?.[0]?.toUpperCase() || 'U'}
                                </div>
                                <button
                                    onClick={handleLogout}
                                    className="p-2 text-[#64748B] hover:text-[#DC5252] hover:bg-white rounded-[14px] transition-all ml-1"
                                    title="Sign out"
                                    aria-label="Sign out"
                                >
                                    <LogOut size={19} />
                                </button>
                            </div>

                            {/* Mobile Menu Button */}
                            <button
                                className="md:hidden p-2 text-[#34495E] rounded-[12px] hover:bg-white/60"
                                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                                aria-label="Toggle navigation menu"
                            >
                                {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
                            </button>
                        </div>
                    </div>
                </div>
            </nav>


            {/* Mobile Menu Overlay */}
            <AnimatePresence>
                {isMobileMenuOpen && (
                    <motion.div
                        initial={{ opacity: 0, y: -10 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -10 }}
                        className="md:hidden bg-[#DCECF5] border-b border-[#34495E]/15 shadow-lg overflow-hidden fixed top-16 inset-x-0 z-40"
                    >
                        <div className="px-4 py-4 space-y-2">
                            {/* Same role-based links for mobile */}
                            {user?.role === 'Admin' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Overview</NavItem>
                                    <NavItem to="/doctors" icon={Stethoscope}>Doctors</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/audit-logs" icon={ShieldCheck}>Audit Logs</NavItem>
                                </>
                            ) : user?.role === 'Doctor' ? (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/patients" icon={Users}>Patients</NavItem>
                                    <NavItem to="/schedule" icon={Calendar}>Schedule</NavItem>
                                    <NavItem to="/alerts" icon={Activity}>Alerts</NavItem>
                                </>
                            ) : (
                                <>
                                    <NavItem to="/" icon={LayoutDashboard}>Dashboard</NavItem>
                                    <NavItem to="/appointments" icon={Calendar}>My Visits</NavItem>
                                    <NavItem to="/medical-history" icon={Activity}>Health History</NavItem>
                                </>
                            )}
                            <NavItem to="/settings" icon={Settings}>Settings</NavItem>
                            
                            <div className="border-t border-[#34495E]/10 mt-4 pt-4">
                                <div className="flex items-center gap-3 px-4 mb-4">
                                    <div className="h-10 w-10 bg-white border border-[#34495E]/15 rounded-[14px] flex items-center justify-center text-[#34495E] font-bold">
                                        {user?.name?.[0]?.toUpperCase() || 'U'}
                                    </div>
                                    <div>
                                        <p className="text-sm font-semibold text-[#34495E]">{user?.name}</p>
                                        <p className="text-xs font-medium text-[#64748B]">{user?.email}</p>
                                    </div>
                                </div>
                                {(user?.role === 'Admin' || user?.role === 'Doctor') && (
                                    <Link to="/icu-command" className="flex items-center gap-3 px-4 py-3 bg-[#DDE9DC] text-[#34495E] rounded-[14px] hover:bg-[#cfdfce] font-semibold text-sm transition-all mb-2" onClick={() => setIsMobileMenuOpen(false)}>
                                        <Activity size={18} /> Live ICU Monitor
                                    </Link>
                                )}
                                <button
                                    onClick={handleLogout}
                                    className="w-full flex items-center gap-2 px-4 py-3 text-[#DC5252] hover:bg-white rounded-[14px] font-semibold transition-colors"
                                >
                                    <LogOut size={18} />
                                    Sign Out
                                </button>
                            </div>
                        </div>
                    </motion.div>
                )}
            </AnimatePresence>
        </>
    );
};

export default Navbar;
