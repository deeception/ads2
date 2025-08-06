import React, { useState, useEffect, useRef } from 'react';
import axios from 'axios';
import Select from 'react-select';
import { motion, AnimatePresence } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { 
  TrendingUp, 
  TrendingDown, 
  DollarSign, 
  BarChart3, 
  NewspaperIcon, 
  Brain, 
  Settings,
  Trash2,
  AlertCircle,
  Target,
  BookOpen,
  Home,
  Search,
  Play,
  Award,
  Eye,
  RefreshCw,
  Plus,
  Star,
  Activity,
  Globe,
  Users,
  Zap,
  Shield,
  Lightbulb
} from 'lucide-react';
import { Line, Doughnut } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement,
} from 'chart.js';
import './App.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
  ArcElement
);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

// Currency options
const CURRENCY_OPTIONS = [
  { value: 'USD', label: '$ USD', flag: '🇺🇸' },
  { value: 'EUR', label: '€ EUR', flag: '🇪🇺' },
  { value: 'GBP', label: '£ GBP', flag: '🇬🇧' }
];

// Animation variants
const pageVariants = {
  initial: { opacity: 0, y: 20 },
  in: { opacity: 1, y: 0 },
  out: { opacity: 0, y: -20 }
};

const pageTransition = {
  type: 'tween',
  ease: 'anticipate',
  duration: 0.5
};

const cardVariants = {
  hidden: { opacity: 0, scale: 0.8 },
  visible: { opacity: 1, scale: 1, transition: { duration: 0.5 } },
  hover: { scale: 1.02, transition: { duration: 0.2 } }
};

const listVariants = {
  hidden: { opacity: 0 },
  visible: { 
    opacity: 1,
    transition: { staggerChildren: 0.1 }
  }
};

const itemVariants = {
  hidden: { opacity: 0, x: -20 },
  visible: { opacity: 1, x: 0 }
};

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [showWelcome, setShowWelcome] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [portfolio, setPortfolio] = useState([]);
  const [loading, setLoading] = useState(false);
  const [portfolioSummary, setPortfolioSummary] = useState(null);
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [news, setNews] = useState([]);
  const [learningContent, setLearningContent] = useState([]);
  const [personalizedLearning, setPersonalizedLearning] = useState([]);
  const [userName, setUserName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [searchResults, setSearchResults] = useState([]);
  const [selectedStock, setSelectedStock] = useState(null);
  const [stockQuantity, setStockQuantity] = useState('');
  const [stockPrice, setStockPrice] = useState('');
  const [newsSearchResults, setNewsSearchResults] = useState([]);
  const [selectedNewsStock, setSelectedNewsStock] = useState(null);
  
  const priceUpdateInterval = useRef(null);

  // Load user preferences and show splash
  useEffect(() => {
    const timer = setTimeout(() => {
      setShowSplash(false);
      const savedName = localStorage.getItem('userName');
      const savedCurrency = localStorage.getItem('currency');
      
      if (savedName) {
        setUserName(savedName);
        setCurrency(savedCurrency || 'USD');
      } else {
        setShowWelcome(true);
      }
    }, 3000);

    return () => clearTimeout(timer);
  }, []);

  // Fetch initial data and setup real-time updates
  useEffect(() => {
    if (!showSplash && !showWelcome && userName) {
      fetchPortfolio();
      fetchNews();
      fetchLearningContent();
      startPriceUpdates();
    }

    return () => {
      if (priceUpdateInterval.current) {
        clearInterval(priceUpdateInterval.current);
      }
    };
  }, [showSplash, showWelcome, userName]);

  const startPriceUpdates = () => {
    priceUpdateInterval.current = setInterval(() => {
      if (portfolio.stocks && portfolio.stocks.length > 0) {
        fetchPortfolio();
      }
    }, 10000); // Update every 10 seconds
  };

  const fetchPortfolio = async () => {
    try {
      const response = await axios.get(`${API}/portfolio`);
      setPortfolio(response.data);
      
      // Get AI summary if portfolio has stocks
      if (response.data.stocks && response.data.stocks.length > 0) {
        const portfolioData = response.data.stocks.map(stock => ({
          ticker: stock.ticker,
          quantity: stock.quantity,
          buy_price: stock.buy_price,
          current_price: stock.current_price
        }));
        getPortfolioSummary(portfolioData);
      }
    } catch (error) {
      console.error('Error fetching portfolio:', error);
    }
  };

  const searchStocks = async (query) => {
    if (!query || query.length < 2) {
      setSearchResults([]);
      return;
    }

    try {
      const response = await axios.get(`${API}/stock/search/${query}`);
      const results = response.data.results.map(stock => ({
        value: stock.ticker,
        label: `${stock.ticker} - ${stock.name}`,
        ticker: stock.ticker,
        name: stock.name,
        type: stock.type,
        currency: stock.currency
      }));
      setSearchResults(results);
    } catch (error) {
      console.error('Error searching stocks:', error);
    }
  };

  const addStock = async (e) => {
    e.preventDefault();
    if (!selectedStock || !stockQuantity || !stockPrice) return;

    try {
      setLoading(true);
      await axios.post(`${API}/portfolio`, {
        ticker: selectedStock.ticker,
        quantity: parseInt(stockQuantity),
        buy_price: parseFloat(stockPrice)
      });
      
      setSelectedStock(null);
      setStockQuantity('');
      setStockPrice('');
      await fetchPortfolio();
    } catch (error) {
      console.error('Error adding stock:', error);
    } finally {
      setLoading(false);
    }
  };

  const removeStock = async (stockId) => {
    try {
      await axios.delete(`${API}/portfolio/${stockId}`);
      await fetchPortfolio();
    } catch (error) {
      console.error('Error removing stock:', error);
    }
  };

  const getPortfolioSummary = async (portfolioData) => {
    try {
      const response = await axios.post(`${API}/portfolio/summary`, {
        portfolio: portfolioData
      });
      setPortfolioSummary(response.data);
    } catch (error) {
      console.error('Error getting portfolio summary:', error);
    }
  };

  const getAIAnalysis = async () => {
    if (!portfolio.stocks || portfolio.stocks.length === 0) return;

    try {
      setLoading(true);
      const portfolioData = portfolio.stocks.map(stock => ({
        ticker: stock.ticker,
        quantity: stock.quantity,
        buy_price: stock.buy_price,
        current_price: stock.current_price
      }));

      const response = await axios.post(`${API}/analysis`, {
        portfolio: portfolioData
      });
      
      setAiAnalysis(response.data);
    } catch (error) {
      console.error('Error getting AI analysis:', error);
    } finally {
      setLoading(false);
    }
  };

  const getStockSuggestions = async () => {
    if (!portfolio.stocks || portfolio.stocks.length === 0) return;

    try {
      setLoading(true);
      const portfolioData = portfolio.stocks.map(stock => ({
        ticker: stock.ticker,
        quantity: stock.quantity,
        buy_price: stock.buy_price
      }));

      const response = await axios.post(`${API}/suggestions`, {
        portfolio: portfolioData
      });
      
      setSuggestions(response.data.suggestions || []);
    } catch (error) {
      console.error('Error getting suggestions:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchNews = async (ticker = null) => {
    try {
      const url = ticker ? `${API}/news?ticker=${ticker}` : `${API}/news`;
      const response = await axios.get(url);
      if (ticker) {
        setNewsSearchResults(response.data.news || []);
      } else {
        // Get news for portfolio stocks
        if (portfolio.stocks && portfolio.stocks.length > 0) {
          const portfolioTickers = portfolio.stocks.map(s => s.ticker).join(',');
          const portfolioResponse = await axios.get(`${API}/news?ticker=${portfolioTickers}`);
          setNews(portfolioResponse.data.news || []);
        } else {
          setNews(response.data.news || []);
        }
      }
    } catch (error) {
      console.error('Error fetching news:', error);
    }
  };

  const fetchLearningContent = async () => {
    try {
      const response = await axios.get(`${API}/learning`);
      setLearningContent(response.data.topics || []);
    } catch (error) {
      console.error('Error fetching learning content:', error);
    }
  };

  const getPersonalizedLearning = async () => {
    if (!portfolio.stocks || portfolio.stocks.length === 0) return;

    try {
      const portfolioData = portfolio.stocks.map(stock => ({
        ticker: stock.ticker,
        quantity: stock.quantity,
        buy_price: stock.buy_price
      }));

      const response = await axios.post(`${API}/learning/personalized`, {
        portfolio: portfolioData
      });
      
      setPersonalizedLearning(response.data.recommendations || []);
    } catch (error) {
      console.error('Error getting personalized learning:', error);
    }
  };

  const saveUserPreferences = (name, curr) => {
    setUserName(name);
    setCurrency(curr);
    localStorage.setItem('userName', name);
    localStorage.setItem('currency', curr);
    setShowWelcome(false);
  };

  const formatCurrency = (amount) => {
    const symbol = currency === 'EUR' ? '€' : currency === 'GBP' ? '£' : '$';
    return `${symbol}${amount.toFixed(2)}`;
  };

  const getPortfolioChartData = () => {
    if (!portfolio.stocks || portfolio.stocks.length === 0) return null;

    return {
      labels: portfolio.stocks.map(stock => stock.ticker),
      datasets: [
        {
          label: 'Current Value',
          data: portfolio.stocks.map(stock => stock.quantity * (stock.current_price || stock.buy_price)),
          borderColor: '#1877f2',
          backgroundColor: 'rgba(24, 119, 242, 0.1)',
          tension: 0.4,
          fill: true,
        },
        {
          label: 'Invested Value',
          data: portfolio.stocks.map(stock => stock.quantity * stock.buy_price),
          borderColor: '#42a5f5',
          backgroundColor: 'rgba(66, 165, 245, 0.1)',
          tension: 0.4,
          fill: true,
        },
      ],
    };
  };

  const getPortfolioDoughnutData = () => {
    if (!portfolio.stocks || portfolio.stocks.length === 0) return null;

    return {
      labels: portfolio.stocks.map(stock => stock.ticker),
      datasets: [
        {
          data: portfolio.stocks.map(stock => stock.quantity * (stock.current_price || stock.buy_price)),
          backgroundColor: [
            '#1877f2', '#42a5f5', '#66bb6a', '#ffa726', '#ef5350',
            '#ab47bc', '#26c6da', '#d4e157', '#ff7043', '#8d6e63'
          ],
          borderWidth: 0,
        },
      ],
    };
  };

  // Splash Screen Component
  if (showSplash) {
    return (
      <div className="splash-screen">
        <motion.div
          initial={{ scale: 0 }}
          animate={{ scale: 1 }}
          transition={{ duration: 1, ease: "easeOut" }}
          className="splash-content"
        >
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
            className="splash-logo"
          >
            <Activity className="w-16 h-16 text-blue-600" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.5 }}
            className="splash-title"
          >
            ADS
          </motion.h1>
          <motion.p
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            transition={{ delay: 1 }}
            className="splash-subtitle"
          >
            Analytics • Data • Stock
          </motion.p>
          <motion.div
            initial={{ width: 0 }}
            animate={{ width: "200px" }}
            transition={{ delay: 1.5, duration: 1 }}
            className="splash-loader"
          />
        </motion.div>
      </div>
    );
  }

  // Welcome Screen Component
  if (showWelcome) {
    return (
      <motion.div
        initial="initial"
        animate="in"
        exit="out"
        variants={pageVariants}
        transition={pageTransition}
        className="welcome-screen"
      >
        <div className="welcome-content">
          <motion.div
            initial={{ scale: 0 }}
            animate={{ scale: 1 }}
            transition={{ delay: 0.2, duration: 0.5 }}
            className="welcome-logo"
          >
            <Activity className="w-20 h-20 text-blue-600" />
          </motion.div>
          <motion.h1
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.4 }}
            className="welcome-title"
          >
            Welcome to ADS
          </motion.h1>
          <motion.p
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.6 }}
            className="welcome-subtitle"
          >
            Your AI-Powered Investment Assistant
          </motion.p>
          
          <motion.form
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.8 }}
            onSubmit={(e) => {
              e.preventDefault();
              const name = e.target.name.value;
              const curr = e.target.currency.value;
              if (name) saveUserPreferences(name, curr);
            }}
            className="welcome-form"
          >
            <div className="form-group">
              <label>What's your name?</label>
              <input
                type="text"
                name="name"
                placeholder="Enter your name"
                required
                className="form-input"
              />
            </div>
            
            <div className="form-group">
              <label>Preferred Currency</label>
              <select name="currency" className="form-select">
                <option value="USD">🇺🇸 USD ($)</option>
                <option value="EUR">🇪🇺 EUR (€)</option>
                <option value="GBP">🇬🇧 GBP (£)</option>
              </select>
            </div>
            
            <motion.button
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              type="submit"
              className="btn-primary"
            >
              Get Started <Zap className="w-4 h-4 ml-2" />
            </motion.button>
          </motion.form>
        </div>
      </motion.div>
    );
  }

  return (
    <div className="app-container">
      {/* Header */}
      <header className="app-header">
        <div className="header-content">
          <div className="header-left">
            <motion.div
              whileHover={{ scale: 1.1 }}
              className="logo-container"
            >
              <Activity className="w-8 h-8 text-blue-600" />
              <div className="logo-text">
                <h1 className="logo-title">ADS</h1>
                <p className="logo-subtitle">Portfolio Manager</p>
              </div>
            </motion.div>
          </div>
          
          <div className="header-right">
            <div className="currency-selector">
              <Select
                value={CURRENCY_OPTIONS.find(opt => opt.value === currency)}
                onChange={(selected) => {
                  setCurrency(selected.value);
                  localStorage.setItem('currency', selected.value);
                }}
                options={CURRENCY_OPTIONS}
                className="currency-select"
                classNamePrefix="select"
                isSearchable={false}
                formatOptionLabel={(option) => (
                  <div className="currency-option">
                    <span className="currency-flag">{option.flag}</span>
                    <span>{option.label}</span>
                  </div>
                )}
              />
            </div>
            
            <div className="user-info">
              <div className="user-avatar">
                <Users className="w-5 h-5 text-blue-600" />
              </div>
              <div className="user-details">
                <p className="user-name">Welcome, {userName}</p>
                <p className="user-status">
                  <span className="status-dot"></span>
                  Live Updates
                </p>
              </div>
            </div>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="app-nav">
        <div className="nav-content">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Home },
            { id: 'portfolio', label: 'Portfolio', icon: BarChart3 },
            { id: 'analysis', label: 'AI Analysis', icon: Brain },
            { id: 'suggestions', label: 'Suggestions', icon: Target },
            { id: 'news', label: 'News', icon: NewspaperIcon },
            { id: 'learning', label: 'Learning', icon: BookOpen },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map(({ id, label, icon: Icon }) => (
            <motion.button
              key={id}
              whileHover={{ scale: 1.05 }}
              whileTap={{ scale: 0.95 }}
              onClick={() => setActiveTab(id)}
              className={`nav-button ${activeTab === id ? 'nav-button-active' : ''}`}
            >
              <Icon className="w-4 h-4" />
              <span>{label}</span>
              {activeTab === id && <motion.div layoutId="activeTab" className="nav-indicator" />}
            </motion.button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="app-main">
        <AnimatePresence mode="wait">
          {/* Dashboard Tab */}
          {activeTab === 'dashboard' && (
            <motion.div
              key="dashboard"
              initial="initial"
              animate="in"
              exit="out"
              variants={pageVariants}
              transition={pageTransition}
              className="page-content"
            >
              {/* AI Portfolio Summary */}
              {portfolioSummary && (
                <motion.div
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  whileHover="hover"
                  className="ai-summary-card"
                >
                  <div className="ai-summary-header">
                    <Brain className="w-6 h-6 text-blue-600" />
                    <h3>AI Portfolio Summary</h3>
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 2, repeat: Infinity, ease: "linear" }}
                    >
                      <RefreshCw className="w-4 h-4 text-blue-400" />
                    </motion.div>
                  </div>
                  <p className="ai-summary-text">{portfolioSummary.summary}</p>
                  
                  <div className="performance-indicators">
                    {portfolioSummary.top_winners.length > 0 && (
                      <div className="performance-section">
                        <h4 className="performance-title">
                          <TrendingUp className="w-4 h-4 text-green-500" />
                          Top Performers
                        </h4>
                        <div className="performance-list">
                          {portfolioSummary.top_winners.slice(0, 3).map((stock, index) => (
                            <div key={stock.ticker} className="performance-item winner">
                              <span className="performance-rank">{index + 1}</span>
                              <span className="performance-ticker">{stock.ticker}</span>
                              <span className="performance-value">
                                +{stock.percentage.toFixed(1)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {portfolioSummary.top_losers.length > 0 && (
                      <div className="performance-section">
                        <h4 className="performance-title">
                          <TrendingDown className="w-4 h-4 text-red-500" />
                          Needs Attention
                        </h4>
                        <div className="performance-list">
                          {portfolioSummary.top_losers.slice(0, 3).map((stock, index) => (
                            <div key={stock.ticker} className="performance-item loser">
                              <span className="performance-rank">{index + 1}</span>
                              <span className="performance-ticker">{stock.ticker}</span>
                              <span className="performance-value">
                                {stock.percentage.toFixed(1)}%
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}
                  </div>
                </motion.div>
              )}

              {/* Portfolio Summary Cards */}
              {portfolio.stocks && portfolio.stocks.length > 0 && (
                <motion.div
                  variants={listVariants}
                  initial="hidden"
                  animate="visible"
                  className="summary-cards"
                >
                  <motion.div variants={itemVariants} className="summary-card">
                    <div className="card-icon">
                      <DollarSign className="w-6 h-6 text-blue-600" />
                    </div>
                    <div className="card-content">
                      <p className="card-label">Total Value</p>
                      <p className="card-value">
                        {formatCurrency(portfolio.total_value || 0)}
                      </p>
                      <div className="card-trend">
                        <Activity className="w-4 h-4 text-green-500" />
                        <span>Live</span>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div variants={itemVariants} className="summary-card">
                    <div className="card-icon">
                      {(portfolio.total_gain_loss || 0) >= 0 ? 
                        <TrendingUp className="w-6 h-6 text-green-500" /> : 
                        <TrendingDown className="w-6 h-6 text-red-500" />
                      }
                    </div>
                    <div className="card-content">
                      <p className="card-label">Gain/Loss</p>
                      <p className={`card-value ${
                        (portfolio.total_gain_loss || 0) >= 0 ? 'text-green-600' : 'text-red-600'
                      }`}>
                        {formatCurrency(portfolio.total_gain_loss || 0)}
                      </p>
                      <div className="card-trend">
                        <span className={`trend-badge ${
                          (portfolio.total_gain_loss_percentage || 0) >= 0 ? 'trend-up' : 'trend-down'
                        }`}>
                          {(portfolio.total_gain_loss_percentage || 0).toFixed(2)}%
                        </span>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div variants={itemVariants} className="summary-card">
                    <div className="card-icon">
                      <BarChart3 className="w-6 h-6 text-purple-600" />
                    </div>
                    <div className="card-content">
                      <p className="card-label">Stocks Owned</p>
                      <p className="card-value">{portfolio.stocks.length}</p>
                      <div className="card-trend">
                        <Eye className="w-4 h-4 text-blue-500" />
                        <span>Monitored</span>
                      </div>
                    </div>
                  </motion.div>

                  <motion.div variants={itemVariants} className="summary-card">
                    <div className="card-icon">
                      <Award className="w-6 h-6 text-orange-600" />
                    </div>
                    <div className="card-content">
                      <p className="card-label">Best Performer</p>
                      <p className="card-value">
                        {portfolioSummary?.top_winners[0]?.ticker || 'N/A'}
                      </p>
                      <div className="card-trend">
                        <Star className="w-4 h-4 text-yellow-500" />
                        <span>Winner</span>
                      </div>
                    </div>
                  </motion.div>
                </motion.div>
              )}

              {/* Charts Section */}
              {portfolio.stocks && portfolio.stocks.length > 0 && (
                <div className="charts-section">
                  <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    whileHover="hover"
                    className="chart-card"
                  >
                    <h3 className="chart-title">Portfolio Performance</h3>
                    {getPortfolioChartData() && (
                      <Line 
                        data={getPortfolioChartData()} 
                        options={{
                          responsive: true,
                          plugins: {
                            legend: {
                              position: 'top',
                              labels: { 
                                color: '#1f2937',
                                usePointStyle: true,
                                padding: 20
                              }
                            },
                          },
                          scales: {
                            x: { 
                              ticks: { color: '#6b7280' },
                              grid: { color: 'rgba(107, 114, 128, 0.1)' }
                            },
                            y: { 
                              ticks: { color: '#6b7280' },
                              grid: { color: 'rgba(107, 114, 128, 0.1)' }
                            },
                          },
                        }}
                      />
                    )}
                  </motion.div>

                  <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    whileHover="hover"
                    className="chart-card"
                  >
                    <h3 className="chart-title">Asset Allocation</h3>
                    {getPortfolioDoughnutData() && (
                      <Doughnut 
                        data={getPortfolioDoughnutData()} 
                        options={{
                          responsive: true,
                          plugins: {
                            legend: {
                              position: 'right',
                              labels: { 
                                color: '#1f2937',
                                usePointStyle: true,
                                padding: 15
                              }
                            },
                          },
                        }}
                      />
                    )}
                  </motion.div>
                </div>
              )}

              {/* Quick Actions */}
              <motion.div
                variants={listVariants}
                initial="hidden"
                animate="visible"
                className="quick-actions"
              >
                <h3 className="section-title">Quick Actions</h3>
                <div className="action-buttons">
                  <motion.button
                    variants={itemVariants}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('portfolio')}
                    className="action-button primary"
                  >
                    <Plus className="w-5 h-5" />
                    <span>Add Stock</span>
                  </motion.button>
                  
                  <motion.button
                    variants={itemVariants}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('analysis')}
                    className="action-button success"
                  >
                    <Brain className="w-5 h-5" />
                    <span>AI Analysis</span>
                  </motion.button>
                  
                  <motion.button
                    variants={itemVariants}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('suggestions')}
                    className="action-button warning"
                  >
                    <Target className="w-5 h-5" />
                    <span>Get Suggestions</span>
                  </motion.button>
                  
                  <motion.button
                    variants={itemVariants}
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('learning')}
                    className="action-button info"
                  >
                    <BookOpen className="w-5 h-5" />
                    <span>Learn</span>
                  </motion.button>
                </div>
              </motion.div>

              {/* Empty State */}
              {(!portfolio.stocks || portfolio.stocks.length === 0) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="empty-state"
                >
                  <Activity className="w-16 h-16 text-blue-300 mx-auto mb-4" />
                  <h3 className="empty-title">Start Building Your Portfolio</h3>
                  <p className="empty-description">
                    Add your first stock to begin tracking your investments with AI-powered insights.
                  </p>
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => setActiveTab('portfolio')}
                    className="btn-primary"
                  >
                    <Plus className="w-4 h-4 mr-2" />
                    Add Your First Stock
                  </motion.button>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Portfolio Tab */}
          {activeTab === 'portfolio' && (
            <motion.div
              key="portfolio"
              initial="initial"
              animate="in"
              exit="out"
              variants={pageVariants}
              transition={pageTransition}
              className="page-content"
            >
              <div className="page-header">
                <h2 className="page-title">Portfolio Manager</h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={fetchPortfolio}
                  className="btn-secondary"
                  disabled={loading}
                >
                  <RefreshCw className={`w-4 h-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
                  {loading ? 'Refreshing...' : 'Refresh'}
                </motion.button>
              </div>

              {/* Add Stock Form */}
              <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                whileHover="hover"
                className="form-card"
              >
                <h3 className="form-title">
                  <Search className="w-5 h-5 text-blue-600" />
                  Add New Stock
                </h3>
                <form onSubmit={addStock} className="stock-form">
                  <div className="form-row">
                    <div className="form-group">
                      <label>Search Stock</label>
                      <Select
                        value={selectedStock}
                        onChange={setSelectedStock}
                        onInputChange={searchStocks}
                        options={searchResults}
                        placeholder="Type to search (e.g., Netflix, Apple)..."
                        className="stock-search"
                        classNamePrefix="select"
                        isClearable
                        isSearchable
                        loadingMessage={() => "Searching..."}
                        noOptionsMessage={() => "Type to search for stocks"}
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Quantity</label>
                      <input
                        type="number"
                        value={stockQuantity}
                        onChange={(e) => setStockQuantity(e.target.value)}
                        placeholder="Number of shares"
                        className="form-input"
                        required
                      />
                    </div>
                    
                    <div className="form-group">
                      <label>Purchase Price</label>
                      <input
                        type="number"
                        step="0.01"
                        value={stockPrice}
                        onChange={(e) => setStockPrice(e.target.value)}
                        placeholder="Price per share"
                        className="form-input"
                        required
                      />
                    </div>
                    
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      type="submit"
                      className="btn-primary"
                      disabled={loading || !selectedStock}
                    >
                      <Plus className="w-4 h-4 mr-2" />
                      {loading ? 'Adding...' : 'Add Stock'}
                    </motion.button>
                  </div>
                </form>
              </motion.div>

              {/* Portfolio Table */}
              <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="table-card"
              >
                <div className="table-header">
                  <h3 className="table-title">Your Holdings</h3>
                  {portfolio.stocks && portfolio.stocks.length > 0 && (
                    <div className="live-indicator">
                      <motion.div
                        animate={{ opacity: [1, 0.5, 1] }}
                        transition={{ duration: 2, repeat: Infinity }}
                        className="live-dot"
                      />
                      <span>Live Updates</span>
                    </div>
                  )}
                </div>
                
                {portfolio.stocks && portfolio.stocks.length > 0 ? (
                  <div className="table-container">
                    <table className="portfolio-table">
                      <thead>
                        <tr>
                          <th>Stock</th>
                          <th>Quantity</th>
                          <th>Purchase Price</th>
                          <th>Current Price</th>
                          <th>Gain/Loss</th>
                          <th>Performance</th>
                          <th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {portfolio.stocks.map((stock, index) => {
                          const gainLoss = (stock.current_price - stock.buy_price) * stock.quantity;
                          const percentage = ((stock.current_price - stock.buy_price) / stock.buy_price) * 100;
                          return (
                            <motion.tr
                              key={stock.id}
                              initial={{ opacity: 0, x: -20 }}
                              animate={{ opacity: 1, x: 0 }}
                              transition={{ delay: index * 0.1 }}
                              className="table-row"
                            >
                              <td className="stock-cell">
                                <div className="stock-info">
                                  <span className="stock-ticker">{stock.ticker}</span>
                                  <span className="stock-name">{stock.company_name || stock.ticker}</span>
                                </div>
                              </td>
                              <td>{stock.quantity}</td>
                              <td>{formatCurrency(stock.buy_price)}</td>
                              <td className="current-price">
                                {formatCurrency(stock.current_price || stock.buy_price)}
                                <motion.div
                                  animate={{ opacity: [0, 1, 0] }}
                                  transition={{ duration: 1, repeat: Infinity }}
                                  className="price-indicator"
                                />
                              </td>
                              <td className={`gain-loss ${gainLoss >= 0 ? 'profit' : 'loss'}`}>
                                {formatCurrency(gainLoss)}
                              </td>
                              <td>
                                <div className={`performance-badge ${percentage >= 0 ? 'positive' : 'negative'}`}>
                                  {percentage >= 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                                  {percentage.toFixed(2)}%
                                </div>
                              </td>
                              <td>
                                <motion.button
                                  whileHover={{ scale: 1.1 }}
                                  whileTap={{ scale: 0.9 }}
                                  onClick={() => removeStock(stock.id)}
                                  className="delete-button"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </motion.button>
                              </td>
                            </motion.tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                ) : (
                  <div className="empty-table">
                    <AlertCircle className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                    <h3 className="empty-title">No stocks in your portfolio</h3>
                    <p className="empty-description">Search and add your first stock to get started!</p>
                  </div>
                )}
              </motion.div>
            </motion.div>
          )}

          {/* Learning Tab */}
          {activeTab === 'learning' && (
            <motion.div
              key="learning"
              initial="initial"
              animate="in"
              exit="out"
              variants={pageVariants}
              transition={pageTransition}
              className="page-content"
            >
              <div className="page-header">
                <h2 className="page-title">Investment Learning Center</h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={getPersonalizedLearning}
                  className="btn-secondary"
                  disabled={!portfolio.stocks || portfolio.stocks.length === 0}
                >
                  <Lightbulb className="w-4 h-4 mr-2" />
                  Get Personal Recommendations
                </motion.button>
              </div>

              {/* Personalized Learning Recommendations */}
              {personalizedLearning && personalizedLearning.length > 0 && (
                <motion.div
                  variants={cardVariants}
                  initial="hidden"
                  animate="visible"
                  className="personalized-learning"
                >
                  <h3 className="section-title">
                    <Brain className="w-5 h-5 text-blue-600" />
                    AI Recommendations for You
                  </h3>
                  <div className="recommendations-grid">
                    {personalizedLearning.map((rec, index) => (
                      <motion.div
                        key={index}
                        variants={itemVariants}
                        className="recommendation-card"
                      >
                        <h4 className="rec-title">{rec.topic}</h4>
                        <p className="rec-relevance">{rec.relevance}</p>
                        <div className="rec-concepts">
                          <span className="concepts-label">Key Concepts:</span>
                          <span className="concepts-text">{rec.concepts}</span>
                        </div>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Learning Topics */}
              <motion.div
                variants={listVariants}
                initial="hidden"
                animate="visible"
                className="learning-topics"
              >
                {learningContent.map((topic, index) => (
                  <motion.div
                    key={topic.id}
                    variants={itemVariants}
                    className="topic-card"
                  >
                    <div className="topic-header">
                      <h3 className="topic-title">{topic.title}</h3>
                      <p className="topic-description">{topic.description}</p>
                    </div>
                    
                    <div className="videos-grid">
                      {topic.videos.map((video, vidIndex) => (
                        <motion.div
                          key={vidIndex}
                          whileHover={{ scale: 1.02 }}
                          className="video-card"
                        >
                          <div className="video-thumbnail">
                            <img
                              src={`https://img.youtube.com/vi/${video.youtube_id}/maxresdefault.jpg`}
                              alt={video.title}
                              className="thumbnail-image"
                            />
                            <div className="play-overlay">
                              <Play className="w-8 h-8 text-white" />
                            </div>
                          </div>
                          <div className="video-info">
                            <h4 className="video-title">{video.title}</h4>
                            <p className="video-duration">
                              <Eye className="w-4 h-4" />
                              {video.duration}
                            </p>
                            <motion.a
                              whileHover={{ scale: 1.05 }}
                              whileTap={{ scale: 0.95 }}
                              href={`https://youtube.com/watch?v=${video.youtube_id}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="watch-button"
                            >
                              <Play className="w-4 h-4 mr-1" />
                              Watch Now
                            </motion.a>
                          </div>
                        </motion.div>
                      ))}
                    </div>
                  </motion.div>
                ))}
              </motion.div>
            </motion.div>
          )}

          {/* News Tab */}
          {activeTab === 'news' && (
            <motion.div
              key="news"
              initial="initial"
              animate="in"
              exit="out"
              variants={pageVariants}
              transition={pageTransition}
              className="page-content"
            >
              <div className="page-header">
                <h2 className="page-title">Financial News</h2>
                <div className="news-controls">
                  <Select
                    value={selectedNewsStock}
                    onChange={(selected) => {
                      setSelectedNewsStock(selected);
                      if (selected) {
                        fetchNews(selected.value);
                      } else {
                        setNewsSearchResults([]);
                      }
                    }}
                    onInputChange={searchStocks}
                    options={searchResults}
                    placeholder="Search news for specific stock..."
                    className="news-search"
                    classNamePrefix="select"
                    isClearable
                    isSearchable
                  />
                  <motion.button
                    whileHover={{ scale: 1.05 }}
                    whileTap={{ scale: 0.95 }}
                    onClick={() => fetchNews()}
                    className="btn-secondary"
                  >
                    <RefreshCw className="w-4 h-4 mr-2" />
                    Refresh
                  </motion.button>
                </div>
              </div>

              {/* Portfolio News */}
              {news && news.length > 0 && (
                <motion.div
                  variants={listVariants}
                  initial="hidden"
                  animate="visible"
                  className="news-section"
                >
                  <h3 className="section-title">
                    <NewspaperIcon className="w-5 h-5 text-blue-600" />
                    Portfolio Related News
                  </h3>
                  <div className="news-grid">
                    {news.map((article, index) => (
                      <motion.div
                        key={index}
                        variants={itemVariants}
                        whileHover={{ scale: 1.02 }}
                        className="news-card"
                      >
                        <div className="news-header">
                          <span className="news-source">{article.source}</span>
                          <span className="news-date">
                            {new Date(article.published_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="news-title">{article.title}</h4>
                        <p className="news-description">{article.description}</p>
                        <motion.a
                          whileHover={{ scale: 1.05 }}
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="news-link"
                        >
                          Read More <Globe className="w-4 h-4 ml-1" />
                        </motion.a>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Specific Stock News */}
              {newsSearchResults && newsSearchResults.length > 0 && (
                <motion.div
                  variants={listVariants}
                  initial="hidden"
                  animate="visible"
                  className="news-section"
                >
                  <h3 className="section-title">
                    <Target className="w-5 h-5 text-blue-600" />
                    {selectedNewsStock?.label} News
                  </h3>
                  <div className="news-grid">
                    {newsSearchResults.map((article, index) => (
                      <motion.div
                        key={index}
                        variants={itemVariants}
                        whileHover={{ scale: 1.02 }}
                        className="news-card"
                      >
                        <div className="news-header">
                          <span className="news-source">{article.source}</span>
                          <span className="news-date">
                            {new Date(article.published_at).toLocaleDateString()}
                          </span>
                        </div>
                        <h4 className="news-title">{article.title}</h4>
                        <p className="news-description">{article.description}</p>
                        <motion.a
                          whileHover={{ scale: 1.05 }}
                          href={article.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="news-link"
                        >
                          Read More <Globe className="w-4 h-4 ml-1" />
                        </motion.a>
                      </motion.div>
                    ))}
                  </div>
                </motion.div>
              )}

              {/* Empty State */}
              {(!news || news.length === 0) && (!newsSearchResults || newsSearchResults.length === 0) && (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="empty-state"
                >
                  <NewspaperIcon className="w-16 h-16 text-blue-300 mx-auto mb-4" />
                  <h3 className="empty-title">No news available</h3>
                  <p className="empty-description">
                    Add stocks to your portfolio to see relevant financial news, or search for specific stock news above.
                  </p>
                </motion.div>
              )}
            </motion.div>
          )}

          {/* AI Analysis Tab */}
          {activeTab === 'analysis' && (
            <motion.div
              key="analysis"
              initial="initial"
              animate="in"
              exit="out"
              variants={pageVariants}
              transition={pageTransition}
              className="page-content"
            >
              <div className="page-header">
                <h2 className="page-title">AI Portfolio Analysis</h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={getAIAnalysis}
                  className="btn-primary"
                  disabled={loading || !portfolio.stocks || portfolio.stocks.length === 0}
                >
                  <Brain className="w-4 h-4 mr-2" />
                  {loading ? 'Analyzing...' : 'Analyze Portfolio'}
                </motion.button>
              </div>

              {aiAnalysis ? (
                <motion.div
                  variants={listVariants}
                  initial="hidden"
                  animate="visible"
                  className="analysis-results"
                >
                  {/* Risk & Diversification Cards */}
                  <div className="analysis-metrics">
                    <motion.div variants={itemVariants} className="metric-card">
                      <div className="metric-icon">
                        <Shield className="w-6 h-6 text-blue-600" />
                      </div>
                      <div className="metric-content">
                        <h3 className="metric-label">Risk Level</h3>
                        <div className={`metric-value risk-${aiAnalysis.risk_level.toLowerCase()}`}>
                          {aiAnalysis.risk_level}
                        </div>
                      </div>
                    </motion.div>

                    <motion.div variants={itemVariants} className="metric-card">
                      <div className="metric-icon">
                        <BarChart3 className="w-6 h-6 text-green-600" />
                      </div>
                      <div className="metric-content">
                        <h3 className="metric-label">Diversification</h3>
                        <div className={`metric-value diversification-${aiAnalysis.diversification_score.toLowerCase()}`}>
                          {aiAnalysis.diversification_score}
                        </div>
                      </div>
                    </motion.div>
                  </div>

                  {/* Analysis Text */}
                  <motion.div
                    variants={cardVariants}
                    initial="hidden"
                    animate="visible"
                    className="analysis-card"
                  >
                    <h3 className="analysis-title">
                      <Brain className="w-5 h-5 text-blue-600" />
                      Detailed Analysis
                    </h3>
                    <div className="analysis-content">
                      <p>{aiAnalysis.analysis}</p>
                    </div>
                  </motion.div>

                  {/* Suggestions */}
                  {aiAnalysis.suggestions && aiAnalysis.suggestions.length > 0 && (
                    <motion.div
                      variants={cardVariants}
                      initial="hidden"
                      animate="visible"
                      className="suggestions-card"
                    >
                      <h3 className="suggestions-title">
                        <Lightbulb className="w-5 h-5 text-yellow-600" />
                        AI Recommendations
                      </h3>
                      <div className="suggestions-list">
                        {aiAnalysis.suggestions.map((suggestion, index) => (
                          <motion.div
                            key={index}
                            variants={itemVariants}
                            className="suggestion-item"
                          >
                            <div className="suggestion-number">{index + 1}</div>
                            <p className="suggestion-text">{suggestion}</p>
                          </motion.div>
                        ))}
                      </div>
                    </motion.div>
                  )}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="empty-state"
                >
                  <Brain className="w-16 h-16 text-blue-300 mx-auto mb-4" />
                  <h3 className="empty-title">AI Portfolio Analysis</h3>
                  <p className="empty-description">
                    Get personalized insights about your portfolio using advanced AI analysis.
                  </p>
                  {portfolio.stocks && portfolio.stocks.length > 0 ? (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={getAIAnalysis}
                      className="btn-primary"
                      disabled={loading}
                    >
                      <Brain className="w-4 h-4 mr-2" />
                      {loading ? 'Analyzing...' : 'Start Analysis'}
                    </motion.button>
                  ) : (
                    <p className="empty-note">Add stocks to your portfolio first to enable AI analysis.</p>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Suggestions Tab */}
          {activeTab === 'suggestions' && (
            <motion.div
              key="suggestions"
              initial="initial"
              animate="in"
              exit="out"
              variants={pageVariants}
              transition={pageTransition}
              className="page-content"
            >
              <div className="page-header">
                <h2 className="page-title">AI Stock Suggestions</h2>
                <motion.button
                  whileHover={{ scale: 1.05 }}
                  whileTap={{ scale: 0.95 }}
                  onClick={getStockSuggestions}
                  className="btn-primary"
                  disabled={loading || !portfolio.stocks || portfolio.stocks.length === 0}
                >
                  <Target className="w-4 h-4 mr-2" />
                  {loading ? 'Getting Suggestions...' : 'Get Suggestions'}
                </motion.button>
              </div>

              {suggestions && suggestions.length > 0 ? (
                <motion.div
                  variants={listVariants}
                  initial="hidden"
                  animate="visible"
                  className="suggestions-grid"
                >
                  {suggestions.map((suggestion, index) => (
                    <motion.div
                      key={index}
                      variants={itemVariants}
                      whileHover={{ scale: 1.02 }}
                      className="suggestion-card"
                    >
                      <div className="suggestion-header">
                        <div className="suggestion-ticker">{suggestion.ticker}</div>
                        <div className="suggestion-sector">{suggestion.sector}</div>
                      </div>
                      
                      <h4 className="suggestion-name">{suggestion.company_name}</h4>
                      <p className="suggestion-reason">{suggestion.reason}</p>
                      <div className="suggestion-price">{suggestion.price_range}</div>
                      
                      <motion.button
                        whileHover={{ scale: 1.05 }}
                        whileTap={{ scale: 0.95 }}
                        onClick={() => {
                          setActiveTab('portfolio');
                          setSelectedStock({
                            value: suggestion.ticker,
                            label: `${suggestion.ticker} - ${suggestion.company_name}`,
                            ticker: suggestion.ticker,
                            name: suggestion.company_name
                          });
                        }}
                        className="btn-secondary"
                      >
                        <Plus className="w-4 h-4 mr-1" />
                        Add to Portfolio
                      </motion.button>
                    </motion.div>
                  ))}
                </motion.div>
              ) : (
                <motion.div
                  initial={{ opacity: 0, scale: 0.8 }}
                  animate={{ opacity: 1, scale: 1 }}
                  className="empty-state"
                >
                  <Target className="w-16 h-16 text-blue-300 mx-auto mb-4" />
                  <h3 className="empty-title">AI Stock Suggestions</h3>
                  <p className="empty-description">
                    Get AI-powered stock recommendations based on your current portfolio.
                  </p>
                  {portfolio.stocks && portfolio.stocks.length > 0 ? (
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={getStockSuggestions}
                      className="btn-primary"
                      disabled={loading}
                    >
                      <Target className="w-4 h-4 mr-2" />
                      {loading ? 'Getting Suggestions...' : 'Get Suggestions'}
                    </motion.button>
                  ) : (
                    <p className="empty-note">Add stocks to your portfolio first to get personalized suggestions.</p>
                  )}
                </motion.div>
              )}
            </motion.div>
          )}

          {/* Settings Tab */}
          {activeTab === 'settings' && (
            <motion.div
              key="settings"
              initial="initial"
              animate="in"
              exit="out"
              variants={pageVariants}
              transition={pageTransition}
              className="page-content"
            >
              <h2 className="page-title">Settings</h2>

              <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="settings-card"
              >
                <h3 className="settings-title">User Preferences</h3>
                
                <div className="settings-form">
                  <div className="form-group">
                    <label>Name</label>
                    <input
                      type="text"
                      value={userName}
                      onChange={(e) => {
                        setUserName(e.target.value);
                        localStorage.setItem('userName', e.target.value);
                      }}
                      className="form-input"
                    />
                  </div>
                  
                  <div className="form-group">
                    <label>Currency</label>
                    <Select
                      value={CURRENCY_OPTIONS.find(opt => opt.value === currency)}
                      onChange={(selected) => {
                        setCurrency(selected.value);
                        localStorage.setItem('currency', selected.value);
                      }}
                      options={CURRENCY_OPTIONS}
                      className="currency-select"
                      classNamePrefix="select"
                      isSearchable={false}
                      formatOptionLabel={(option) => (
                        <div className="currency-option">
                          <span className="currency-flag">{option.flag}</span>
                          <span>{option.label}</span>
                        </div>
                      )}
                    />
                  </div>

                  <div className="settings-actions">
                    <motion.button
                      whileHover={{ scale: 1.05 }}
                      whileTap={{ scale: 0.95 }}
                      onClick={() => {
                        localStorage.clear();
                        setShowWelcome(true);
                        setPortfolio([]);
                        setAiAnalysis(null);
                        setSuggestions([]);
                        setNews([]);
                      }}
                      className="btn-danger"
                    >
                      <Trash2 className="w-4 h-4 mr-2" />
                      Reset All Data
                    </motion.button>
                  </div>
                </div>
              </motion.div>

              <motion.div
                variants={cardVariants}
                initial="hidden"
                animate="visible"
                className="about-card"
              >
                <h3 className="about-title">About ADS</h3>
                <div className="about-content">
                  <div className="about-item">
                    <strong>Version:</strong> 2.0.0
                  </div>
                  <div className="about-item">
                    <strong>Description:</strong> AI-powered portfolio management with real-time updates
                  </div>
                  <div className="about-item">
                    <strong>Features:</strong> Portfolio tracking, AI analysis, stock suggestions, learning center, financial news
                  </div>
                  <div className="about-item">
                    <strong>AI Model:</strong> Google Gemini 2.0 Flash
                  </div>
                </div>
              </motion.div>
            </motion.div>
          )}
        </AnimatePresence>
      </main>
    </div>
  );
}

export default App;