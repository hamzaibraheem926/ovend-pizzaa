from fastapi import FastAPI, Request, UploadFile, File, HTTPException, Header, Depends
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from fastapi.responses import FileResponse
import sqlite3
import json
import os
import uuid
import shutil
import secrets

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# ====================================================
# 🔒 حماية لوحة التحكم بكلمة سر
# ====================================================
# غيّر كلمة السر هنا فقط، ولا تحتاج تعديل أي مكان آخر في الكود
ADMIN_PASSWORD = "pizza2026"

# تذاكر الدخول الصحيحة (تُخزن في الذاكرة، تُمسح تلقائياً عند إعادة تشغيل السيرفر)
valid_tokens = set()


def verify_admin_token(x_admin_token: str = Header(default=None)):
    """دالة حماية تُستخدم في كل عمليات الأدمن (إضافة/حذف/تعديل)."""
    if not x_admin_token or x_admin_token not in valid_tokens:
        raise HTTPException(status_code=401, detail="غير مسموح، يرجى تسجيل الدخول أولاً")
    return True

# ====================================================
# 📁 مجلد رفع الصور - يتم تخزين الصور فعلياً على السيرفر
# ====================================================
UPLOAD_DIR = "uploads/pizza_images"
os.makedirs(UPLOAD_DIR, exist_ok=True)

# يجعل مجلد الصور متاحاً عبر رابط مباشر: http://127.0.0.1:8080/uploads/pizza_images/xxx.jpg
app.mount("/uploads", StaticFiles(directory="uploads"), name="uploads")


def init_db():
    conn = sqlite3.connect("orders.db")
    cursor = conn.cursor()

    # 1. جدول الطلبات (يشمل طريقة الدفع والملاحظات)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS pizza_orders (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            items TEXT,
            total_price REAL,
            customer_notes TEXT,
            payment_method TEXT,
            timestamp TEXT,
            status TEXT DEFAULT 'طلب جديد'
        )
    """)

    # 2. جدول المنيو (حقل الـ images لتخزين روابط الصور المتعددة مفصولة بفاصلة)
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS pizza_menu (
            id TEXT PRIMARY KEY,
            title TEXT,
            category TEXT DEFAULT 'classic',
            price_small REAL,
            price_medium REAL,
            price_large REAL,
            images TEXT,
            desc TEXT
        )
    """)

    # 3. جدول خيارات العجين
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS crust_options (
            id TEXT PRIMARY KEY,
            name TEXT,
            price_small REAL,
            price_medium REAL,
            price_large REAL
        )
    """)

    # 4. جدول الإضافات
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS toppings_options (
            id TEXT PRIMARY KEY,
            name TEXT,
            price_small REAL,
            price_medium REAL,
            price_large REAL
        )
    """)

    # ترقية جدول قديم إذا كان موجوداً بدون عمود category
    cursor.execute("PRAGMA table_info(pizza_menu)")
    cols = [c[1] for c in cursor.fetchall()]
    if "category" not in cols:
        cursor.execute("ALTER TABLE pizza_menu ADD COLUMN category TEXT DEFAULT 'classic'")

    # إدخال بيانات مبدئية إذا كانت الجداول فارغة
    cursor.execute("SELECT COUNT(*) FROM pizza_menu")
    if cursor.fetchone()[0] == 0:
        initial_menu = [
            ("margherita", "بيتزا مارغريتا الكلاسيكية", "classic", 50.00, 75.00, 100.00,
             "https://images.unsplash.com/photo-1513104890138-7c749659a591?w=700,https://images.unsplash.com/photo-1604068549290-dea0e4a305ca?w=700",
             "صلصة الطماطم الإيطالية، جبنة الموزاريلا الغنية، وزيت الزيتون مع ريحان طازج."),
            ("pepperoni", "بيتزا الببروني المقرمشة", "meat", 65.00, 90.00, 120.00,
             "https://images.unsplash.com/photo-1628840042765-356cda07504e?w=700,https://images.unsplash.com/photo-1628840042765-356cda07504e?w=701",
             "مغطاة بشرائح الببروني البقري المقرمش وجبنة الموزاريلا السائلة مع صلصة البيتزا الخاصة."),
            ("veggie", "بيتزا الفصول الأربعة النباتية", "veggie", 45.00, 68.00, 90.00,
             "https://images.unsplash.com/photo-1506354666786-959d6d497f1a?w=700",
             "مزيج صحي وشهي من الخضروات الطازجة الموسمية فوق طبقة جبن الموزاريلا."),
            ("four-cheese", "بيتزا الأجبان الأربعة الفاخرة", "veggie", 62.00, 88.00, 115.00,
             "https://images.unsplash.com/photo-1574071318508-1cdbab80d002?w=700",
             "مزيج فاخر من أربعة أنواع جبن إيطالي أصلي يذوب في الفم."),
            ("bbq", "بيتزا دجاج باربكيو المدخنة", "meat", 65.00, 92.00, 122.00,
             "https://images.unsplash.com/photo-1601924638867-3ec61f78dccc?w=700",
             "قطع دجاج مشوي مع صلصة الباربكيو المدخنة الخاصة وخليط الأجبان."),
        ]
        cursor.executemany(
            "INSERT INTO pizza_menu (id, title, category, price_small, price_medium, price_large, images, desc) VALUES (?, ?, ?, ?, ?, ?, ?, ?)",
            initial_menu
        )

    cursor.execute("SELECT COUNT(*) FROM crust_options")
    if cursor.fetchone()[0] == 0:
        initial_crusts = [
            ("normal", "عجين كلاسيكي عادي", 0.0, 0.0, 0.0),
            ("thin", "عجين إيطالي رفيع", 0.0, 5.0, 8.0),
            ("stuffed", "أطراف محشية جبنة", 15.0, 25.0, 35.0),
        ]
        cursor.executemany("INSERT INTO crust_options VALUES (?, ?, ?, ?, ?)", initial_crusts)

    cursor.execute("SELECT COUNT(*) FROM toppings_options")
    if cursor.fetchone()[0] == 0:
        initial_toppings = [
            ("extra_cheese", "جبنة موزاريلا زيادة", 10.0, 15.0, 22.0),
            ("mushroom", "مشروم طازج", 8.0, 12.0, 18.0),
            ("pepperoni_top", "ببروني زيادة", 15.0, 20.0, 30.0),
            ("olives", "زيتون أسود", 6.0, 9.0, 13.0),
            ("jalapeno", "جالابينو حار", 7.0, 10.0, 15.0),
        ]
        cursor.executemany("INSERT INTO toppings_options VALUES (?, ?, ?, ?, ?)", initial_toppings)

    conn.commit()
    conn.close()


init_db()


@app.post("/api/admin/login")
async def admin_login(request: Request):
    """تسجيل دخول الأدمن: يتحقق من كلمة السر ويرجع تذكرة دخول صالحة."""
    data = await request.json()
    password = data.get("password", "")

    if password != ADMIN_PASSWORD:
        raise HTTPException(status_code=401, detail="كلمة السر غير صحيحة")

    token = secrets.token_hex(24)
    valid_tokens.add(token)
    return {"status": "success", "token": token}


@app.get("/api/admin/verify")
def verify_session(authorized: bool = Depends(verify_admin_token)):
    """يُستخدم للتحقق السريع من صلاحية التذكرة الحالية."""
    return {"status": "success"}


@app.get("/api/menu")
def get_menu():
    conn = sqlite3.connect("orders.db")
    cursor = conn.cursor()
    cursor.execute("SELECT id, title, category, price_small, price_medium, price_large, images, desc FROM pizza_menu")
    menu_rows = cursor.fetchall()
    cursor.execute("SELECT * FROM crust_options")
    crust_rows = cursor.fetchall()
    cursor.execute("SELECT * FROM toppings_options")
    topping_rows = cursor.fetchall()
    conn.close()

    return {
        "menu": [
            {
                "id": r[0],
                "title": r[1],
                "category": r[2],
                "prices": {"small": r[3], "medium": r[4], "large": r[5]},
                "images": r[6],
                "desc": r[7],
            }
            for r in menu_rows
        ],
        "crusts": [{"id": r[0], "name": r[1], "prices": {"small": r[2], "medium": r[3], "large": r[4]}} for r in crust_rows],
        "toppings": [{"id": r[0], "name": r[1], "prices": {"small": r[2], "medium": r[3], "large": r[4]}} for r in topping_rows],
    }


@app.post("/api/admin/upload")
async def upload_image(file: UploadFile = File(...), authorized: bool = Depends(verify_admin_token)):
    """رفع صورة بيتزا فعلياً من جهاز الأدمن وتخزينها على السيرفر، يرجع رابط الصورة."""
    try:
        ext = os.path.splitext(file.filename)[1].lower() or ".jpg"
        if ext not in [".jpg", ".jpeg", ".png", ".webp", ".gif"]:
            return {"status": "error", "message": "صيغة الصورة غير مدعومة"}

        new_filename = f"{uuid.uuid4().hex}{ext}"
        filepath = os.path.join(UPLOAD_DIR, new_filename)

        with open(filepath, "wb") as buffer:
            shutil.copyfileobj(file.file, buffer)

        image_url = f"/uploads/pizza_images/{new_filename}"
        return {"status": "success", "url": image_url}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.post("/api/admin/menu")
async def add_or_update_item(request: Request, authorized: bool = Depends(verify_admin_token)):
    try:
        item = await request.json()
        conn = sqlite3.connect("orders.db")
        cursor = conn.cursor()
        cursor.execute("""
            INSERT INTO pizza_menu (id, title, category, price_small, price_medium, price_large, images, desc)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?)
            ON CONFLICT(id) DO UPDATE SET
                title=excluded.title, category=excluded.category, price_small=excluded.price_small,
                price_medium=excluded.price_medium, price_large=excluded.price_large,
                images=excluded.images, desc=excluded.desc
        """, (
            item['id'], item['title'], item.get('category', 'classic'),
            float(item['price_small']), float(item['price_medium']), float(item['price_large']),
            item['images'], item['desc']
        ))
        conn.commit()
        conn.close()
        return {"status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.delete("/api/admin/menu/{item_id}")
def delete_item(item_id: str, authorized: bool = Depends(verify_admin_token)):
    try:
        conn = sqlite3.connect("orders.db")
        cursor = conn.cursor()
        cursor.execute("DELETE FROM pizza_menu WHERE id = ?", (item_id,))
        conn.commit()
        conn.close()
        return {"status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.post("/api/admin/options")
async def add_or_update_options(request: Request, authorized: bool = Depends(verify_admin_token)):
    try:
        data = await request.json()
        conn = sqlite3.connect("orders.db")
        cursor = conn.cursor()
        if data['type'] == 'crust':
            cursor.execute("""
                INSERT INTO crust_options (id, name, price_small, price_medium, price_large)
                VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET
                name=excluded.name, price_small=excluded.price_small, price_medium=excluded.price_medium, price_large=excluded.price_large
            """, (data['id'], data['name'], float(data['small']), float(data['medium']), float(data['large'])))
        elif data['type'] == 'topping':
            cursor.execute("""
                INSERT INTO toppings_options (id, name, price_small, price_medium, price_large)
                VALUES (?, ?, ?, ?, ?) ON CONFLICT(id) DO UPDATE SET
                name=excluded.name, price_small=excluded.price_small, price_medium=excluded.price_medium, price_large=excluded.price_large
            """, (data['id'], data['name'], float(data['small']), float(data['medium']), float(data['large'])))
        conn.commit()
        conn.close()
        return {"status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.delete("/api/admin/options/{option_type}/{item_id}")
def delete_option(option_type: str, item_id: str, authorized: bool = Depends(verify_admin_token)):
    try:
        conn = sqlite3.connect("orders.db")
        cursor = conn.cursor()
        table = "crust_options" if option_type == "crust" else "toppings_options"
        cursor.execute(f"DELETE FROM {table} WHERE id = ?", (item_id,))
        conn.commit()
        conn.close()
        return {"status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.post("/api/orders")
async def create_order(request: Request):
    try:
        order_data = await request.json()
        items_string = json.dumps(order_data['items'], ensure_ascii=False)
        conn = sqlite3.connect("orders.db")
        cursor = conn.cursor()
        cursor.execute(
            "INSERT INTO pizza_orders (items, total_price, customer_notes, payment_method, timestamp) VALUES (?, ?, ?, ?, ?)",
            (
                items_string,
                order_data['total_price'],
                order_data.get('customer_notes', order_data.get('notes', '')),
                order_data.get('payment_method', 'فيزا كارد / مدى'),
                order_data['timestamp'],
            ),
        )
        conn.commit()
        conn.close()
        return {"status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


@app.get("/api/admin/orders")
def get_all_orders(authorized: bool = Depends(verify_admin_token)):
    conn = sqlite3.connect("orders.db")
    cursor = conn.cursor()
    cursor.execute("SELECT * FROM pizza_orders ORDER BY id DESC")
    rows = cursor.fetchall()
    conn.close()
    return [
        {
            "id": r[0],
            "items": json.loads(r[1]),
            "total_price": r[2],
            "notes": r[3],
            "payment_method": r[4],
            "timestamp": r[5],
            "status": r[6],
        }
        for r in rows
    ]


@app.put("/api/admin/orders/{order_id}")
async def update_order_status(order_id: int, request: Request, authorized: bool = Depends(verify_admin_token)):
    status_data = await request.json()
    conn = sqlite3.connect("orders.db")
    cursor = conn.cursor()
    cursor.execute("UPDATE pizza_orders SET status = ? WHERE id = ?", (status_data['status'], order_id))
    conn.commit()
    conn.close()
    return {"status": "success"}


@app.delete("/api/admin/orders/{order_id}")
def delete_order(order_id: int, authorized: bool = Depends(verify_admin_token)):
    try:
        conn = sqlite3.connect("orders.db")
        cursor = conn.cursor()
        cursor.execute("DELETE FROM pizza_orders WHERE id = ?", (order_id,))
        conn.commit()
        conn.close()
        return {"status": "success"}
    except Exception as e:
        return {"status": "error", "message": str(e)}


# ====================================================
# 🌐 تقديم صفحات الموقع مباشرة من السيرفر
# ====================================================
# هذا يحل مشكلة فتح الملفات بطريقة (دبل كليك / file:///) التي تمنع المتصفح
# من إرسال طلبات POST (إضافة/حذف/تعديل) بسبب قيود الأمان على ملفات file://.
# بفتح الموقع من رابط http://127.0.0.1:8080/... تعمل كل الأزرار بشكل طبيعي.

WEBSITE_DIR = os.path.dirname(os.path.abspath(__file__))

# الصفحة الرئيسية تفتح المنيو تلقائياً
@app.get("/")
def serve_home():
    return FileResponse(os.path.join(WEBSITE_DIR, "menu.html"))


# يسمح بفتح أي ملف HTML / CSS / JS / صورة موجود في مجلد المشروع مباشرة
# مثال: http://127.0.0.1:8080/dashboard.html  أو  http://127.0.0.1:8080/menu.html
@app.get("/{filename}")
def serve_static_file(filename: str):
    # حماية بسيطة لمنع الوصول لمسارات خارج مجلد المشروع
    safe_path = os.path.normpath(os.path.join(WEBSITE_DIR, filename))
    if not safe_path.startswith(WEBSITE_DIR):
        return {"status": "error", "message": "مسار غير مسموح"}

    if os.path.isfile(safe_path):
        return FileResponse(safe_path)

    return {"status": "error", "message": f"الملف {filename} غير موجود"}

