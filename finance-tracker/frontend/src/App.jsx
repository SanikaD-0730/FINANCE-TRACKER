import React, { createContext, useContext, useState, useEffect, useMemo } from 'react';
import { Routes, Route, useNavigate, useLocation, Navigate } from 'react-router-dom';
import axios from 'axios';
// Removed LogIn and UserPlus as they are rendered inside AuthForm
import { Home, DollarSign, BarChart3, LogOut, Loader, XCircle, Trash2 } from 'lucide-react'; 
import { Line, Pie } from 'react-chartjs-2';
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement } from 'chart.js';

// Register Chart.js components
ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Title, Tooltip, Legend, ArcElement);

// --- CONFIGURATION ---
// IMPORTANT: Point this to your Node.js Express backend port (5000)
const BASE_URL = 'http://localhost:5000/api';

// --- 1. AUTH CONTEXT SETUP ---
const AuthContext = createContext();
const useAuth = () => useContext(AuthContext);

const AuthContextProvider = ({ children }) => {
    const [token, setToken] = useState(localStorage.getItem('token'));
    const [user, setUser] = useState(JSON.parse(localStorage.getItem('user') || 'null'));
    const [loading, setLoading] = useState(false);

    // Set default headers for Axios
    useEffect(() => {
        if (token) {
            axios.defaults.headers.common['Authorization'] = `Bearer ${token}`;
            localStorage.setItem('token', token);
        } else {
            delete axios.defaults.headers.common['Authorization'];
            localStorage.removeItem('token');
            localStorage.removeItem('user');
            setUser(null);
        }
    }, [token]);

    const register = async (name, email, password) => {
        setLoading(true);
        try {
            const res = await axios.post(`${BASE_URL}/auth/register`, { name, email, password });
            const { token, user } = res.data;
            setToken(token);
            setUser(user);
            localStorage.setItem('user', JSON.stringify(user));
        } finally {
            setLoading(false);
        }
    };

    const login = async (email, password) => {
        setLoading(true);
        try {
            const res = await axios.post(`${BASE_URL}/auth/login`, { email, password });
            const { token, user } = res.data;
            setToken(token);
            setUser(user);
            localStorage.setItem('user', JSON.stringify(user));
        } finally {
            setLoading(false);
        }
    };

    const logout = () => {
        setToken(null);
        setUser(null);
    };

    const value = useMemo(() => ({
        token,
        user,
        loading,
        register,
        login,
        logout,
    }), [token, user, loading]);

    return (
        <AuthContext.Provider value={value}>
            {children}
        </AuthContext.Provider>
    );
};

// --- 2. TRANSACTION HOOK (DATA FETCHING & MANAGEMENT) ---

const useTransactions = () => {
    const { token } = useAuth();
    const [transactions, setTransactions] = useState([]);
    const [loading, setLoading] = useState(false);
    const [error, setError] = useState(null);

    // Use a memoized Axios instance for protected requests
    const api = useMemo(() => axios.create({
        baseURL: `${BASE_URL}/transactions`,
        headers: { Authorization: `Bearer ${token}` }
    }), [token]);

    const fetchTransactions = async () => {
        if (!token) return;
        setLoading(true);
        try {
            const res = await api.get('/');
            setTransactions(res.data);
            setError(null);
        } catch (err) {
            setError(err.response?.data?.error || 'Failed to fetch transactions.');
        } finally {
            setLoading(false);
        }
    };

    const addTransaction = async (data) => {
        try {
            const res = await api.post('/', data);
            setTransactions(prev => [...prev, res.data]);
            return res.data;
        } catch (err) {
            throw new Error(err.response?.data?.error || 'Failed to add transaction.');
        }
    };

    const deleteTransaction = async (id) => {
        try {
            await api.delete(`/${id}`);
            setTransactions(prev => prev.filter(t => t._id !== id));
            return true;
        } catch (err) {
            throw new Error(err.response?.data?.error || 'Failed to delete transaction.');
        }
    };

    // FIX: Added fetchTransactions to dependency array to resolve ESLint warning
    useEffect(() => {
        fetchTransactions();
    }, [token, fetchTransactions]); 

    return { transactions, loading, error, addTransaction, deleteTransaction, fetchTransactions };
};

// --- 3. COMMON COMPONENTS ---

const NavItem = ({ to, icon: Icon, label, action }) => (
    <a
        href={to}
        className="flex items-center space-x-2 p-3 text-white hover:bg-indigo-600 rounded-lg transition-colors cursor-pointer"
        onClick={action}
    >
        <Icon className="w-5 h-5" />
        <span className="text-sm font-medium hidden sm:inline">{label}</span>
    </a>
);

const Navbar = () => {
    const { user, logout } = useAuth();
    const navigate = useNavigate();

    const handleLogout = (e) => {
        e.preventDefault();
        logout();
        navigate('/login');
    };

    if (!user) return null;

    return (
        <nav className="fixed top-0 left-0 w-full bg-gray-900 shadow-xl z-10">
            <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                <div className="flex items-center justify-between h-16">
                    <div className="flex items-center">
                        <DollarSign className="w-6 h-6 text-indigo-400 mr-3" />
                        <span className="text-xl font-bold text-white hidden sm:inline">Finance Tracker</span>
                    </div>
                    <div className="flex items-center space-x-2">
                        <NavItem to="/" icon={Home} label="Dashboard" />
                        <NavItem to="/add-transaction" icon={DollarSign} label="Add" />
                        <NavItem to="/insights" icon={BarChart3} label="Insights" />
                    </div>
                    <div className="flex items-center space-x-4">
                        <span className="text-sm text-gray-300 hidden md:inline">Hello, {user.name}</span>
                        <NavItem to="/login" action={handleLogout} icon={LogOut} label="Logout" />
                    </div>
                </div>
            </div>
        </nav>
    );
};

const ProtectedRoute = ({ children }) => {
    const { token, loading } = useAuth();
    const location = useLocation();

    if (loading) {
        return <div className="min-h-screen flex items-center justify-center bg-gray-900"><Loader className="animate-spin text-indigo-400 w-10 h-10" /></div>;
    }

    if (!token) {
        return <Navigate to="/login" state={{ from: location }} replace />;
    }

    return children;
};

// --- 4. PAGE/FEATURE COMPONENTS (Auth) ---

const AuthForm = ({ type }) => {
    const { register, login, loading, token } = useAuth();
    const navigate = useNavigate();
    const location = useLocation();

    const [name, setName] = useState('');
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [error, setError] = useState('');

    const isLogin = type === 'login';

    useEffect(() => {
        if (token) {
            navigate(location.state?.from?.pathname || '/', { replace: true });
        }
    }, [token, navigate, location]);


    const handleSubmit = async (e) => {
        e.preventDefault();
        setError('');
        
        if (!email || !password || (!isLogin && !name)) {
            setError('All fields are required.');
            return;
        }

        try {
            if (isLogin) {
                await login(email, password);
            } else {
                await register(name, email, password);
            }
        } catch (err) {
            setError(err.response?.data?.error || err.message || 'An unexpected error occurred.');
        }
    };

    return (
        <div className="min-h-screen flex items-center justify-center bg-gray-900 p-4">
            <div className="w-full max-w-md bg-gray-800 p-8 rounded-xl shadow-2xl border border-gray-700">
                <h2 className="text-3xl font-extrabold text-white text-center mb-6">
                    {isLogin ? 'Sign In' : 'Create Account'}
                </h2>
                {error && (
                    <div className="bg-red-900 border border-red-700 text-white p-3 rounded-lg flex items-center space-x-2 mb-4">
                        <XCircle className="w-5 h-5" />
                        <span>{error}</span>
                    </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-6">
                    {!isLogin && (
                        <div>
                            <label className="block text-sm font-medium text-gray-300">Name</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                className="mt-1 block w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-indigo-500 focus:border-indigo-500"
                                placeholder="John Doe"
                                disabled={loading}
                            />
                        </div>
                    )}
                    <div>
                        <label className="block text-sm font-medium text-gray-300">Email</label>
                        <input
                            type="email"
                            value={email}
                            onChange={(e) => setEmail(e.target.value)}
                            className="mt-1 block w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="you@example.com"
                            disabled={loading}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300">Password</label>
                            <input
                            type="password"
                            value={password}
                            onChange={(e) => setPassword(e.target.value)}
                            className="mt-1 block w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="********"
                            disabled={loading}
                        />
                    </div>
                    <button
                        type="submit"
                        className="w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white bg-indigo-600 hover:bg-indigo-700 focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-indigo-500 transition duration-150 ease-in-out disabled:opacity-50"
                        disabled={loading}
                    >
                        {loading ? <Loader className="animate-spin w-5 h-5 mr-2" /> : null}
                        {isLogin ? 'Sign In' : 'Register'}
                    </button>
                </form>
                <div className="mt-6 text-center">
                    <p className="text-sm text-gray-400">
                        {isLogin ? "Don't have an account?" : "Already have an account?"}
                        <a 
                            href={isLogin ? "/register" : "/login"} 
                            className="font-medium text-indigo-400 hover:text-indigo-300 ml-1"
                        >
                            {isLogin ? 'Register here' : 'Sign in here'}
                        </a>
                    </p>
                </div>
            </div>
        </div>
    );
};

// --- 5. PAGE/FEATURE COMPONENTS (Transactions) ---

const CATEGORIES = ['Food', 'Bills', 'Shopping', 'Travel', 'Income', 'Other'];

const TransactionForm = () => {
    const { token } = useAuth();
    const { fetchTransactions } = useTransactions();
    const navigate = useNavigate();

    const [amount, setAmount] = useState('');
    const [description, setDescription] = useState('');
    const [category, setCategory] = useState('Other');
    const [type, setType] = useState('expense');
    const [formError, setFormError] = useState('');
    const [loading, setLoading] = useState(false);

    const handleSubmit = async (e) => {
        e.preventDefault();
        setFormError('');

        if (parseFloat(amount) <= 0 || !description) {
            setFormError('Please enter a valid amount and description.');
            return;
        }

        setLoading(true);

        try {
            await axios.post(`${BASE_URL}/transactions`, {
                amount: parseFloat(amount),
                description,
                category,
                type,
                date: new Date().toISOString()
            }, {
                headers: { Authorization: `Bearer ${token}` }
            });

            // Re-fetch transactions on the dashboard after successful addition
            fetchTransactions();

            // Clear form and navigate on success
            setAmount('');
            setDescription('');
            setCategory('Other');
            setType('expense');
            navigate('/');
        } catch (error) {
            setFormError(error.response?.data?.error || 'Failed to add transaction.');
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="p-4 pt-10 sm:p-8">
            <div className="w-full max-w-lg bg-gray-800 p-8 rounded-xl shadow-2xl border border-gray-700 mx-auto">
                <h2 className="text-3xl font-bold text-white mb-6 text-center">Add New Transaction</h2>
                {formError && (
                    <div className="bg-red-900 border border-red-700 text-white p-3 rounded-lg flex items-center space-x-2 mb-4">
                        <XCircle className="w-5 h-5" />
                        <span>{formError}</span>
                    </div>
                )}
                <form onSubmit={handleSubmit} className="space-y-4">
                    <div className="flex space-x-4">
                        <div className="w-1/2">
                            <label className="block text-sm font-medium text-gray-300">Type</label>
                            <select
                                value={type}
                                onChange={(e) => setType(e.target.value)}
                                className="mt-1 block w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500"
                                disabled={loading}
                            >
                                <option value="expense">Expense</option>
                                <option value="income">Income</option>
                            </select>
                        </div>
                        <div className="w-1/2">
                            <label className="block text-sm font-medium text-gray-300">Category</label>
                            <select
                                value={category}
                                onChange={(e) => setCategory(e.target.value)}
                                className="mt-1 block w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white focus:ring-indigo-500 focus:border-indigo-500"
                                disabled={loading}
                            >
                                {CATEGORIES.map(cat => <option key={cat} value={cat}>{cat}</option>)}
                            </select>
                        </div>
                    </div>

                    <div>
                        <label className="block text-sm font-medium text-gray-300">Amount (₹)</label>
                        <input
                            type="number"
                            value={amount}
                            onChange={(e) => setAmount(e.target.value)}
                            className="mt-1 block w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="e.g., 500.00"
                            min="0.01"
                            step="0.01"
                            required
                            disabled={loading}
                        />
                    </div>
                    <div>
                        <label className="block text-sm font-medium text-gray-300">Description</label>
                        <input
                            type="text"
                            value={description}
                            onChange={(e) => setDescription(e.target.value)}
                            className="mt-1 block w-full px-4 py-2 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:ring-indigo-500 focus:border-indigo-500"
                            placeholder="e.g., Grocery shopping, Salary deposit"
                            required
                            disabled={loading}
                        />
                    </div>

                    <button
                        type="submit"
                        className={`w-full flex justify-center py-2 px-4 border border-transparent rounded-lg shadow-sm text-sm font-medium text-white transition duration-150 ease-in-out disabled:opacity-50 ${
                            type === 'income' ? 'bg-green-600 hover:bg-green-700' : 'bg-red-600 hover:bg-red-700'
                        }`}
                        disabled={loading}
                    >
                        {loading ? <Loader className="animate-spin w-5 h-5 mr-2" /> : null}
                        {type === 'income' ? 'Record Income' : 'Record Expense'}
                    </button>
                </form>
            </div>
        </div>
    );
};

const TransactionList = () => {
    const { transactions, loading, deleteTransaction } = useTransactions();
    const [deletingId, setDeletingId] = useState(null);

    const handleDelete = async (id) => {
        setDeletingId(id);
        try {
            if(window.confirm("Are you sure you want to delete this transaction?")) {
                await deleteTransaction(id);
            }
        } catch (error) {
            console.error(error.message);
            alert("Delete failed: " + error.message);
        } finally {
            setDeletingId(null);
        }
    };

    if (loading) {
        return <div className="text-center text-gray-400 mt-8"><Loader className="animate-spin w-6 h-6 inline-block mr-2" /> Loading transactions...</div>;
    }

    if (!transactions || transactions.length === 0) {
        return <div className="text-center text-gray-500 mt-8 p-6 bg-gray-800 rounded-lg border border-gray-700">No transactions recorded yet.</div>;
    }

    return (
        <div className="mt-8 space-y-3">
            {transactions
                .sort((a, b) => new Date(b.date) - new Date(a.date))
                .map((transaction) => (
                <div
                    key={transaction._id}
                    className={`p-4 rounded-lg shadow-lg flex justify-between items-center transition-all duration-300 ${
                        transaction.type === 'income' ? 'bg-green-800/20 border-l-4 border-green-500' : 'bg-red-800/20 border-l-4 border-red-500'
                    }`}
                >
                    <div className="flex-1 min-w-0">
                        <p className="text-white font-semibold truncate">{transaction.description}</p>
                        <p className={`text-sm ${transaction.type === 'income' ? 'text-green-400' : 'text-red-400'}`}>
                            {transaction.type === 'income' ? '+' : '-'} ₹{transaction.amount.toFixed(2)} ({transaction.category})
                        </p>
                        <p className="text-xs text-gray-500 mt-1">
                            {new Date(transaction.date).toLocaleDateString()}
                        </p>
                    </div>
                    <button
                        onClick={() => handleDelete(transaction._id)}
                        className="text-gray-500 hover:text-red-500 p-2 rounded-full transition-colors disabled:opacity-50"
                        disabled={deletingId === transaction._id}
                    >
                        {deletingId === transaction._id ? <Loader className="animate-spin w-5 h-5" /> : <Trash2 className="w-5 h-5" />}
                    </button>
                </div>
            ))}
        </div>
    );
};


const Dashboard = () => {
    const { transactions, loading, error } = useTransactions();

    const stats = useMemo(() => {
        const totalIncome = transactions
            .filter(t => t.type === 'income')
            .reduce((acc, t) => acc + t.amount, 0);

        const totalExpense = transactions
            .filter(t => t.type === 'expense')
            .reduce((acc, t) => acc + t.amount, 0);

        const netSavings = totalIncome - totalExpense;

        return { totalIncome, totalExpense, netSavings };
    }, [transactions]);


    return (
        <div className="p-4 sm:p-8">
            <h1 className="text-3xl font-extrabold text-white mb-6">Your Dashboard</h1>
            
            {/* KPI Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-10">
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
                    <p className="text-sm font-medium text-gray-400">Total Income</p>
                    <p className="text-3xl font-bold text-green-400 mt-1">₹{stats.totalIncome.toFixed(2)}</p>
                </div>
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700">
                    <p className="text-sm font-medium text-gray-400">Total Expenses</p>
                    <p className="text-3xl font-bold text-red-400 mt-1">₹{stats.totalExpense.toFixed(2)}</p>
                </div>
                <div className="bg-gray-800 p-6 rounded-xl shadow-lg border border-gray-700"> 
                    <p className="text-sm font-medium text-gray-400">Net Savings</p>
                    <p className={`text-3xl font-bold mt-1 ${stats.netSavings >= 0 ? 'text-indigo-400' : 'text-yellow-400'}`}>
                        ₹{stats.netSavings.toFixed(2)}
                    </p>
                </div>
            </div>

            {/* Transaction List Section */}
            <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700">
                <h2 className="text-xl font-bold text-white mb-4 border-b border-gray-700 pb-2">Recent Transactions</h2>
                {error && <p className="text-red-500 mb-4">{error}</p>}
                <TransactionList />
            </div>
        </div>
    );
};

const Insights = () => {
    // --- Chart Data Calculation (Mock/Placeholder for Week 5) ---
    const { transactions } = useTransactions();

    const categorySpending = useMemo(() => {
        const expenseData = transactions
            .filter(t => t.type === 'expense')
            .reduce((acc, t) => {
                acc[t.category] = (acc[t.category] || 0) + t.amount;
                return acc;
            }, {});
            
        const labels = Object.keys(expenseData);
        const data = Object.values(expenseData);

        return {
            labels,
            datasets: [{
                data: data,
                backgroundColor: [
                    '#4f46e5', // Indigo
                    '#ef4444', // Red
                    '#f97316', // Orange
                    '#10b981', // Emerald
                    '#3b82f6', // Blue
                    '#a855f7', // Violet
                ],
                hoverBackgroundColor: [
                    '#6366f1',
                    '#dc2626',
                    '#ea580c',
                    '#059669',
                    '#2563eb',
                    '#9333ea',
                ],
            }],
        };
    }, [transactions]);

    const monthlyTrends = useMemo(() => {
        const monthlyData = transactions
            .filter(t => t.type === 'expense')
            .reduce((acc, t) => {
                const monthYear = new Date(t.date).toLocaleDateString('en-US', { year: 'numeric', month: 'short' });
                acc[monthYear] = (acc[monthYear] || 0) + t.amount;
                return acc;
            }, {});

        const labels = Object.keys(monthlyData).sort((a, b) => new Date(a) - new Date(b));
        const data = labels.map(label => monthlyData[label]);

        return {
            labels,
            datasets: [
                {
                    label: 'Monthly Expense (₹)',
                    data: data,
                    borderColor: '#4f46e5',
                    backgroundColor: 'rgba(79, 70, 229, 0.1)',
                    tension: 0.4,
                    fill: true,
                },
            ],
        };
    }, [transactions]);

    const chartOptions = {
        responsive: true,
        maintainAspectRatio: false,
        plugins: {
            legend: {
                position: 'top',
                labels: {
                    color: '#ccc',
                },
            },
            title: {
                display: false,
            },
        },
        scales: {
            y: {
                ticks: {
                    color: '#ccc',
                },
                grid: {
                    color: 'rgba(255, 255, 255, 0.1)',
                }
            },
            x: {
                ticks: {
                    color: '#ccc',
                },
                grid: {
                    color: 'rgba(255, 255, 255, 0.1)',
                }
            }
        }
    };


    return (
        <div className="p-4 sm:p-8 text-white">
            <h1 className="text-3xl font-extrabold mb-6">Spending Insights (Week 5 Goal)</h1>
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-10">
                {/* Forecast Card (Week 6) */}
                <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-indigo-600/50 lg:col-span-1">
                    <p className="text-sm font-medium text-indigo-400">Estimated Next Month Expense (ML)</p>
                    <p className="text-4xl font-bold text-indigo-300 mt-2">₹19,000</p>
                    <p className="text-xs text-gray-400 mt-2">Based on linear regression prediction (Mock data for now).</p>
                </div>

                {/* Pie Chart (Category Breakdown) */}
                <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700 lg:col-span-2 h-96">
                    <h2 className="text-xl font-bold text-white mb-4">Category Breakdown</h2>
                    <div className="h-80">
                        <Pie data={categorySpending} options={{ responsive: true, maintainAspectRatio: false }} />
                    </div>
                </div>
            </div>
            
            {/* Line Chart (Monthly Trends) */}
            <div className="bg-gray-800 p-6 rounded-xl shadow-2xl border border-gray-700 h-96">
                <h2 className="text-xl font-bold text-white mb-4">Monthly Spending Trend</h2>
                <div className="h-80">
                    <Line data={monthlyTrends} options={chartOptions} />
                </div>
            </div>
        </div>
    );
};

const AppContent = () => {
    const location = useLocation();

    // Check if the current path is a public auth page
    const isAuthPage = location.pathname === '/login' || location.pathname === '/register';

    return (
        <div className="min-h-screen bg-gray-900">
            {!isAuthPage && <Navbar />}
            <main className={!isAuthPage ? "pt-16 max-w-7xl mx-auto" : ""}>
                <Routes>
                    <Route path="/login" element={<AuthForm type="login" />} />
                    <Route path="/register" element={<AuthForm type="register" />} />
                    
                    <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
                    <Route path="/add-transaction" element={<ProtectedRoute><TransactionForm /></ProtectedRoute>} />
                    <Route path="/insights" element={<ProtectedRoute><Insights /></ProtectedRoute>} />
                </Routes>
            </main>
        </div>
    );
};

// --- MAIN APP COMPONENT ---
export default function App() {
    return (
        <AuthContextProvider>
            <AppContent />
        </AuthContextProvider>
    );
}
