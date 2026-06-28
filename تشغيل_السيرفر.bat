@echo off
echo ====================================
echo   تشغيل سيرفر Oven'd Pizza
echo ====================================
echo.

REM التحقق من وجود Python
python --version >nul 2>&1
if %errorlevel% neq 0 (
    echo [خطأ] Python غير مثبت على جهازك!
    echo قم بتحميله من: https://www.python.org/downloads/
    pause
    exit /b
)

REM تثبيت المكتبات المطلوبة تلقائياً
echo جاري تثبيت المكتبات المطلوبة...
pip install fastapi uvicorn python-multipart --quiet

echo.
echo ====================================
echo  السيرفر يعمل الآن على:
echo  http://127.0.0.1:8080
echo.
echo  افتح المتصفح على الرابط أعلاه
echo  اضغط Ctrl+C لإيقاف السيرفر
echo ====================================
echo.

REM تشغيل السيرفر
uvicorn app:app --host 127.0.0.1 --port 8080 --reload

pause
