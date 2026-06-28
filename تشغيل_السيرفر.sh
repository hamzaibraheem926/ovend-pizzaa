#!/bin/bash
echo "===================================="
echo "  تشغيل سيرفر Oven'd Pizza"
echo "===================================="
echo ""

# تثبيت المكتبات المطلوبة
echo "جاري تثبيت المكتبات..."
pip3 install fastapi uvicorn python-multipart --quiet

echo ""
echo "===================================="
echo " السيرفر يعمل الآن على:"
echo " http://127.0.0.1:8080"
echo ""
echo " افتح المتصفح على الرابط أعلاه"
echo " اضغط Ctrl+C لإيقاف السيرفر"
echo "===================================="
echo ""

uvicorn app:app --host 127.0.0.1 --port 8080 --reload
