@echo off
REM PostFlow Backend Health Check Script (Windows)

echo ==================================
echo PostFlow Backend Health Check
echo ==================================
echo.

REM Test 1: Root endpoint
echo Test 1: Testing root endpoint (http://localhost:5000/)...
curl -s -o nul -w "HTTP %%{http_code}" http://localhost:5000/
if %errorlevel% equ 0 (
    echo PASS: Backend root endpoint is responding
    curl -s http://localhost:5000/
) else (
    echo FAIL: Backend not responding
    echo    Make sure backend is running: cd dotnet-backend ^&^& dotnet run
)
echo.

REM Test 2: Health endpoint
echo Test 2: Testing health endpoint (http://localhost:5000/health)...
curl -s http://localhost:5000/health
if %errorlevel% equ 0 (
    echo PASS: Health endpoint is responding
) else (
    echo FAIL: Health endpoint not responding
)
echo.

REM Test 3: Swagger UI
echo Test 3: Testing Swagger UI (http://localhost:5000/swagger)...
echo    Visit: http://localhost:5000/swagger
echo.

REM Test 4: Check if port 5000 is in use
echo Test 4: Checking if port 5000 is in use...
netstat -ano | findstr :5000
if %errorlevel% equ 0 (
    echo PASS: Port 5000 is in use
) else (
    echo FAIL: Port 5000 is not in use
    echo    Start backend: cd dotnet-backend ^&^& dotnet run
)
echo.

REM Summary
echo ==================================
echo Summary
echo ==================================
echo.
echo If all tests pass, your backend is running correctly!
echo.
echo Common Issues:
echo   - Backend not running: cd dotnet-backend ^&^& dotnet run --urls=http://localhost:5000
echo   - Port already in use: Change port with --urls=http://localhost:5001
echo   - Database connection: Make sure SQL Server is running
echo.
echo Next Steps:
echo   1. Visit Swagger UI: http://localhost:5000/swagger
echo   2. Configure Google OAuth in appsettings.json
echo   3. Test OAuth flow from frontend
echo.

pause
