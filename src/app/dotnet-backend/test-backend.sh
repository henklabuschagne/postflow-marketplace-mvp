#!/bin/bash

# PostFlow Backend Health Check Script
echo "=================================="
echo "PostFlow Backend Health Check"
echo "=================================="
echo ""

# Test 1: Root endpoint
echo "Test 1: Testing root endpoint (http://localhost:5000/)..."
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/ 2>/dev/null)
if [ "$RESPONSE" == "200" ]; then
    echo "✅ PASS: Backend root endpoint is responding"
    curl -s http://localhost:5000/ | jq .
else
    echo "❌ FAIL: Backend not responding (HTTP $RESPONSE)"
    echo "   Make sure backend is running: cd dotnet-backend && dotnet run"
fi
echo ""

# Test 2: Health endpoint
echo "Test 2: Testing health endpoint (http://localhost:5000/health)..."
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/health 2>/dev/null)
if [ "$RESPONSE" == "200" ]; then
    echo "✅ PASS: Health endpoint is responding"
    curl -s http://localhost:5000/health | jq .
else
    echo "❌ FAIL: Health endpoint not responding (HTTP $RESPONSE)"
fi
echo ""

# Test 3: Swagger UI
echo "Test 3: Testing Swagger UI (http://localhost:5000/swagger)..."
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/swagger 2>/dev/null)
if [ "$RESPONSE" == "200" ] || [ "$RESPONSE" == "301" ] || [ "$RESPONSE" == "302" ]; then
    echo "✅ PASS: Swagger UI is available"
    echo "   Visit: http://localhost:5000/swagger"
else
    echo "❌ FAIL: Swagger UI not available (HTTP $RESPONSE)"
fi
echo ""

# Test 4: Storage OAuth endpoint
echo "Test 4: Testing Storage OAuth URL endpoint..."
echo "   (This will fail with 401 Unauthorized if you're not logged in - that's expected)"
RESPONSE=$(curl -s -o /dev/null -w "%{http_code}" http://localhost:5000/api/v1/storage/oauth/google/url 2>/dev/null)
if [ "$RESPONSE" == "401" ]; then
    echo "✅ PASS: Endpoint exists (requires authentication)"
elif [ "$RESPONSE" == "200" ]; then
    echo "✅ PASS: Endpoint responding"
else
    echo "⚠️  WARN: Unexpected response (HTTP $RESPONSE)"
fi
echo ""

# Test 5: Check if port 5000 is in use
echo "Test 5: Checking if port 5000 is in use..."
if command -v lsof &> /dev/null; then
    # macOS/Linux
    PORT_CHECK=$(lsof -i :5000 2>/dev/null)
    if [ -n "$PORT_CHECK" ]; then
        echo "✅ PASS: Port 5000 is in use"
        echo "$PORT_CHECK"
    else
        echo "❌ FAIL: Port 5000 is not in use"
        echo "   Start backend: cd dotnet-backend && dotnet run"
    fi
elif command -v netstat &> /dev/null; then
    # Windows (Git Bash)
    PORT_CHECK=$(netstat -ano | grep :5000 2>/dev/null)
    if [ -n "$PORT_CHECK" ]; then
        echo "✅ PASS: Port 5000 is in use"
    else
        echo "❌ FAIL: Port 5000 is not in use"
    fi
else
    echo "⚠️  SKIP: Cannot check port (lsof/netstat not available)"
fi
echo ""

# Summary
echo "=================================="
echo "Summary"
echo "=================================="
echo ""
echo "If all tests pass, your backend is running correctly!"
echo ""
echo "Common Issues:"
echo "  - Backend not running: cd dotnet-backend && dotnet run --urls=http://localhost:5000"
echo "  - Port already in use: Change port with --urls=http://localhost:5001"
echo "  - Database connection: Make sure SQL Server is running"
echo ""
echo "Next Steps:"
echo "  1. Visit Swagger UI: http://localhost:5000/swagger"
echo "  2. Configure Google OAuth in appsettings.json"
echo "  3. Test OAuth flow from frontend"
echo ""
