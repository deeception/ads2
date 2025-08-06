#!/usr/bin/env python3
"""
Backend API Testing for ADS (Analytics + Data + Stock) Application
Tests all backend endpoints with realistic data scenarios
"""

import requests
import json
import time
from typing import Dict, List, Any
import uuid

# Configuration
BASE_URL = "https://cad2f047-1e8d-494e-b619-bfe22ba488f3.preview.emergentagent.com/api"
TIMEOUT = 30

class ADSBackendTester:
    def __init__(self):
        self.session = requests.Session()
        self.test_results = []
        self.added_stocks = []  # Track stocks added during testing
        
    def log_test(self, test_name: str, success: bool, details: str, response_data: Any = None):
        """Log test results"""
        result = {
            "test": test_name,
            "success": success,
            "details": details,
            "response_data": response_data,
            "timestamp": time.strftime("%Y-%m-%d %H:%M:%S")
        }
        self.test_results.append(result)
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status} {test_name}: {details}")
        
    def test_health_check(self):
        """Test basic API health check"""
        try:
            response = self.session.get(f"{BASE_URL}/", timeout=TIMEOUT)
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "ADS" in data["message"]:
                    self.log_test("Health Check", True, "API is responding correctly", data)
                    return True
                else:
                    self.log_test("Health Check", False, f"Unexpected response format: {data}")
                    return False
            else:
                self.log_test("Health Check", False, f"HTTP {response.status_code}: {response.text}")
                return False
        except Exception as e:
            self.log_test("Health Check", False, f"Connection error: {str(e)}")
            return False
    
    def test_add_stock(self, ticker: str, quantity: int, buy_price: float):
        """Test adding a stock to portfolio"""
        try:
            stock_data = {
                "ticker": ticker,
                "quantity": quantity,
                "buy_price": buy_price
            }
            
            response = self.session.post(
                f"{BASE_URL}/portfolio",
                json=stock_data,
                timeout=TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                if "id" in data and data["ticker"] == ticker.upper():
                    self.added_stocks.append(data["id"])
                    self.log_test(
                        f"Add Stock ({ticker})", 
                        True, 
                        f"Successfully added {quantity} shares of {ticker} at ${buy_price}",
                        data
                    )
                    return True, data
                else:
                    self.log_test(f"Add Stock ({ticker})", False, f"Invalid response format: {data}")
                    return False, None
            else:
                self.log_test(f"Add Stock ({ticker})", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_test(f"Add Stock ({ticker})", False, f"Error: {str(e)}")
            return False, None
    
    def test_get_portfolio(self):
        """Test retrieving complete portfolio"""
        try:
            response = self.session.get(f"{BASE_URL}/portfolio", timeout=TIMEOUT)
            
            if response.status_code == 200:
                data = response.json()
                if "stocks" in data and "total_value" in data:
                    stock_count = len(data["stocks"])
                    total_value = data["total_value"]
                    gain_loss = data.get("total_gain_loss", 0)
                    
                    self.log_test(
                        "Get Portfolio", 
                        True, 
                        f"Retrieved portfolio with {stock_count} stocks, total value: ${total_value:.2f}, gain/loss: ${gain_loss:.2f}",
                        data
                    )
                    return True, data
                else:
                    self.log_test("Get Portfolio", False, f"Invalid response format: {data}")
                    return False, None
            else:
                self.log_test("Get Portfolio", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_test("Get Portfolio", False, f"Error: {str(e)}")
            return False, None
    
    def test_remove_stock(self, stock_id: str, ticker: str = ""):
        """Test removing a stock from portfolio"""
        try:
            response = self.session.delete(f"{BASE_URL}/portfolio/{stock_id}", timeout=TIMEOUT)
            
            if response.status_code == 200:
                data = response.json()
                if "message" in data and "removed" in data["message"].lower():
                    self.log_test(
                        f"Remove Stock ({ticker})", 
                        True, 
                        f"Successfully removed stock {stock_id}",
                        data
                    )
                    return True
                else:
                    self.log_test(f"Remove Stock ({ticker})", False, f"Unexpected response: {data}")
                    return False
            elif response.status_code == 404:
                self.log_test(f"Remove Stock ({ticker})", False, "Stock not found (404)")
                return False
            else:
                self.log_test(f"Remove Stock ({ticker})", False, f"HTTP {response.status_code}: {response.text}")
                return False
                
        except Exception as e:
            self.log_test(f"Remove Stock ({ticker})", False, f"Error: {str(e)}")
            return False
    
    def test_stock_data(self, ticker: str):
        """Test fetching individual stock data"""
        try:
            response = self.session.get(f"{BASE_URL}/stock/{ticker}", timeout=TIMEOUT)
            
            if response.status_code == 200:
                data = response.json()
                if "symbol" in data and "price" in data:
                    price = data["price"]
                    change = data.get("change", "N/A")
                    self.log_test(
                        f"Stock Data ({ticker})", 
                        True, 
                        f"Retrieved {ticker} data: price=${price}, change={change}",
                        data
                    )
                    return True, data
                else:
                    self.log_test(f"Stock Data ({ticker})", False, f"Invalid response format: {data}")
                    return False, None
            else:
                self.log_test(f"Stock Data ({ticker})", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_test(f"Stock Data ({ticker})", False, f"Error: {str(e)}")
            return False, None
    
    def test_ai_analysis(self, portfolio_data: List[Dict]):
        """Test AI portfolio analysis"""
        try:
            analysis_request = {"portfolio": portfolio_data}
            
            response = self.session.post(
                f"{BASE_URL}/analysis",
                json=analysis_request,
                timeout=TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                if "analysis" in data and "risk_level" in data and "diversification_score" in data:
                    risk_level = data["risk_level"]
                    diversification = data["diversification_score"]
                    suggestions_count = len(data.get("suggestions", []))
                    
                    self.log_test(
                        "AI Portfolio Analysis", 
                        True, 
                        f"Generated analysis: Risk={risk_level}, Diversification={diversification}, {suggestions_count} suggestions",
                        data
                    )
                    return True, data
                else:
                    self.log_test("AI Portfolio Analysis", False, f"Invalid response format: {data}")
                    return False, None
            else:
                self.log_test("AI Portfolio Analysis", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_test("AI Portfolio Analysis", False, f"Error: {str(e)}")
            return False, None
    
    def test_stock_suggestions(self, portfolio_data: List[Dict]):
        """Test AI stock suggestions"""
        try:
            suggestion_request = {"portfolio": portfolio_data}
            
            response = self.session.post(
                f"{BASE_URL}/suggestions",
                json=suggestion_request,
                timeout=TIMEOUT
            )
            
            if response.status_code == 200:
                data = response.json()
                if "suggestions" in data:
                    suggestions_count = len(data["suggestions"])
                    tickers = [s.get("ticker", "N/A") for s in data["suggestions"]]
                    
                    self.log_test(
                        "AI Stock Suggestions", 
                        True, 
                        f"Generated {suggestions_count} suggestions: {', '.join(tickers)}",
                        data
                    )
                    return True, data
                else:
                    self.log_test("AI Stock Suggestions", False, f"Invalid response format: {data}")
                    return False, None
            else:
                self.log_test("AI Stock Suggestions", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_test("AI Stock Suggestions", False, f"Error: {str(e)}")
            return False, None
    
    def test_financial_news(self, ticker: str = None):
        """Test financial news fetching"""
        try:
            url = f"{BASE_URL}/news"
            if ticker:
                url += f"?ticker={ticker}&limit=3"
            else:
                url += "?limit=5"
            
            response = self.session.get(url, timeout=TIMEOUT)
            
            if response.status_code == 200:
                data = response.json()
                if "news" in data:
                    news_count = len(data["news"])
                    test_name = f"Financial News ({ticker})" if ticker else "Financial News (General)"
                    
                    self.log_test(
                        test_name, 
                        True, 
                        f"Retrieved {news_count} news articles",
                        data
                    )
                    return True, data
                else:
                    self.log_test("Financial News", False, f"Invalid response format: {data}")
                    return False, None
            else:
                self.log_test("Financial News", False, f"HTTP {response.status_code}: {response.text}")
                return False, None
                
        except Exception as e:
            self.log_test("Financial News", False, f"Error: {str(e)}")
            return False, None
    
    def run_comprehensive_tests(self):
        """Run all backend tests in logical order"""
        print("=" * 60)
        print("ADS Backend API Testing Started")
        print("=" * 60)
        
        # Test 1: Health Check
        if not self.test_health_check():
            print("❌ API is not responding. Stopping tests.")
            return False
        
        print("\n" + "=" * 40)
        print("PORTFOLIO CRUD OPERATIONS TESTING")
        print("=" * 40)
        
        # Test 2: Add multiple stocks to portfolio
        test_stocks = [
            ("AAPL", 10, 150.25),
            ("GOOGL", 5, 2800.50),
            ("TSLA", 8, 245.75),
            ("MSFT", 12, 380.00)
        ]
        
        portfolio_data = []
        for ticker, quantity, buy_price in test_stocks:
            success, stock_data = self.test_add_stock(ticker, quantity, buy_price)
            if success and stock_data:
                portfolio_data.append({
                    "ticker": ticker,
                    "quantity": quantity,
                    "buy_price": buy_price
                })
        
        # Test 3: Get complete portfolio
        success, portfolio_response = self.test_get_portfolio()
        
        print("\n" + "=" * 40)
        print("STOCK DATA INTEGRATION TESTING")
        print("=" * 40)
        
        # Test 4: Individual stock data fetching
        stock_tickers = ["AAPL", "GOOGL", "TSLA", "MSFT", "NVDA"]
        for ticker in stock_tickers:
            self.test_stock_data(ticker)
        
        print("\n" + "=" * 40)
        print("AI INTEGRATION TESTING")
        print("=" * 40)
        
        # Test 5: AI Portfolio Analysis (only if we have portfolio data)
        if portfolio_data:
            self.test_ai_analysis(portfolio_data)
            
            # Test 6: AI Stock Suggestions
            self.test_stock_suggestions(portfolio_data)
        else:
            self.log_test("AI Analysis", False, "No portfolio data available for AI testing")
            self.log_test("AI Suggestions", False, "No portfolio data available for AI testing")
        
        print("\n" + "=" * 40)
        print("NEWS API TESTING")
        print("=" * 40)
        
        # Test 7: Financial News
        self.test_financial_news()  # General news
        self.test_financial_news("AAPL")  # Ticker-specific news
        
        print("\n" + "=" * 40)
        print("CLEANUP TESTING")
        print("=" * 40)
        
        # Test 8: Remove stocks (cleanup)
        for i, stock_id in enumerate(self.added_stocks):
            ticker = test_stocks[i][0] if i < len(test_stocks) else "Unknown"
            self.test_remove_stock(stock_id, ticker)
        
        # Final portfolio check
        self.test_get_portfolio()
        
        return True
    
    def print_summary(self):
        """Print test summary"""
        print("\n" + "=" * 60)
        print("TEST SUMMARY")
        print("=" * 60)
        
        total_tests = len(self.test_results)
        passed_tests = sum(1 for result in self.test_results if result["success"])
        failed_tests = total_tests - passed_tests
        
        print(f"Total Tests: {total_tests}")
        print(f"Passed: {passed_tests}")
        print(f"Failed: {failed_tests}")
        print(f"Success Rate: {(passed_tests/total_tests*100):.1f}%")
        
        if failed_tests > 0:
            print("\nFAILED TESTS:")
            for result in self.test_results:
                if not result["success"]:
                    print(f"❌ {result['test']}: {result['details']}")
        
        print("\n" + "=" * 60)

def main():
    """Main testing function"""
    tester = ADSBackendTester()
    
    try:
        tester.run_comprehensive_tests()
        tester.print_summary()
        
        # Save detailed results to file
        with open("/app/backend_test_results.json", "w") as f:
            json.dump(tester.test_results, f, indent=2)
        
        print(f"\nDetailed results saved to: /app/backend_test_results.json")
        
    except KeyboardInterrupt:
        print("\n\nTesting interrupted by user")
        tester.print_summary()
    except Exception as e:
        print(f"\n\nUnexpected error during testing: {e}")
        tester.print_summary()

if __name__ == "__main__":
    main()