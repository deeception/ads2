from fastapi import FastAPI, APIRouter, HTTPException, Request
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field
from typing import List, Optional, Dict, Any
import uuid
from datetime import datetime
import aiohttp
import asyncio
import json
from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# API Keys
GOOGLE_AI_API_KEY = os.environ.get('GOOGLE_AI_API_KEY')
ALPHA_VANTAGE_API_KEY = os.environ.get('ALPHA_VANTAGE_API_KEY')
NEWS_API_KEY = os.environ.get('NEWS_API_KEY')

# Create the main app without a prefix
app = FastAPI(title="ADS - Analytics + Data + Stock", version="1.0.0")

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Pydantic Models
class Stock(BaseModel):
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    ticker: str
    quantity: int
    buy_price: float
    company_name: Optional[str] = None
    current_price: Optional[float] = None
    created_at: datetime = Field(default_factory=datetime.utcnow)

class StockCreate(BaseModel):
    ticker: str
    quantity: int
    buy_price: float

class Portfolio(BaseModel):
    stocks: List[Stock]
    total_value: float
    total_gain_loss: float
    total_gain_loss_percentage: float

class AIAnalysisRequest(BaseModel):
    portfolio: List[Dict[str, Any]]

class AIResponse(BaseModel):
    analysis: str
    suggestions: List[str]
    risk_level: str
    diversification_score: str

class NewsItem(BaseModel):
    title: str
    description: str
    url: str
    source: str
    published_at: str
    sentiment: Optional[str] = None

class StockSuggestion(BaseModel):
    ticker: str
    company_name: str
    reason: str
    sector: str
    price_range: str

# Helper Functions
async def fetch_stock_data(ticker: str) -> Dict[str, Any]:
    """Fetch stock data from Alpha Vantage API"""
    try:
        url = f"https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol={ticker}&apikey={ALPHA_VANTAGE_API_KEY}"
        
        async with aiohttp.ClientSession() as session:
            async with session.get(url) as response:
                data = await response.json()
                
                if "Global Quote" in data:
                    quote = data["Global Quote"]
                    return {
                        "symbol": quote.get("01. symbol", ticker),
                        "price": float(quote.get("05. price", 0)),
                        "change": quote.get("09. change", "0"),
                        "change_percent": quote.get("10. change percent", "0%")
                    }
                else:
                    # Fallback with mock data if API limit reached
                    return {
                        "symbol": ticker,
                        "price": 100.0,  # Mock price
                        "change": "0",
                        "change_percent": "0%"
                    }
    except Exception as e:
        logging.error(f"Error fetching stock data for {ticker}: {e}")
        return {
            "symbol": ticker,
            "price": 100.0,
            "change": "0",
            "change_percent": "0%"
        }

async def get_ai_analysis(portfolio_data: List[Dict[str, Any]]) -> Dict[str, Any]:
    """Get AI analysis of portfolio using Gemini"""
    try:
        # Create chat instance with Gemini
        chat = LlmChat(
            api_key=GOOGLE_AI_API_KEY,
            session_id=f"portfolio_analysis_{uuid.uuid4()}",
            system_message="You are a professional financial advisor specializing in portfolio analysis. Provide clear, actionable insights about investment portfolios."
        ).with_model("gemini", "gemini-2.0-flash")
        
        # Prepare portfolio summary for AI
        portfolio_summary = []
        for stock in portfolio_data:
            portfolio_summary.append(f"{stock['ticker']}: {stock['quantity']} shares at ${stock['buy_price']} each")
        
        prompt = f"""
        Analyze this investment portfolio and provide insights:
        
        Portfolio Holdings:
        {chr(10).join(portfolio_summary)}
        
        Please provide:
        1. Overall portfolio analysis (diversification, risk level)
        2. Sector exposure analysis
        3. Three specific improvement suggestions
        4. Risk assessment (Low/Medium/High)
        5. Diversification score (Poor/Fair/Good/Excellent)
        
        Keep the response concise and actionable.
        """
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse the AI response
        analysis_lines = response.split('\n')
        suggestions = []
        risk_level = "Medium"
        diversification_score = "Fair"
        
        # Extract suggestions and other info from response
        for line in analysis_lines:
            if any(keyword in line.lower() for keyword in ['suggest', 'recommend', 'consider', 'should']):
                suggestions.append(line.strip('- ').strip())
            if 'risk' in line.lower() and any(level in line.lower() for level in ['low', 'medium', 'high']):
                if 'low' in line.lower():
                    risk_level = "Low"
                elif 'high' in line.lower():
                    risk_level = "High"
            if 'diversification' in line.lower():
                if 'excellent' in line.lower():
                    diversification_score = "Excellent"
                elif 'good' in line.lower():
                    diversification_score = "Good"
                elif 'poor' in line.lower():
                    diversification_score = "Poor"
        
        return {
            "analysis": response,
            "suggestions": suggestions[:3],  # Top 3 suggestions
            "risk_level": risk_level,
            "diversification_score": diversification_score
        }
        
    except Exception as e:
        logging.error(f"Error in AI analysis: {e}")
        return {
            "analysis": "Unable to generate AI analysis at this time. Please check your portfolio manually.",
            "suggestions": ["Diversify across sectors", "Consider index funds", "Review risk tolerance"],
            "risk_level": "Medium",
            "diversification_score": "Fair"
        }

# API Routes

@api_router.get("/")
async def root():
    return {"message": "ADS - Analytics + Data + Stock API", "version": "1.0.0"}

@api_router.post("/portfolio", response_model=Stock)
async def add_stock(stock_data: StockCreate):
    """Add a new stock to the portfolio"""
    try:
        # Fetch current stock data
        stock_info = await fetch_stock_data(stock_data.ticker)
        
        stock = Stock(
            ticker=stock_data.ticker.upper(),
            quantity=stock_data.quantity,
            buy_price=stock_data.buy_price,
            current_price=stock_info["price"],
            company_name=stock_info["symbol"]
        )
        
        # Insert into database
        await db.portfolio.insert_one(stock.dict())
        return stock
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error adding stock: {str(e)}")

@api_router.get("/portfolio", response_model=Portfolio)
async def get_portfolio():
    """Get complete portfolio with calculations"""
    try:
        # Fetch all stocks from database
        stocks_cursor = db.portfolio.find()
        stocks_list = await stocks_cursor.to_list(1000)
        
        if not stocks_list:
            return Portfolio(
                stocks=[],
                total_value=0,
                total_gain_loss=0,
                total_gain_loss_percentage=0
            )
        
        # Update current prices and calculate totals
        stocks = []
        total_invested = 0
        total_current_value = 0
        
        for stock_data in stocks_list:
            # Fetch current price
            stock_info = await fetch_stock_data(stock_data["ticker"])
            current_price = stock_info["price"]
            
            stock = Stock(**stock_data)
            stock.current_price = current_price
            
            # Calculate values
            invested_value = stock.quantity * stock.buy_price
            current_value = stock.quantity * current_price
            
            total_invested += invested_value
            total_current_value += current_value
            
            stocks.append(stock)
        
        # Calculate overall gain/loss
        total_gain_loss = total_current_value - total_invested
        total_gain_loss_percentage = (total_gain_loss / total_invested * 100) if total_invested > 0 else 0
        
        return Portfolio(
            stocks=stocks,
            total_value=total_current_value,
            total_gain_loss=total_gain_loss,
            total_gain_loss_percentage=total_gain_loss_percentage
        )
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching portfolio: {str(e)}")

@api_router.delete("/portfolio/{stock_id}")
async def remove_stock(stock_id: str):
    """Remove a stock from the portfolio"""
    try:
        result = await db.portfolio.delete_one({"id": stock_id})
        if result.deleted_count == 0:
            raise HTTPException(status_code=404, detail="Stock not found")
        return {"message": "Stock removed successfully"}
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error removing stock: {str(e)}")

@api_router.post("/analysis", response_model=AIResponse)
async def get_portfolio_analysis(request: AIAnalysisRequest):
    """Get AI-powered portfolio analysis"""
    try:
        analysis = await get_ai_analysis(request.portfolio)
        return AIResponse(**analysis)
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating analysis: {str(e)}")

@api_router.get("/stock/{ticker}")
async def get_stock_info(ticker: str):
    """Get detailed information about a specific stock"""
    try:
        stock_data = await fetch_stock_data(ticker)
        return stock_data
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error fetching stock info: {str(e)}")

@api_router.get("/news")
async def get_financial_news(ticker: Optional[str] = None, limit: int = 5):
    """Get financial news, optionally filtered by ticker"""
    try:
        if ticker:
            url = f"https://newsapi.org/v2/everything?q={ticker}+stock&apiKey={NEWS_API_KEY}&pageSize={limit}&sortBy=publishedAt"
        else:
            url = f"https://newsapi.org/v2/everything?q=stock+market+finance&apiKey={NEWS_API_KEY}&pageSize={limit}&sortBy=publishedAt"
        
        async with aiohttp.ClientSession() as session:
            async with session.get(url) as response:
                data = await response.json()
                
                news_items = []
                if "articles" in data:
                    for article in data["articles"][:limit]:
                        news_item = NewsItem(
                            title=article.get("title", ""),
                            description=article.get("description", ""),
                            url=article.get("url", ""),
                            source=article.get("source", {}).get("name", "Unknown"),
                            published_at=article.get("publishedAt", ""),
                            sentiment="neutral"  # Could add sentiment analysis later
                        )
                        news_items.append(news_item)
                
                return {"news": news_items}
        
    except Exception as e:
        logging.error(f"Error fetching news: {e}")
        # Return sample news if API fails
        return {
            "news": [
                NewsItem(
                    title="Sample Financial News",
                    description="This is sample financial news content.",
                    url="https://example.com",
                    source="Sample Source",
                    published_at=datetime.utcnow().isoformat(),
                    sentiment="neutral"
                )
            ]
        }

@api_router.post("/suggestions")
async def get_stock_suggestions(request: AIAnalysisRequest):
    """Get AI-powered stock suggestions based on portfolio"""
    try:
        # Create chat instance for suggestions
        chat = LlmChat(
            api_key=GOOGLE_AI_API_KEY,
            session_id=f"stock_suggestions_{uuid.uuid4()}",
            system_message="You are a financial advisor who suggests stocks for portfolio diversification."
        ).with_model("gemini", "gemini-2.0-flash")
        
        # Prepare portfolio summary
        portfolio_tickers = [stock["ticker"] for stock in request.portfolio]
        
        prompt = f"""
        Based on this portfolio: {', '.join(portfolio_tickers)}
        
        Suggest 3 different stocks for diversification. For each suggestion, provide:
        - Ticker symbol
        - Company name
        - Reason for recommendation
        - Sector
        - Approximate price range
        
        Format your response as:
        1. TICKER: Company Name - Reason - Sector - $XX-$YY
        2. TICKER: Company Name - Reason - Sector - $XX-$YY  
        3. TICKER: Company Name - Reason - Sector - $XX-$YY
        """
        
        user_message = UserMessage(text=prompt)
        response = await chat.send_message(user_message)
        
        # Parse AI response to extract suggestions
        suggestions = []
        lines = response.split('\n')
        
        for line in lines:
            if ':' in line and any(char.isdigit() for char in line):
                try:
                    # Extract ticker, company, reason, sector, price
                    parts = line.split(':')[1].split(' - ')
                    if len(parts) >= 4:
                        suggestions.append(StockSuggestion(
                            ticker=line.split(':')[0].strip('123. ').strip(),
                            company_name=parts[0].strip(),
                            reason=parts[1].strip(),
                            sector=parts[2].strip(),
                            price_range=parts[3].strip()
                        ))
                except:
                    continue
        
        # Fallback suggestions if parsing fails
        if not suggestions:
            suggestions = [
                StockSuggestion(
                    ticker="SPY",
                    company_name="SPDR S&P 500 ETF",
                    reason="Broad market diversification",
                    sector="ETF",
                    price_range="$400-$500"
                ),
                StockSuggestion(
                    ticker="VTI",
                    company_name="Vanguard Total Stock Market ETF",
                    reason="Total market exposure",
                    sector="ETF",
                    price_range="$200-$300"
                ),
                StockSuggestion(
                    ticker="BND",
                    company_name="Vanguard Total Bond Market ETF",
                    reason="Fixed income diversification",
                    sector="Bonds",
                    price_range="$70-$90"
                )
            ]
        
        return {"suggestions": suggestions[:3]}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Error generating suggestions: {str(e)}")

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()