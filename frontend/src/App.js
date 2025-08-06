import React, { useState, useEffect } from 'react';
import axios from 'axios';
import { 
  PlusCircle, 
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
  Home
} from 'lucide-react';
import { Line } from 'react-chartjs-2';
import {
  Chart as ChartJS,
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend,
} from 'chart.js';
import './App.css';

ChartJS.register(
  CategoryScale,
  LinearScale,
  PointElement,
  LineElement,
  Title,
  Tooltip,
  Legend
);

const BACKEND_URL = process.env.REACT_APP_BACKEND_URL;
const API = `${BACKEND_URL}/api`;

function App() {
  const [activeTab, setActiveTab] = useState('dashboard');
  const [portfolio, setPortfolio] = useState([]);
  const [loading, setLoading] = useState(false);
  const [newStock, setNewStock] = useState({ ticker: '', quantity: '', buyPrice: '' });
  const [aiAnalysis, setAiAnalysis] = useState(null);
  const [suggestions, setSuggestions] = useState([]);
  const [news, setNews] = useState([]);
  const [userName, setUserName] = useState('');
  const [currency, setCurrency] = useState('USD');
  const [showWelcome, setShowWelcome] = useState(false);

  // Load user preferences from localStorage
  useEffect(() => {
    const savedName = localStorage.getItem('userName');
    const savedCurrency = localStorage.getItem('currency');
    
    if (savedName) {
      setUserName(savedName);
      setCurrency(savedCurrency || 'USD');
    } else {
      setShowWelcome(true);
    }
    
    fetchPortfolio();
    fetchNews();
  }, []);

  const fetchPortfolio = async () => {
    try {
      setLoading(true);
      const response = await axios.get(`${API}/portfolio`);
      setPortfolio(response.data);
    } catch (error) {
      console.error('Error fetching portfolio:', error);
    } finally {
      setLoading(false);
    }
  };

  const addStock = async (e) => {
    e.preventDefault();
    if (!newStock.ticker || !newStock.quantity || !newStock.buyPrice) return;

    try {
      setLoading(true);
      await axios.post(`${API}/portfolio`, {
        ticker: newStock.ticker.toUpperCase(),
        quantity: parseInt(newStock.quantity),
        buy_price: parseFloat(newStock.buyPrice)
      });
      
      setNewStock({ ticker: '', quantity: '', buyPrice: '' });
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

  const fetchNews = async () => {
    try {
      const response = await axios.get(`${API}/news`);
      setNews(response.data.news || []);
    } catch (error) {
      console.error('Error fetching news:', error);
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
          borderColor: 'rgb(34, 197, 94)',
          backgroundColor: 'rgba(34, 197, 94, 0.1)',
          tension: 0.4,
        },
        {
          label: 'Invested Value',
          data: portfolio.stocks.map(stock => stock.quantity * stock.buy_price),
          borderColor: 'rgb(99, 102, 241)',
          backgroundColor: 'rgba(99, 102, 241, 0.1)',
          tension: 0.4,
        },
      ],
    };
  };

  if (showWelcome) {
    return (
      <div className="min-h-screen bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-gray-800 rounded-2xl p-8 max-w-md w-full border border-gray-700">
          <div className="text-center mb-8">
            <div className="mx-auto w-16 h-16 bg-gradient-to-r from-blue-500 to-green-500 rounded-full flex items-center justify-center mb-4">
              <BarChart3 className="h-8 w-8 text-white" />
            </div>
            <h1 className="text-3xl font-bold text-white mb-2">Welcome to ADS</h1>
            <p className="text-gray-400">Analytics • Data • Stock</p>
          </div>
          
          <form onSubmit={(e) => {
            e.preventDefault();
            const name = e.target.name.value;
            const curr = e.target.currency.value;
            if (name) saveUserPreferences(name, curr);
          }}>
            <div className="space-y-4">
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Your Name
                </label>
                <input
                  type="text"
                  name="name"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Enter your name"
                  required
                />
              </div>
              
              <div>
                <label className="block text-gray-300 text-sm font-medium mb-2">
                  Preferred Currency
                </label>
                <select
                  name="currency"
                  className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                >
                  <option value="USD">USD ($)</option>
                  <option value="EUR">EUR (€)</option>
                  <option value="GBP">GBP (£)</option>
                </select>
              </div>
              
              <button
                type="submit"
                className="w-full bg-gradient-to-r from-blue-500 to-green-500 text-white py-3 px-6 rounded-lg font-medium hover:from-blue-600 hover:to-green-600 transition-all"
              >
                Get Started
              </button>
            </div>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      {/* Header */}
      <header className="bg-gray-800 border-b border-gray-700 px-6 py-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center space-x-3">
            <div className="w-10 h-10 bg-gradient-to-r from-blue-500 to-green-500 rounded-full flex items-center justify-center">
              <BarChart3 className="h-6 w-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold">ADS</h1>
              <p className="text-sm text-gray-400">Analytics • Data • Stock</p>
            </div>
          </div>
          
          <div className="text-right">
            <p className="text-gray-300">Welcome back, {userName}</p>
            <p className="text-sm text-gray-400">Currency: {currency}</p>
          </div>
        </div>
      </header>

      {/* Navigation */}
      <nav className="bg-gray-800 px-6 py-2 border-b border-gray-700">
        <div className="flex space-x-8">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Home },
            { id: 'portfolio', label: 'Portfolio', icon: BarChart3 },
            { id: 'analysis', label: 'AI Analysis', icon: Brain },
            { id: 'suggestions', label: 'Suggestions', icon: Target },
            { id: 'news', label: 'News', icon: NewspaperIcon },
            { id: 'settings', label: 'Settings', icon: Settings },
          ].map(({ id, label, icon: Icon }) => (
            <button
              key={id}
              onClick={() => setActiveTab(id)}
              className={`flex items-center space-x-2 px-4 py-2 rounded-lg transition-all ${
                activeTab === id 
                  ? 'bg-blue-600 text-white' 
                  : 'text-gray-400 hover:text-white hover:bg-gray-700'
              }`}
            >
              <Icon className="h-4 w-4" />
              <span>{label}</span>
            </button>
          ))}
        </div>
      </nav>

      {/* Main Content */}
      <main className="p-6">
        {/* Dashboard Tab */}
        {activeTab === 'dashboard' && (
          <div className="space-y-6">
            <div className="text-center">
              <h2 className="text-3xl font-bold mb-2">Investment Dashboard</h2>
              <p className="text-gray-400">Track your portfolio performance and get AI-powered insights</p>
            </div>

            {/* Portfolio Summary Cards */}
            {portfolio.stocks && portfolio.stocks.length > 0 && (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400">Total Value</p>
                      <p className="text-2xl font-bold text-white">
                        {formatCurrency(portfolio.total_value || 0)}
                      </p>
                    </div>
                    <DollarSign className="h-8 w-8 text-blue-500" />
                  </div>
                </div>

                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400">Gain/Loss</p>
                      <p className={`text-2xl font-bold ${
                        (portfolio.total_gain_loss || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {formatCurrency(portfolio.total_gain_loss || 0)}
                      </p>
                    </div>
                    {(portfolio.total_gain_loss || 0) >= 0 ? 
                      <TrendingUp className="h-8 w-8 text-green-500" /> : 
                      <TrendingDown className="h-8 w-8 text-red-500" />
                    }
                  </div>
                </div>

                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-gray-400">Gain/Loss %</p>
                      <p className={`text-2xl font-bold ${
                        (portfolio.total_gain_loss_percentage || 0) >= 0 ? 'text-green-500' : 'text-red-500'
                      }`}>
                        {(portfolio.total_gain_loss_percentage || 0).toFixed(2)}%
                      </p>
                    </div>
                    <BarChart3 className="h-8 w-8 text-purple-500" />
                  </div>
                </div>
              </div>
            )}

            {/* Portfolio Chart */}
            {portfolio.stocks && portfolio.stocks.length > 0 && getPortfolioChartData() && (
              <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                <h3 className="text-xl font-semibold mb-4">Portfolio Performance</h3>
                <Line 
                  data={getPortfolioChartData()} 
                  options={{
                    responsive: true,
                    plugins: {
                      legend: {
                        position: 'top',
                        labels: { color: 'white' }
                      },
                    },
                    scales: {
                      x: { 
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                      },
                      y: { 
                        ticks: { color: 'white' },
                        grid: { color: 'rgba(255, 255, 255, 0.1)' }
                      },
                    },
                  }}
                />
              </div>
            )}

            {/* Quick Actions */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
              <button
                onClick={() => setActiveTab('portfolio')}
                className="bg-gradient-to-r from-blue-500 to-purple-600 p-4 rounded-xl hover:from-blue-600 hover:to-purple-700 transition-all"
              >
                <PlusCircle className="h-6 w-6 mb-2" />
                <p className="font-medium">Add Stock</p>
              </button>
              
              <button
                onClick={() => setActiveTab('analysis')}
                className="bg-gradient-to-r from-green-500 to-teal-600 p-4 rounded-xl hover:from-green-600 hover:to-teal-700 transition-all"
              >
                <Brain className="h-6 w-6 mb-2" />
                <p className="font-medium">AI Analysis</p>
              </button>
              
              <button
                onClick={() => setActiveTab('suggestions')}
                className="bg-gradient-to-r from-orange-500 to-red-600 p-4 rounded-xl hover:from-orange-600 hover:to-red-700 transition-all"
              >
                <Target className="h-6 w-6 mb-2" />
                <p className="font-medium">Get Suggestions</p>
              </button>
              
              <button
                onClick={() => setActiveTab('news')}
                className="bg-gradient-to-r from-purple-500 to-pink-600 p-4 rounded-xl hover:from-purple-600 hover:to-pink-700 transition-all"
              >
                <NewspaperIcon className="h-6 w-6 mb-2" />
                <p className="font-medium">Market News</p>
              </button>
            </div>
          </div>
        )}

        {/* Portfolio Tab */}
        {activeTab === 'portfolio' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Portfolio Manager</h2>
              <button
                onClick={fetchPortfolio}
                className="bg-blue-600 hover:bg-blue-700 px-4 py-2 rounded-lg transition-colors"
                disabled={loading}
              >
                {loading ? 'Refreshing...' : 'Refresh'}
              </button>
            </div>

            {/* Add Stock Form */}
            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <h3 className="text-xl font-semibold mb-4">Add New Stock</h3>
              <form onSubmit={addStock} className="grid grid-cols-1 md:grid-cols-4 gap-4">
                <input
                  type="text"
                  placeholder="Ticker (e.g., AAPL)"
                  value={newStock.ticker}
                  onChange={(e) => setNewStock({...newStock, ticker: e.target.value})}
                  className="px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="number"
                  placeholder="Quantity"
                  value={newStock.quantity}
                  onChange={(e) => setNewStock({...newStock, quantity: e.target.value})}
                  className="px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <input
                  type="number"
                  step="0.01"
                  placeholder="Buy Price"
                  value={newStock.buyPrice}
                  onChange={(e) => setNewStock({...newStock, buyPrice: e.target.value})}
                  className="px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  required
                />
                <button
                  type="submit"
                  className="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg font-medium transition-colors flex items-center justify-center space-x-2"
                  disabled={loading}
                >
                  <PlusCircle className="h-5 w-5" />
                  <span>{loading ? 'Adding...' : 'Add Stock'}</span>
                </button>
              </form>
            </div>

            {/* Portfolio List */}
            <div className="bg-gray-800 rounded-xl border border-gray-700 overflow-hidden">
              <div className="px-6 py-4 border-b border-gray-700">
                <h3 className="text-xl font-semibold">Your Holdings</h3>
              </div>
              
              {portfolio.stocks && portfolio.stocks.length > 0 ? (
                <div className="overflow-x-auto">
                  <table className="w-full">
                    <thead className="bg-gray-700">
                      <tr>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-300">Ticker</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-300">Quantity</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-300">Buy Price</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-300">Current Price</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-300">Gain/Loss</th>
                        <th className="px-6 py-3 text-left text-sm font-medium text-gray-300">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-700">
                      {portfolio.stocks.map((stock) => {
                        const gainLoss = (stock.current_price - stock.buy_price) * stock.quantity;
                        return (
                          <tr key={stock.id} className="hover:bg-gray-700">
                            <td className="px-6 py-4 text-sm font-medium">{stock.ticker}</td>
                            <td className="px-6 py-4 text-sm">{stock.quantity}</td>
                            <td className="px-6 py-4 text-sm">{formatCurrency(stock.buy_price)}</td>
                            <td className="px-6 py-4 text-sm">{formatCurrency(stock.current_price || stock.buy_price)}</td>
                            <td className={`px-6 py-4 text-sm font-medium ${
                              gainLoss >= 0 ? 'text-green-500' : 'text-red-500'
                            }`}>
                              {formatCurrency(gainLoss)}
                            </td>
                            <td className="px-6 py-4 text-sm">
                              <button
                                onClick={() => removeStock(stock.id)}
                                className="text-red-400 hover:text-red-300 transition-colors"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              ) : (
                <div className="px-6 py-8 text-center">
                  <AlertCircle className="h-12 w-12 text-gray-500 mx-auto mb-4" />
                  <p className="text-gray-400">No stocks in your portfolio yet.</p>
                  <p className="text-gray-500 text-sm">Add your first stock to get started!</p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* AI Analysis Tab */}
        {activeTab === 'analysis' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">AI Portfolio Analysis</h2>
              <button
                onClick={getAIAnalysis}
                className="bg-green-600 hover:bg-green-700 px-6 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2"
                disabled={loading || !portfolio.stocks || portfolio.stocks.length === 0}
              >
                <Brain className="h-5 w-5" />
                <span>{loading ? 'Analyzing...' : 'Analyze Portfolio'}</span>
              </button>
            </div>

            {aiAnalysis ? (
              <div className="space-y-6">
                {/* Risk & Diversification Cards */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="text-lg font-semibold mb-2">Risk Level</h3>
                    <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                      aiAnalysis.risk_level === 'Low' ? 'bg-green-100 text-green-800' :
                      aiAnalysis.risk_level === 'High' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {aiAnalysis.risk_level}
                    </div>
                  </div>

                  <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="text-lg font-semibold mb-2">Diversification</h3>
                    <div className={`inline-flex px-3 py-1 rounded-full text-sm font-medium ${
                      aiAnalysis.diversification_score === 'Excellent' ? 'bg-green-100 text-green-800' :
                      aiAnalysis.diversification_score === 'Good' ? 'bg-blue-100 text-blue-800' :
                      aiAnalysis.diversification_score === 'Poor' ? 'bg-red-100 text-red-800' :
                      'bg-yellow-100 text-yellow-800'
                    }`}>
                      {aiAnalysis.diversification_score}
                    </div>
                  </div>
                </div>

                {/* Analysis Text */}
                <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                  <h3 className="text-xl font-semibold mb-4">Detailed Analysis</h3>
                  <div className="prose prose-gray max-w-none">
                    <p className="text-gray-300 whitespace-pre-wrap">{aiAnalysis.analysis}</p>
                  </div>
                </div>

                {/* Suggestions */}
                {aiAnalysis.suggestions && aiAnalysis.suggestions.length > 0 && (
                  <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
                    <h3 className="text-xl font-semibold mb-4">Recommendations</h3>
                    <div className="space-y-3">
                      {aiAnalysis.suggestions.map((suggestion, index) => (
                        <div key={index} className="flex items-start space-x-3 p-4 bg-gray-700 rounded-lg">
                          <div className="w-6 h-6 bg-blue-500 rounded-full flex items-center justify-center text-sm font-bold">
                            {index + 1}
                          </div>
                          <p className="text-gray-300">{suggestion}</p>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="bg-gray-800 p-8 rounded-xl border border-gray-700 text-center">
                <Brain className="h-16 w-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">AI Analysis</h3>
                <p className="text-gray-400 mb-4">
                  Get personalized insights about your portfolio using advanced AI analysis.
                </p>
                {portfolio.stocks && portfolio.stocks.length > 0 ? (
                  <button
                    onClick={getAIAnalysis}
                    className="bg-green-600 hover:bg-green-700 px-6 py-3 rounded-lg font-medium transition-colors"
                    disabled={loading}
                  >
                    {loading ? 'Analyzing...' : 'Start Analysis'}
                  </button>
                ) : (
                  <p className="text-gray-500">Add stocks to your portfolio first to enable AI analysis.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* Suggestions Tab */}
        {activeTab === 'suggestions' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Stock Suggestions</h2>
              <button
                onClick={getStockSuggestions}
                className="bg-orange-600 hover:bg-orange-700 px-6 py-2 rounded-lg font-medium transition-colors flex items-center space-x-2"
                disabled={loading || !portfolio.stocks || portfolio.stocks.length === 0}
              >
                <Target className="h-5 w-5" />
                <span>{loading ? 'Getting Suggestions...' : 'Get Suggestions'}</span>
              </button>
            </div>

            {suggestions && suggestions.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {suggestions.map((suggestion, index) => (
                  <div key={index} className="bg-gray-800 p-6 rounded-xl border border-gray-700 hover:border-gray-600 transition-colors">
                    <div className="flex items-center justify-between mb-4">
                      <h3 className="text-xl font-bold text-blue-400">{suggestion.ticker}</h3>
                      <span className="text-sm bg-gray-700 px-2 py-1 rounded">{suggestion.sector}</span>
                    </div>
                    
                    <h4 className="font-semibold mb-2">{suggestion.company_name}</h4>
                    <p className="text-gray-400 mb-3 text-sm">{suggestion.reason}</p>
                    <p className="text-green-400 font-medium">{suggestion.price_range}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-gray-800 p-8 rounded-xl border border-gray-700 text-center">
                <Target className="h-16 w-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Stock Suggestions</h3>
                <p className="text-gray-400 mb-4">
                  Get AI-powered stock recommendations based on your current portfolio.
                </p>
                {portfolio.stocks && portfolio.stocks.length > 0 ? (
                  <button
                    onClick={getStockSuggestions}
                    className="bg-orange-600 hover:bg-orange-700 px-6 py-3 rounded-lg font-medium transition-colors"
                    disabled={loading}
                  >
                    {loading ? 'Getting Suggestions...' : 'Get Suggestions'}
                  </button>
                ) : (
                  <p className="text-gray-500">Add stocks to your portfolio first to get personalized suggestions.</p>
                )}
              </div>
            )}
          </div>
        )}

        {/* News Tab */}
        {activeTab === 'news' && (
          <div className="space-y-6">
            <div className="flex items-center justify-between">
              <h2 className="text-2xl font-bold">Financial News</h2>
              <button
                onClick={fetchNews}
                className="bg-purple-600 hover:bg-purple-700 px-6 py-2 rounded-lg font-medium transition-colors"
                disabled={loading}
              >
                {loading ? 'Refreshing...' : 'Refresh News'}
              </button>
            </div>

            {news && news.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {news.map((article, index) => (
                  <div key={index} className="bg-gray-800 p-6 rounded-xl border border-gray-700 hover:border-gray-600 transition-colors">
                    <div className="flex items-start justify-between mb-3">
                      <span className="text-sm bg-purple-600 text-white px-2 py-1 rounded">{article.source}</span>
                      <span className="text-xs text-gray-500">
                        {new Date(article.published_at).toLocaleDateString()}
                      </span>
                    </div>
                    
                    <h3 className="font-semibold mb-2 line-clamp-2">{article.title}</h3>
                    <p className="text-gray-400 text-sm mb-4 line-clamp-3">{article.description}</p>
                    
                    <a
                      href={article.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center text-blue-400 hover:text-blue-300 transition-colors"
                    >
                      Read more →
                    </a>
                  </div>
                ))}
              </div>
            ) : (
              <div className="bg-gray-800 p-8 rounded-xl border border-gray-700 text-center">
                <NewspaperIcon className="h-16 w-16 text-gray-500 mx-auto mb-4" />
                <h3 className="text-xl font-semibold mb-2">Financial News</h3>
                <p className="text-gray-400">No news available at the moment.</p>
              </div>
            )}
          </div>
        )}

        {/* Settings Tab */}
        {activeTab === 'settings' && (
          <div className="space-y-6">
            <h2 className="text-2xl font-bold">Settings</h2>

            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <h3 className="text-xl font-semibold mb-4">User Preferences</h3>
              
              <div className="space-y-4">
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Name</label>
                  <input
                    type="text"
                    value={userName}
                    onChange={(e) => {
                      setUserName(e.target.value);
                      localStorage.setItem('userName', e.target.value);
                    }}
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>
                
                <div>
                  <label className="block text-gray-300 text-sm font-medium mb-2">Currency</label>
                  <select
                    value={currency}
                    onChange={(e) => {
                      setCurrency(e.target.value);
                      localStorage.setItem('currency', e.target.value);
                    }}
                    className="w-full px-4 py-3 bg-gray-700 border border-gray-600 rounded-lg text-white focus:outline-none focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="USD">USD ($)</option>
                    <option value="EUR">EUR (€)</option>
                    <option value="GBP">GBP (£)</option>
                  </select>
                </div>

                <div className="pt-4">
                  <button
                    onClick={() => {
                      localStorage.clear();
                      setShowWelcome(true);
                      setPortfolio([]);
                      setAiAnalysis(null);
                      setSuggestions([]);
                    }}
                    className="bg-red-600 hover:bg-red-700 px-6 py-3 rounded-lg font-medium transition-colors"
                  >
                    Reset All Data
                  </button>
                </div>
              </div>
            </div>

            <div className="bg-gray-800 p-6 rounded-xl border border-gray-700">
              <h3 className="text-xl font-semibold mb-4">About ADS</h3>
              <div className="text-gray-400 space-y-2">
                <p><strong>Version:</strong> 1.0.0</p>
                <p><strong>Description:</strong> Analytics + Data + Stock - AI-powered portfolio management</p>
                <p><strong>Features:</strong> Portfolio tracking, AI analysis, stock suggestions, financial news</p>
              </div>
            </div>
          </div>
        )}
      </main>
    </div>
  );
}

export default App;