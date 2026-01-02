import React, { useState, useEffect, useCallback } from 'react';

// Initial stock symbols to track
const STOCK_SYMBOLS = [
  'AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 
  'META', 'NVDA', 'AMD', 'NFLX', 'DIS',
  'PYPL', 'INTC', 'CSCO', 'ADBE', 'CRM',
  'ORCL', 'IBM', 'QCOM', 'TXN', 'AVGO'
];

// Simulated historical data generator (fallback)
const generateHistoricalData = (basePrice, days = 30) => {
  const data = [];
  let price = basePrice * 0.9;
  for (let i = days; i >= 0; i--) {
    price = price + (Math.random() - 0.48) * (basePrice * 0.02);
    price = Math.max(price, basePrice * 0.7);
    data.push({
      date: new Date(Date.now() - i * 24 * 60 * 60 * 1000).toLocaleDateString(),
      price: parseFloat(price.toFixed(2))
    });
  }
  return data;
};

// Simple Line Chart Component
const LineChart = ({ data, color, height = 100 }) => {
  if (!data || data.length === 0) return null;
  
  const prices = data.map(d => d.price);
  const min = Math.min(...prices);
  const max = Math.max(...prices);
  const range = max - min || 1;
  
  const points = data.map((d, i) => {
    const x = (i / (data.length - 1)) * 100;
    const y = 100 - ((d.price - min) / range) * 100;
    return `${x},${y}`;
  }).join(' ');
  
  return (
    <div className="w-full" style={{ height }}>
      <svg viewBox="0 0 100 100" preserveAspectRatio="none" className="w-full h-full">
        <defs>
          <linearGradient id={`gradient-${color.replace('#', '')}`} x1="0%" y1="0%" x2="0%" y2="100%">
            <stop offset="0%" stopColor={color} stopOpacity="0.3" />
            <stop offset="100%" stopColor={color} stopOpacity="0" />
          </linearGradient>
        </defs>
        <polygon
          points={`0,100 ${points} 100,100`}
          fill={`url(#gradient-${color.replace('#', '')})`}
        />
        <polyline
          points={points}
          fill="none"
          stroke={color}
          strokeWidth="2"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
    </div>
  );
};

// What If Calculator Component - INDEPENDENT
const WhatIfCalculator = ({ onAddToPortfolio }) => {
  const [symbol, setSymbol] = useState('');
  const [customSymbol, setCustomSymbol] = useState('');
  const [shares, setShares] = useState('');
  const [dateBought, setDateBought] = useState('');
  const [historicalPrice, setHistoricalPrice] = useState(null);
  const [currentPrice, setCurrentPrice] = useState(null);
  const [loading, setLoading] = useState(false);
  const [result, setResult] = useState(null);
  const [error, setError] = useState('');
  const [apiKey, setApiKey] = useState('');
  const [showApiInput, setShowApiInput] = useState(false);
  
  const popularSymbols = ['AAPL', 'GOOGL', 'MSFT', 'AMZN', 'TSLA', 'META', 'NVDA', 'AMD', 'NFLX', 'DIS'];
  
  const activeSymbol = customSymbol.toUpperCase() || symbol;

  // Fetch historical price from Alpha Vantage
  const fetchHistoricalPrice = async () => {
    if (!activeSymbol || !dateBought) return;
    if (!apiKey) {
      setError('Please enter your Alpha Vantage API key below');
      setShowApiInput(true);
      return;
    }
    
    setLoading(true);
    setError('');
    setResult(null);
    
    try {
      // Alpha Vantage TIME_SERIES_DAILY - free tier allows historical data
      const response = await fetch(
        `https://www.alphavantage.co/query?function=TIME_SERIES_DAILY&symbol=${activeSymbol}&outputsize=full&apikey=${apiKey}`
      );
      const data = await response.json();
      
      if (data['Error Message']) {
        setError('Invalid symbol. Please check and try again.');
        setLoading(false);
        return;
      }
      
      if (data['Note']) {
        setError('API rate limit reached. Wait 1 minute and try again (5 calls/min free).');
        setLoading(false);
        return;
      }
      
      const timeSeries = data['Time Series (Daily)'];
      if (!timeSeries) {
        setError('Could not fetch data. Check your API key.');
        setLoading(false);
        return;
      }
      
      // Get price for selected date
      const selectedDate = dateBought;
      let priceData = timeSeries[selectedDate];
      
      // If exact date not found, find nearest previous trading day
      if (!priceData) {
        const dates = Object.keys(timeSeries).sort().reverse();
        const nearestDate = dates.find(d => d <= selectedDate);
        if (nearestDate) {
          priceData = timeSeries[nearestDate];
        }
      }
      
      if (priceData) {
        const histPrice = parseFloat(priceData['4. close']);
        setHistoricalPrice(histPrice);
        
        // Get current price (most recent)
        const mostRecentDate = Object.keys(timeSeries).sort().reverse()[0];
        const currPrice = parseFloat(timeSeries[mostRecentDate]['4. close']);
        setCurrentPrice(currPrice);
      } else {
        setError('No data available for this date range.');
      }
    } catch (err) {
      setError('Network error. Please try again.');
    }
    
    setLoading(false);
  };

  // Calculate results
  useEffect(() => {
    if (historicalPrice && currentPrice && shares && parseFloat(shares) > 0) {
      const shareCount = parseFloat(shares);
      const totalInvested = historicalPrice * shareCount;
      const currentValue = currentPrice * shareCount;
      const gain = currentValue - totalInvested;
      const gainPercent = (gain / totalInvested) * 100;
      
      const daysBetween = Math.floor((new Date() - new Date(dateBought)) / (1000 * 60 * 60 * 24));
      const annualizedReturn = daysBetween > 0 ? (Math.pow(currentValue / totalInvested, 365 / daysBetween) - 1) * 100 : 0;
      
      setResult({
        symbol: activeSymbol,
        shares: shareCount,
        historicalPrice,
        currentPrice,
        totalInvested,
        currentValue,
        gain,
        gainPercent,
        daysBetween,
        annualizedReturn,
        dateBought
      });
    } else {
      setResult(null);
    }
  }, [historicalPrice, currentPrice, shares, activeSymbol, dateBought]);

  const handleCalculate = () => {
    fetchHistoricalPrice();
  };

  const handleAddToPortfolio = () => {
    if (result) {
      onAddToPortfolio({
        symbol: result.symbol,
        shares: result.shares,
        avgCost: result.historicalPrice,
        dateBought: result.dateBought,
        currentPrice: result.currentPrice,
        isWhatIf: true
      });
      // Reset form
      setSymbol('');
      setCustomSymbol('');
      setShares('');
      setDateBought('');
      setHistoricalPrice(null);
      setCurrentPrice(null);
      setResult(null);
    }
  };

  return (
    <div className="space-y-4">
      {/* Header */}
      <div className="text-center mb-6">
        <h2 className="text-2xl font-black text-white mb-2">📊 What If Calculator</h2>
        <p style={{ color: '#D4B8E0' }}>See what your investment would be worth today</p>
      </div>

      {/* Stock Selection */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>
          📈 Stock Symbol
        </label>
        <div className="flex gap-2 mb-3 flex-wrap">
          {popularSymbols.slice(0, 5).map(sym => (
            <button
              key={sym}
              onClick={() => { setSymbol(sym); setCustomSymbol(''); }}
              className="px-3 py-1 rounded-lg text-sm font-bold transition-all"
              style={{ 
                backgroundColor: symbol === sym ? '#B487C3' : '#9163A8',
                color: 'white'
              }}
            >
              {sym}
            </button>
          ))}
        </div>
        <input
          type="text"
          value={customSymbol}
          onChange={(e) => { setCustomSymbol(e.target.value.toUpperCase()); setSymbol(''); }}
          placeholder="Or type any symbol (e.g., AAPL)"
          className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        />
        {activeSymbol && (
          <p className="mt-2 text-sm" style={{ color: '#F4E4FA' }}>
            Selected: <span className="font-bold">{activeSymbol}</span>
          </p>
        )}
      </div>

      {/* Date Selection */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>
          📅 Purchase Date
        </label>
        <input
          type="date"
          value={dateBought}
          onChange={(e) => setDateBought(e.target.value)}
          max={new Date().toISOString().split('T')[0]}
          className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        />
      </div>

      {/* Shares Input */}
      <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>
          🔢 Number of Shares
        </label>
        <input
          type="number"
          step="0.0001"
          min="0"
          value={shares}
          onChange={(e) => setShares(e.target.value)}
          placeholder="10"
          className="w-full p-3 rounded-xl text-white font-bold focus:outline-none text-2xl"
          style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
        />
        <div className="flex gap-2 mt-3">
          {[1, 5, 10, 50, 100].map(num => (
            <button
              key={num}
              onClick={() => setShares(num.toString())}
              className="flex-1 py-2 rounded-lg text-sm font-bold text-white transition-all"
              style={{ backgroundColor: shares === num.toString() ? '#B487C3' : '#9163A8' }}
            >
              {num}
            </button>
          ))}
        </div>
      </div>

      {/* API Key Input */}
      {showApiInput && (
        <div className="rounded-2xl p-4 shadow-lg" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
          <label className="text-sm mb-2 block font-medium" style={{ color: '#D4B8E0' }}>
            🔑 Alpha Vantage API Key
          </label>
          <input
            type="text"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            placeholder="Enter your free API key"
            className="w-full p-3 rounded-xl text-white font-medium focus:outline-none"
            style={{ backgroundColor: '#9163A8', borderColor: '#B487C3', borderWidth: '1px' }}
          />
          <p className="mt-2 text-xs" style={{ color: '#B487C3' }}>
            Get free key at: <span className="font-bold text-white">alphavantage.co/support/#api-key</span>
          </p>
        </div>
      )}

      {/* Calculate Button */}
      <button
        onClick={handleCalculate}
        disabled={!activeSymbol || !dateBought || !shares || loading}
        className="w-full py-4 rounded-full font-bold text-white transition-all disabled:opacity-50"
        style={{ backgroundColor: '#B487C3', boxShadow: '0 0 20px rgba(180, 135, 195, 0.4)' }}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            Calculating...
          </span>
        ) : (
          'Calculate'
        )}
      </button>

      {/* Error Message */}
      {error && (
        <div className="rounded-xl p-3 text-sm" style={{ backgroundColor: 'rgba(255, 107, 157, 0.2)', borderColor: '#FF6B9D', borderWidth: '1px', color: '#FF6B9D' }}>
          {error}
        </div>
      )}

      {/* Results */}
      {result && (
        <div className="rounded-2xl p-5 shadow-lg" style={{ 
          backgroundColor: result.gain >= 0 ? 'rgba(34, 197, 94, 0.15)' : 'rgba(239, 68, 68, 0.15)', 
          borderColor: result.gain >= 0 ? '#22C55E' : '#EF4444', 
          borderWidth: '2px' 
        }}>
          <h3 className="font-black text-white text-xl mb-4 text-center">
            {result.gain >= 0 ? '🎉 You would have made money!' : '📉 You would have lost money'}
          </h3>
          
          <div className="text-center mb-4">
            <p className="text-sm" style={{ color: '#D4B8E0' }}>Your {result.shares} shares would be worth</p>
            <p className="text-4xl font-black text-white">${result.currentValue.toFixed(2)}</p>
            <p className="text-xl font-bold mt-1" style={{ color: result.gain >= 0 ? '#22C55E' : '#EF4444' }}>
              {result.gain >= 0 ? '▲' : '▼'} ${Math.abs(result.gain).toFixed(2)} ({result.gain >= 0 ? '+' : ''}{result.gainPercent.toFixed(2)}%)
            </p>
          </div>
          
          <div className="space-y-2 text-sm mb-4 pt-4" style={{ borderTopWidth: '1px', borderColor: 'rgba(255,255,255,0.2)' }}>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Buy Price ({dateBought})</span>
              <span className="font-bold text-white">${result.historicalPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Current Price</span>
              <span className="font-bold text-white">${result.currentPrice.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Total Invested</span>
              <span className="font-bold text-white">${result.totalInvested.toFixed(2)}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Days Held</span>
              <span className="font-bold text-white">{result.daysBetween}</span>
            </div>
            <div className="flex justify-between">
              <span style={{ color: '#D4B8E0' }}>Annualized Return</span>
              <span className="font-bold" style={{ color: result.annualizedReturn >= 0 ? '#22C55E' : '#EF4444' }}>
                {result.annualizedReturn >= 0 ? '+' : ''}{result.annualizedReturn.toFixed(2)}%
              </span>
            </div>
          </div>
          
          <button
            onClick={handleAddToPortfolio}
            className="w-full py-3 rounded-full font-bold text-white transition-all mt-4"
            style={{ backgroundColor: '#22C55E', boxShadow: '0 0 15px rgba(34, 197, 94, 0.4)' }}
          >
            ✓ Add to My Portfolio
          </button>
        </div>
      )}

      {/* API Info */}
      <div className="rounded-2xl p-4 shadow-lg mt-6" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
        <h3 className="font-bold mb-3 text-white flex items-center gap-2">
          ℹ️ Getting Your Free API Key
        </h3>
        <div className="text-sm space-y-2" style={{ color: '#D4B8E0' }}>
          <p>1. Go to <span className="font-bold text-white">alphavantage.co</span></p>
          <p>2. Click "Get Free API Key"</p>
          <p>3. Enter your email</p>
          <p>4. Copy the key and paste above</p>
          <p className="mt-3 text-xs" style={{ color: '#9163A8' }}>
            Free tier: 25 requests/day, 5 requests/minute
          </p>
        </div>
        <button
          onClick={() => setShowApiInput(!showApiInput)}
          className="mt-3 text-sm font-bold"
          style={{ color: '#B487C3' }}
        >
          {showApiInput ? 'Hide API Input' : 'Enter API Key'}
        </button>
      </div>
    </div>
  );
};

// Stock Card Component
const StockCard = ({ stock, onToggleWatchlist, isWatched, onClick }) => {
  const priceChange = stock.history.length > 1 
    ? stock.price - stock.history[stock.history.length - 2].price 
    : 0;
  const percentChange = stock.history.length > 1 
    ? ((priceChange / stock.history[stock.history.length - 2].price) * 100) 
    : 0;
  const isUp = priceChange >= 0;
  const color = isUp ? '#22C55E' : '#EF4444';
  
  return (
    <div 
      className="rounded-xl p-4 mb-3 shadow-lg cursor-pointer hover:scale-[1.02] transition-all"
      style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
      onClick={() => onClick(stock)}
    >
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div 
            className="w-11 h-11 rounded-full flex items-center justify-center font-black text-sm text-white shadow-lg"
            style={{ background: 'linear-gradient(135deg, #9163A8, #6B4D8A)' }}
          >
            {stock.symbol.slice(0, 2)}
          </div>
          <div>
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-white text-base">{stock.symbol}</h3>
              <div className="w-1.5 h-1.5 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
            </div>
            <p className="text-xs" style={{ color: '#D4B8E0' }}>{stock.name}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="w-16 h-8">
            <LineChart data={stock.history.slice(-10)} color={color} height={32} />
          </div>
          <div className="text-right min-w-[70px]">
            <p className="font-bold text-white text-base">${stock.price.toFixed(2)}</p>
            <p className="text-xs font-semibold" style={{ color: isUp ? '#22C55E' : '#EF4444' }}>
              {isUp ? '▲' : '▼'} {Math.abs(percentChange).toFixed(2)}%
            </p>
          </div>
          <button
            onClick={(e) => {
              e.stopPropagation();
              onToggleWatchlist(stock.symbol);
            }}
            className="p-2 rounded-full transition-all"
            style={{ 
              color: isWatched ? '#F4E4FA' : '#9163A8',
              filter: isWatched ? 'drop-shadow(0 0 6px rgba(244, 228, 250, 0.6))' : 'none'
            }}
          >
            <svg className="w-5 h-5" fill={isWatched ? 'currentColor' : 'none'} stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  );
};

// Trade Modal Component
const TradeModal = ({ stock, onClose, portfolio, setPortfolio, cash, setCash, apiKey }) => {
  const [action, setAction] = useState('buy');
  const [shares, setShares] = useState('');
  const [companyProfile, setCompanyProfile] = useState(null);
  
  useEffect(() => {
    if (stock && apiKey) {
      fetch(`https://finnhub.io/api/v1/stock/profile2?symbol=${stock.symbol}&token=${apiKey}`)
        .then(res => res.json())
        .then(data => {
          if (data && data.name) {
            setCompanyProfile(data);
          }
        })
        .catch(() => {});
    }
  }, [stock, apiKey]);
  
  if (!stock) return null;
  
  const shareCount = parseFloat(shares) || 0;
  const totalCost = shareCount * stock.price;
  const currentHolding = portfolio.find(p => p.symbol === stock.symbol);
  const maxSellShares = currentHolding?.shares || 0;
  
  const handleTrade = () => {
    if (action === 'buy') {
      if (totalCost > cash) {
        alert('Insufficient funds!');
        return;
      }
      if (shareCount <= 0) return;
      
      setCash(prev => prev - totalCost);
      setPortfolio(prev => {
        const existing = prev.find(p => p.symbol === stock.symbol);
        if (existing) {
          return prev.map(p => 
            p.symbol === stock.symbol 
              ? { ...p, shares: p.shares + shareCount, avgCost: ((p.avgCost * p.shares) + totalCost) / (p.shares + shareCount) }
              : p
          );
        }
        return [...prev, { symbol: stock.symbol, shares: shareCount, avgCost: stock.price }];
      });
    } else {
      if (shareCount > maxSellShares) {
        alert('Insufficient shares!');
        return;
      }
      if (shareCount <= 0) return;
      
      setCash(prev => prev + totalCost);
      setPortfolio(prev => {
        return prev.map(p => 
          p.symbol === stock.symbol 
            ? { ...p, shares: p.shares - shareCount }
            : p
        ).filter(p => p.shares > 0);
      });
    }
    onClose();
  };
  
  const priceChange = stock.history.length > 1 
    ? stock.price - stock.history[0].price 
    : 0;
  const isUp = priceChange >= 0;
  const color = isUp ? '#22C55E' : '#EF4444';
  
  return (
    <div className="fixed inset-0 bg-black/70 flex items-end justify-center z-50" onClick={onClose}>
      <div 
        className="w-full max-w-md rounded-t-3xl p-6 animate-slide-up max-h-[90vh] overflow-y-auto"
        style={{ backgroundColor: '#2D1B4E' }}
        onClick={e => e.stopPropagation()}
      >
        <div className="flex justify-between items-start mb-4">
          <div className="flex items-center gap-3">
            {companyProfile?.logo && (
              <img 
                src={companyProfile.logo} 
                alt={stock.symbol}
                className="w-12 h-12 rounded-xl bg-white p-1"
                onError={(e) => e.target.style.display = 'none'}
              />
            )}
            <div>
              <h2 className="text-2xl font-black text-white">{stock.symbol}</h2>
              <p className="font-medium" style={{ color: '#D4B8E0' }}>{companyProfile?.name || stock.name}</p>
            </div>
          </div>
          <button onClick={onClose} className="p-2 rounded-full" style={{ color: '#B487C3', backgroundColor: 'rgba(180, 135, 195, 0.2)' }}>
            <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
        
        <div className="mb-4">
          <p className="text-3xl font-black text-white">${stock.price.toFixed(2)}</p>
          <p className="font-semibold" style={{ color: isUp ? '#22C55E' : '#EF4444' }}>
            {isUp ? '▲' : '▼'} ${Math.abs(priceChange).toFixed(2)} ({Math.abs((priceChange / (stock.price - priceChange)) * 100).toFixed(2)}%) today
          </p>
        </div>
        
        <div className="h-32 mb-4">
          <div className="flex justify-between items-center mb-1">
            <div className="flex items-center gap-2">
              <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
              <span className="text-xs font-bold text-white">LIVE</span>
            </div>
            <span className="text-xs font-bold" style={{ color: isUp ? '#22C55E' : '#EF4444' }}>
              {isUp ? '+' : '-'}{Math.abs((priceChange / (stock.price - priceChange)) * 100).toFixed(2)}%
            </span>
          </div>
          <LineChart data={stock.history} color={color} height={100} />
        </div>
        
        {currentHolding && (
          <div className="rounded-xl p-4 mb-4" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
            <p className="text-sm font-medium" style={{ color: '#D4B8E0' }}>Your Position</p>
            <p className="font-bold text-white">{currentHolding.shares.toFixed(4)} shares</p>
            <p className="text-sm" style={{ color: '#D4B8E0' }}>
              Market Value: ${(currentHolding.shares * stock.price).toFixed(2)}
            </p>
          </div>
        )}
        
        <div className="flex gap-2 mb-4">
          <button
            onClick={() => setAction('buy')}
            className="flex-1 py-3 rounded-full font-semibold transition-all"
            style={{ 
              backgroundColor: action === 'buy' ? '#22C55E' : '#6B4D8A',
              color: 'white',
              boxShadow: action === 'buy' ? '0 0 15px rgba(34, 197, 94, 0.5)' : 'none'
            }}
          >
            Buy
          </button>
          <button
            onClick={() => setAction('sell')}
            className="flex-1 py-3 rounded-full font-semibold transition-all"
            style={{ 
              backgroundColor: action === 'sell' ? '#EF4444' : '#6B4D8A',
              color: 'white',
              boxShadow: action === 'sell' ? '0 0 15px rgba(239, 68, 68, 0.5)' : 'none'
            }}
          >
            Sell
          </button>
        </div>
        
        <div className="mb-4">
          <label className="text-sm mb-1 block" style={{ color: '#D4B8E0' }}>Shares</label>
          <input
            type="number"
            step="0.0001"
            min="0"
            value={shares}
            onChange={(e) => setShares(e.target.value)}
            placeholder="0"
            className="w-full p-3 rounded-xl text-2xl font-semibold text-center text-white"
            style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
          />
        </div>
        
        <div className="flex justify-between text-sm mb-4" style={{ color: '#D4B8E0' }}>
          <span>Estimated {action === 'buy' ? 'Cost' : 'Credit'}</span>
          <span className="font-semibold text-white">${totalCost.toFixed(2)}</span>
        </div>
        
        <div className="flex justify-between text-sm mb-6" style={{ color: '#D4B8E0' }}>
          <span>{action === 'buy' ? 'Buying Power' : 'Shares Available'}</span>
          <span className="font-semibold text-white">
            {action === 'buy' ? `$${cash.toFixed(2)}` : `${maxSellShares.toFixed(4)}`}
          </span>
        </div>
        
        <button
          onClick={handleTrade}
          disabled={shareCount <= 0 || (action === 'buy' && totalCost > cash) || (action === 'sell' && shareCount > maxSellShares)}
          className="w-full py-4 rounded-full font-semibold text-white transition-all disabled:opacity-50 disabled:cursor-not-allowed"
          style={{ 
            backgroundColor: action === 'buy' ? '#22C55E' : '#EF4444',
            boxShadow: `0 0 20px ${action === 'buy' ? 'rgba(34, 197, 94, 0.5)' : 'rgba(239, 68, 68, 0.5)'}`
          }}
        >
          {action === 'buy' ? 'Buy' : 'Sell'} {stock.symbol}
        </button>
      </div>
    </div>
  );
};

// Main App Component
export default function BobbinHood() {
  const [activeTab, setActiveTab] = useState('home');
  const [stocks, setStocks] = useState([]);
  const [portfolio, setPortfolio] = useState([]);
  const [whatIfPortfolio, setWhatIfPortfolio] = useState([]);
  const [watchlist, setWatchlist] = useState(['AAPL', 'TSLA', 'NVDA']);
  const [cash, setCash] = useState(10000);
  const [selectedStock, setSelectedStock] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [currentTime, setCurrentTime] = useState(new Date());
  
  // Finnhub API key for real-time quotes
  const [finnhubKey, setFinnhubKey] = useState('');
  
  // Simulation settings
  const [simulationSpeed, setSimulationSpeed] = useState(5000);
  const [volatility, setVolatility] = useState(1);
  const [trendBias, setTrendBias] = useState(0.48);

  const getCompanyName = (symbol) => {
    const names = {
      AAPL: 'Apple Inc.',
      GOOGL: 'Alphabet Inc.',
      MSFT: 'Microsoft Corp.',
      AMZN: 'Amazon.com Inc.',
      TSLA: 'Tesla Inc.',
      META: 'Meta Platforms',
      NVDA: 'NVIDIA Corp.',
      AMD: 'Advanced Micro',
      NFLX: 'Netflix Inc.',
      DIS: 'Walt Disney Co.',
      PYPL: 'PayPal Holdings',
      INTC: 'Intel Corp.',
      CSCO: 'Cisco Systems',
      ADBE: 'Adobe Inc.',
      CRM: 'Salesforce Inc.',
      ORCL: 'Oracle Corp.',
      IBM: 'IBM Corp.',
      QCOM: 'Qualcomm Inc.',
      TXN: 'Texas Instruments',
      AVGO: 'Broadcom Inc.'
    };
    return names[symbol] || symbol;
  };

  const initializeSimulatedData = () => {
    const simulatedPrices = {
      AAPL: 178.50, GOOGL: 141.25, MSFT: 378.90, AMZN: 178.75, TSLA: 248.50,
      META: 505.25, NVDA: 875.50, AMD: 156.75, NFLX: 628.50, DIS: 112.25,
      PYPL: 62.40, INTC: 43.80, CSCO: 48.25, ADBE: 485.60, CRM: 265.30,
      ORCL: 125.40, IBM: 168.75, QCOM: 145.20, TXN: 172.80, AVGO: 925.50
    };
    
    const initialStocks = STOCK_SYMBOLS.map(symbol => ({
      symbol,
      name: getCompanyName(symbol),
      price: simulatedPrices[symbol],
      history: generateHistoricalData(simulatedPrices[symbol])
    }));
    
    setStocks(initialStocks);
    setLoading(false);
  };

  // Initialize data
  useEffect(() => {
    initializeSimulatedData();
  }, []);

  // Update time
  useEffect(() => {
    const timeInterval = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timeInterval);
  }, []);

  // Simulate price changes
  useEffect(() => {
    const interval = setInterval(() => {
      setStocks(prev => prev.map(stock => {
        const change = (Math.random() - trendBias) * (stock.price * 0.002 * volatility);
        const newPrice = Math.max(stock.price + change, stock.price * 0.5);
        return {
          ...stock,
          price: parseFloat(newPrice.toFixed(2)),
          history: [...stock.history.slice(-29), { date: new Date().toLocaleDateString(), price: parseFloat(newPrice.toFixed(2)) }]
        };
      }));
    }, simulationSpeed);
    
    return () => clearInterval(interval);
  }, [simulationSpeed, volatility, trendBias]);

  const toggleWatchlist = (symbol) => {
    setWatchlist(prev => 
      prev.includes(symbol) 
        ? prev.filter(s => s !== symbol)
        : [...prev, symbol]
    );
  };

  // Calculate portfolio values
  const portfolioValue = portfolio.reduce((total, holding) => {
    const stock = stocks.find(s => s.symbol === holding.symbol);
    return total + (stock ? stock.price * holding.shares : 0);
  }, 0);

  const whatIfValue = whatIfPortfolio.reduce((total, holding) => {
    const stock = stocks.find(s => s.symbol === holding.symbol);
    return total + (stock ? stock.price * holding.shares : holding.currentPrice * holding.shares);
  }, 0);

  const totalPortfolioValue = cash + portfolioValue + whatIfValue;

  const filteredStocks = stocks.filter(stock => 
    stock.symbol.toLowerCase().includes(searchQuery.toLowerCase()) ||
    stock.name.toLowerCase().includes(searchQuery.toLowerCase())
  );

  const watchlistStocks = stocks.filter(stock => watchlist.includes(stock.symbol));

  const handleAddWhatIfToPortfolio = (position) => {
    setWhatIfPortfolio(prev => [...prev, position]);
  };

  // Render content based on active tab
  const renderContent = () => {
    switch (activeTab) {
      case 'home':
        const isPortfolioUp = portfolioValue >= 0;
        return (
          <div className="pb-24">
            {/* Header */}
            <div className="p-4 pt-6">
              <div className="flex justify-between items-center mb-1">
                <p className="text-sm font-medium uppercase tracking-wider" style={{ color: '#B487C3' }}>Portfolio</p>
                <p className="text-xs font-medium" style={{ color: '#9163A8' }}>
                  {currentTime.toLocaleTimeString()}
                </p>
              </div>
              <h1 className="text-4xl font-black text-white">${totalPortfolioValue.toFixed(2)}</h1>
              <p className="text-sm" style={{ color: '#D4B8E0' }}>
                Cash: ${cash.toFixed(2)}
              </p>
            </div>

            {/* What If Portfolio */}
            {whatIfPortfolio.length > 0 && (
              <div className="px-4 mb-6">
                <h2 className="text-lg font-black mb-3 text-white tracking-wide flex items-center gap-2">
                  📊 MY POSITIONS
                  <span className="text-xs px-2 py-1 rounded-full font-bold" style={{ backgroundColor: '#22C55E', color: 'white' }}>
                    What If
                  </span>
                </h2>
                {whatIfPortfolio.map((position, index) => {
                  const stock = stocks.find(s => s.symbol === position.symbol);
                  const currentPrice = stock?.price || position.currentPrice;
                  const totalValue = currentPrice * position.shares;
                  const totalCost = position.avgCost * position.shares;
                  const gain = totalValue - totalCost;
                  const gainPercent = (gain / totalCost) * 100;
                  const isGain = gain >= 0;
                  
                  return (
                    <div 
                      key={index}
                      className="rounded-xl p-4 mb-3 shadow-lg"
                      style={{ backgroundColor: '#6B4D8A', borderColor: isGain ? '#22C55E' : '#EF4444', borderWidth: '2px' }}
                    >
                      <div className="flex justify-between items-start">
                        <div>
                          <h3 className="font-bold text-white text-lg">{position.symbol}</h3>
                          <p className="text-xs" style={{ color: '#D4B8E0' }}>{position.shares.toFixed(4)} shares @ ${position.avgCost.toFixed(2)}</p>
                          <p className="text-xs" style={{ color: '#9163A8' }}>Bought: {position.dateBought}</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-white text-lg">${totalValue.toFixed(2)}</p>
                          <p className="text-sm font-bold" style={{ color: isGain ? '#22C55E' : '#EF4444' }}>
                            {isGain ? '▲' : '▼'} ${Math.abs(gain).toFixed(2)} ({isGain ? '+' : ''}{gainPercent.toFixed(2)}%)
                          </p>
                        </div>
                      </div>
                      <button
                        onClick={() => setWhatIfPortfolio(prev => prev.filter((_, i) => i !== index))}
                        className="mt-2 text-xs font-medium"
                        style={{ color: '#FF6B9D' }}
                      >
                        Remove
                      </button>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Trading Portfolio */}
            {portfolio.length > 0 && (
              <div className="px-4 mb-6">
                <h2 className="text-lg font-black mb-3 text-white tracking-wide">TRADING POSITIONS</h2>
                {portfolio.map(holding => {
                  const stock = stocks.find(s => s.symbol === holding.symbol);
                  if (!stock) return null;
                  const value = stock.price * holding.shares;
                  const gain = value - (holding.avgCost * holding.shares);
                  const gainPercent = (gain / (holding.avgCost * holding.shares)) * 100;
                  const isGain = gain >= 0;
                  
                  return (
                    <div 
                      key={holding.symbol}
                      className="rounded-xl p-4 mb-3 shadow-lg cursor-pointer"
                      style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
                      onClick={() => setSelectedStock(stock)}
                    >
                      <div className="flex justify-between items-center">
                        <div>
                          <h3 className="font-bold text-white">{holding.symbol}</h3>
                          <p className="text-xs" style={{ color: '#D4B8E0' }}>{holding.shares.toFixed(4)} shares</p>
                        </div>
                        <div className="text-right">
                          <p className="font-bold text-white">${value.toFixed(2)}</p>
                          <p className="text-xs font-semibold" style={{ color: isGain ? '#22C55E' : '#EF4444' }}>
                            {isGain ? '▲' : '▼'} ${Math.abs(gain).toFixed(2)}
                          </p>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* Watchlist */}
            <div className="px-4 mb-6">
              <h2 className="text-lg font-black mb-3 text-white tracking-wide">WATCHLIST</h2>
              {watchlistStocks.length === 0 ? (
                <p className="text-sm" style={{ color: '#9163A8' }}>Add stocks to your watchlist</p>
              ) : (
                watchlistStocks.map(stock => (
                  <StockCard
                    key={stock.symbol}
                    stock={stock}
                    onToggleWatchlist={toggleWatchlist}
                    isWatched={true}
                    onClick={setSelectedStock}
                  />
                ))
              )}
            </div>

            {/* All Stocks */}
            <div className="px-4">
              <h2 className="text-lg font-black mb-3 text-white tracking-wide">STOCKS</h2>
              {stocks.slice(0, 10).map(stock => (
                <StockCard
                  key={stock.symbol}
                  stock={stock}
                  onToggleWatchlist={toggleWatchlist}
                  isWatched={watchlist.includes(stock.symbol)}
                  onClick={setSelectedStock}
                />
              ))}
            </div>
          </div>
        );

      case 'search':
        return (
          <div className="pb-24 pt-6 px-4">
            <h1 className="text-2xl font-black mb-4 text-white">Search</h1>
            <div className="relative mb-6">
              <input
                type="text"
                placeholder="Search stocks..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full p-4 pl-12 rounded-xl text-white font-medium focus:outline-none"
                style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}
              />
              <svg className="w-5 h-5 absolute left-4 top-1/2 -translate-y-1/2" style={{ color: '#B487C3' }} fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z" />
              </svg>
            </div>
            
            {filteredStocks.map(stock => (
              <StockCard
                key={stock.symbol}
                stock={stock}
                onToggleWatchlist={toggleWatchlist}
                isWatched={watchlist.includes(stock.symbol)}
                onClick={setSelectedStock}
              />
            ))}
          </div>
        );

      case 'whatif':
        return (
          <div className="pb-24 pt-6 px-4">
            <WhatIfCalculator onAddToPortfolio={handleAddWhatIfToPortfolio} />
          </div>
        );

      case 'account':
        return (
          <div className="pb-24 pt-6 px-4">
            <div className="flex items-center gap-4 mb-6">
              <div 
                className="w-16 h-16 rounded-full flex items-center justify-center text-white text-2xl font-black"
                style={{ background: 'linear-gradient(135deg, #B487C3, #6B4D8A)' }}
              >
                B
              </div>
              <div>
                <h1 className="text-2xl font-black text-white">Bobbin Hood</h1>
                <p style={{ color: '#D4B8E0' }}>@bobbinhood</p>
              </div>
            </div>
            
            <div className="rounded-2xl p-4 shadow-lg mb-4" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              <h3 className="font-bold mb-3 text-white">Account Summary</h3>
              <div className="space-y-2">
                <div className="flex justify-between">
                  <span style={{ color: '#D4B8E0' }}>Total Value</span>
                  <span className="font-bold text-white">${totalPortfolioValue.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#D4B8E0' }}>Cash</span>
                  <span className="font-bold text-white">${cash.toFixed(2)}</span>
                </div>
                <div className="flex justify-between">
                  <span style={{ color: '#D4B8E0' }}>What If Positions</span>
                  <span className="font-bold text-white">${whatIfValue.toFixed(2)}</span>
                </div>
              </div>
            </div>

            {/* Settings */}
            <div className="rounded-2xl p-4 shadow-lg mb-4" style={{ backgroundColor: '#6B4D8A', borderColor: '#9163A8', borderWidth: '1px' }}>
              <h3 className="font-bold mb-3 text-white">Simulation Settings</h3>
              
              <div className="mb-4">
                <label className="text-sm mb-2 block" style={{ color: '#D4B8E0' }}>Update Speed: {(simulationSpeed/1000).toFixed(1)}s</label>
                <input
                  type="range"
                  min="1000"
                  max="10000"
                  step="500"
                  value={simulationSpeed}
                  onChange={(e) => setSimulationSpeed(parseInt(e.target.value))}
                  className="w-full"
                />
              </div>
              
              <div className="mb-4">
                <label className="text-sm mb-2 block" style={{ color: '#D4B8E0' }}>Volatility: {volatility.toFixed(1)}x</label>
                <input
                  type="range"
                  min="0.1"
                  max="5"
                  step="0.1"
                  value={volatility}
                  onChange={(e) => setVolatility(parseFloat(e.target.value))}
                  className="w-full"
                />
              </div>

              <div className="mb-4">
                <label className="text-sm mb-2 block" style={{ color: '#D4B8E0' }}>Set Cash Balance</label>
                <input
                  type="number"
                  value={cash}
                  onChange={(e) => setCash(parseFloat(e.target.value) || 0)}
                  className="w-full p-3 rounded-xl text-white font-bold"
                  style={{ backgroundColor: '#9163A8' }}
                />
              </div>
            </div>
          </div>
        );

      default:
        return null;
    }
  };

  return (
    <div className="min-h-screen max-w-md mx-auto relative" style={{ backgroundColor: '#2D1B4E' }}>
      {/* Header */}
      <div className="px-4 pt-12 pb-3 flex justify-between items-center border-b sticky top-0 z-40" style={{ backgroundColor: '#1E1036', borderColor: '#6B4D8A' }}>
        <h1 className="text-2xl font-black tracking-tight">
          <span 
            className="px-3 py-1 rounded-lg"
            style={{ 
              color: '#F4E4FA',
              textShadow: '0 0 20px #B487C3, 0 0 40px #B487C3',
              border: '2px solid #1E1036',
              backgroundColor: 'rgba(30, 16, 54, 0.5)'
            }}
          >
            Bobbin'Hood
          </span>
        </h1>
        <div className="flex items-center gap-2">
          <div className="w-2 h-2 rounded-full animate-pulse" style={{ backgroundColor: '#22C55E' }}></div>
          <span className="text-xs" style={{ color: '#D4B8E0' }}>Live</span>
        </div>
      </div>

      {/* Content */}
      <div className="overflow-y-auto" style={{ height: 'calc(100vh - 140px)' }}>
        {renderContent()}
      </div>

      {/* Trade Modal */}
      <TradeModal
        stock={selectedStock}
        onClose={() => setSelectedStock(null)}
        portfolio={portfolio}
        setPortfolio={setPortfolio}
        cash={cash}
        setCash={setCash}
        apiKey={finnhubKey}
      />

      {/* Bottom Navigation */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto border-t pb-6" style={{ backgroundColor: '#1E1036', borderColor: '#6B4D8A' }}>
        <div className="flex justify-around py-2">
          {[
            { id: 'home', icon: 'M3 12l2-2m0 0l7-7 7 7M5 10v10a1 1 0 001 1h3m10-11l2 2m-2-2v10a1 1 0 01-1 1h-3m-6 0a1 1 0 001-1v-4a1 1 0 011-1h2a1 1 0 011 1v4a1 1 0 001 1m-6 0h6', label: 'Home' },
            { id: 'search', icon: 'M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z', label: 'Search' },
            { id: 'whatif', icon: 'M8.228 9c.549-1.165 2.03-2 3.772-2 2.21 0 4 1.343 4 3 0 1.4-1.278 2.575-3.006 2.907-.542.104-.994.54-.994 1.093m0 3h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z', label: 'What If' },
            { id: 'account', icon: 'M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z', label: 'Account' },
          ].map(tab => (
            <button
              key={tab.id}
              onClick={() => setActiveTab(tab.id)}
              className="flex flex-col items-center p-2 transition-all"
              style={{ color: activeTab === tab.id ? '#F4E4FA' : '#9163A8' }}
            >
              <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" strokeWidth={activeTab === tab.id ? 2.5 : 2}>
                <path strokeLinecap="round" strokeLinejoin="round" d={tab.icon} />
              </svg>
              <span className="text-xs mt-1 font-medium">{tab.label}</span>
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
