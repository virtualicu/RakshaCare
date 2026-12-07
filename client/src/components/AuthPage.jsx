import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useNavigate } from 'react-router-dom';
import { User, Mail, Lock, ArrowRight, HeartPulse, Activity, Eye, EyeOff } from 'lucide-react';
import { useAuth } from '../context/AuthContext';

const AuthPage = () => {
    const [isLogin, setIsLogin] = useState(true);
    const [formData, setFormData] = useState({ name: '', email: '', password: '' });
    const [showPassword, setShowPassword] = useState(false);
    const [error, setError] = useState('');
    const { login, register } = useAuth();
    const navigate = useNavigate();


    const handleInputChange = (e) => {
        setFormData({ ...formData, [e.target.name]: e.target.value });
    }

    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');

        let result;
        if (isLogin) {
            result = await login({ email: formData.email, password: formData.password });
        } else {
            result = await register({ name: formData.name, email: formData.email, password: formData.password });
        }

        if (result.success) {
            navigate('/');
        } else {
            setError(result.message || "Authentication failed");
        }
    };

    const toggleMode = () => setIsLogin(!isLogin);

    const variants = {
        enter: (direction) => ({
            x: direction > 0 ? 1000 : -1000,
            opacity: 0,
        }),
        center: {
            zIndex: 1,
            x: 0,
            opacity: 1,
        },
        exit: (direction) => ({
            zIndex: 0,
            x: direction < 0 ? 1000 : -1000,
            opacity: 0,
        }),
    };

    return (
        <div className="bg-[#DCECF5] min-h-screen flex items-center justify-center relative overflow-hidden font-sans p-4">
            <div className="bg-white w-full max-w-5xl min-h-[600px] flex flex-col md:flex-row overflow-hidden relative z-10 rounded-[18px] shadow-[0_12px_40px_rgba(52,73,94,0.08)] border border-[#34495E]/10">

                {/* Left Side - Form Area */}
                <div className="w-full md:w-1/2 p-8 md:p-14 flex flex-col justify-center bg-white">
                    <div className="mb-8 text-center md:text-left">
                        <div className="flex justify-center md:justify-start mb-5">
                            <div className="bg-[#DCECF5] p-3.5 rounded-[16px] text-[#34495E] border border-[#34495E]/10">
                                <HeartPulse size={30} />
                            </div>
                        </div>
                        <h1 className="text-3xl font-bold text-[#34495E] tracking-tight mb-1.5">
                            Virtual<span className="font-semibold text-[#64748B]">ICU</span>
                        </h1>
                        <p className="text-sm font-medium text-[#64748B]">
                            {isLogin ? "Sign in to access your care portal" : "Create your VirtualICU account"}
                        </p>
                    </div>

                    <AnimatePresence mode="wait" initial={false}>
                        <motion.form
                            key={isLogin ? "login" : "signup"}
                            initial={{ opacity: 0, x: 16 }}
                            animate={{ opacity: 1, x: 0 }}
                            exit={{ opacity: 0, x: -16 }}
                            transition={{ duration: 0.25 }}
                            className="space-y-4"
                            onSubmit={handleSubmit}
                        >
                            {error && (
                                <div className="text-[#DC5252] text-xs font-semibold text-center bg-[#DC5252]/10 border border-[#DC5252]/20 p-3 rounded-[14px]">
                                    {error}
                                </div>
                            )}
                            {!isLogin && (
                                <div className="relative">
                                    <User className="absolute left-4 top-1/2 -translate-y-1/2 text-[#64748B]" size={18} />
                                    <input
                                        type="text"
                                        name="name"
                                        placeholder="Full Name"
                                        value={formData.name}
                                        onChange={handleInputChange}
                                        className="w-full pl-11 pr-4 py-3.5 border border-[#34495E]/15 rounded-[14px] focus:outline-none focus:border-[#34495E] bg-[#F7F5EF] text-[#34495E] font-medium text-sm"
                                        required
                                    />
                                </div>
                            )}

                            <div className="relative">
                                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 text-[#64748B]" size={18} />
                                <input
                                    type="email"
                                    name="email"
                                    placeholder="Email address"
                                    value={formData.email}
                                    onChange={handleInputChange}
                                    className="w-full pl-11 pr-4 py-3.5 border border-[#34495E]/15 rounded-[14px] focus:outline-none focus:border-[#34495E] bg-[#F7F5EF] text-[#34495E] font-medium text-sm"
                                    required
                                />
                            </div>

                            <div className="relative">
                                <Lock className="absolute left-4 top-1/2 -translate-y-1/2 text-[#64748B]" size={18} />
                                <input
                                    type={showPassword ? "text" : "password"}
                                    name="password"
                                    placeholder="Password"
                                    value={formData.password}
                                    onChange={handleInputChange}
                                    className="w-full pl-11 pr-12 py-3.5 border border-[#34495E]/15 rounded-[14px] focus:outline-none focus:border-[#34495E] bg-[#F7F5EF] text-[#34495E] font-medium text-sm"
                                    required
                                />
                                <button
                                    type="button"
                                    onClick={() => setShowPassword(!showPassword)}
                                    className="absolute right-4 top-1/2 -translate-y-1/2 text-[#64748B] hover:text-[#34495E] transition-colors"
                                    aria-label={showPassword ? "Hide password" : "Show password"}
                                >
                                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                                </button>
                            </div>

                            <button className="mt-2 w-full bg-[#34495E] hover:bg-[#2a3b4d] active:scale-[0.99] text-white font-semibold text-sm py-3.5 rounded-[14px] shadow-sm transition-all flex items-center justify-center gap-2 group">
                                {isLogin ? "Sign In" : "Create Account"}
                                <ArrowRight size={17} className="group-hover:translate-x-0.5 transition-transform" />
                            </button>
                        </motion.form>
                    </AnimatePresence>

                    <div className="mt-8 text-center text-[#64748B] text-sm">
                        <p>
                            {isLogin ? "New to VirtualICU? " : "Already have an account? "}
                            <button
                                onClick={toggleMode}
                                className="text-[#34495E] hover:underline font-semibold ml-1"
                            >
                                {isLogin ? "Create account" : "Sign in"}
                            </button>
                        </p>
                    </div>
                </div>

                {/* Right Side - Calm Healthcare Summary */}
                <div className="hidden md:flex w-1/2 bg-[#DDE9DC] p-14 text-[#34495E] flex-col justify-center border-l border-[#34495E]/10">
                    <div className="max-w-sm mx-auto space-y-6">
                        <div className="w-16 h-16 bg-white rounded-[18px] flex items-center justify-center border border-[#34495E]/10 shadow-sm">
                            <Activity size={32} className="text-[#34495E]" />
                        </div>
                        <h2 className="text-3xl font-bold tracking-tight text-[#34495E]">
                            {isLogin ? "Calm, Connected Care" : "Always-On Clinical Support"}
                        </h2>
                        <p className="text-[#34495E]/80 text-base leading-relaxed">
                            {isLogin
                                ? "Monitor live vital signs, connect with your care team over video, and review your health records in one clear place."
                                : "Join patients and clinicians using VirtualICU for continuous vital tracking, consultations, and timely care."}
                        </p>
                        <div className="grid grid-cols-3 gap-3 pt-4">
                            <div className="bg-white/85 rounded-[14px] p-3.5 border border-[#34495E]/10 text-center">
                                <p className="text-lg font-bold text-[#34495E]">24/7</p>
                                <p className="text-xs font-medium text-[#64748B]">Monitoring</p>
                            </div>
                            <div className="bg-white/85 rounded-[14px] p-3.5 border border-[#34495E]/10 text-center">
                                <p className="text-lg font-bold text-[#34495E]">HD</p>
                                <p className="text-xs font-medium text-[#64748B]">Video Care</p>
                            </div>
                            <div className="bg-white/85 rounded-[14px] p-3.5 border border-[#34495E]/10 text-center">
                                <p className="text-lg font-bold text-[#34495E]">AI</p>
                                <p className="text-xs font-medium text-[#64748B]">Triage</p>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
};

export default AuthPage;
