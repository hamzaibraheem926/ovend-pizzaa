import subprocess
import sys

print("جاري تثبيت المكتبات (FastAPI, Uvicorn, Multipart)... انتظر ثواني...")

# هذا الأمر يجبر بايثون على تثبيت كل المكتبات المطلوبة دفعة واحدة
subprocess.check_call([sys.executable, "-m", "pip", "install", "fastapi", "uvicorn", "python-multipart"])

print("✅ تم التثبيت بنجاح وبدون استخدام الـ Terminal! يمكنك إغلاق الملف الآن.")