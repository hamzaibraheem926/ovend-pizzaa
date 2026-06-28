// ====================================================
// 🌐 إعدادات رابط سيرفر بايثون (FastAPI) الخاص بك
// ====================================================
const API_URL = "http://127.0.0.1:8080/api";

// مصفوفة لتخزين بيانات المنيو القادمة من السيرفر
let pizzaData = {};

// =========================
// Dark Mode
// =========================
const themeBtn = document.getElementById("themeBtn");

if(localStorage.getItem("theme") === "dark"){
    document.body.classList.add("dark");
    if(themeBtn) themeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
}

if(themeBtn) {
    themeBtn.onclick = () => {
        document.body.classList.toggle("dark");
        if(document.body.classList.contains("dark")){
            localStorage.setItem("theme","dark");
            themeBtn.innerHTML = '<i class="fa-solid fa-sun"></i>';
        } else {
            localStorage.setItem("theme","light");
            themeBtn.innerHTML = '<i class="fa-solid fa-moon"></i>';
        }
    }
}

// =========================
// Reveal Animation (Scroll)
// =========================
const observer = new IntersectionObserver(entries => {
    entries.forEach(entry => {
        if(entry.isIntersecting){
            entry.target.classList.add("show");
        }
    });
}, {
    threshold: 0.05
});

function applyScrollAnimations() {
    document.querySelectorAll(".gallery-item").forEach(el => {
        el.classList.add("hidden");
        observer.observe(el);
    });
}

// =========================
// Floating Icons Speed
// =========================
document.querySelectorAll(".floating").forEach(icon => {
    let speed = Math.random() * 2 + 1;
    setInterval(() => {
        icon.style.transform = `translateY(${Math.sin(Date.now()/700 * speed) * 10}px)`;
    }, 20);
});

// ====================================================
// 📥 جلب داتا المنيو وعرضها ديناميكياً (الـ Dashboard هو المتحكم)
// ====================================================
async function loadMenuAndDetails() {
    try {
        const response = await fetch(`${API_URL}/menu`);
        const backendData = await response.json();

        pizzaData = {};
        backendData.menu.forEach(item => {
            pizzaData[item.id] = item;
        });

        // صفحة المنيو الموحدة (منيو + جالاري سابقاً)
        const menuGrid = document.getElementById("menuGridContainer");
        if (menuGrid) {
            renderMenuPageGrid(backendData.menu);
        }

    } catch (error) {
        console.error("❌ فشل في جلب المنيو من السيرفر:", error);
        const menuGrid = document.getElementById("menuGridContainer");
        if (menuGrid) {
            menuGrid.innerHTML = `<p class="empty-menu-msg">تعذر تحميل المنيو، تأكد من تشغيل السيرفر (FastAPI) ثم أعد تحميل الصفحة.</p>`;
        }
    }
}

// أول صورة من حقل images (المفصول بفاصلة) لاستخدامها كصورة غلاف الكارت
function getCoverImage(item) {
    if (!item.images) return "https://via.placeholder.com/600x600?text=Pizza";
    const first = item.images.split(",")[0].trim();
    return first || "https://via.placeholder.com/600x600?text=Pizza";
}

// تصنيف تلقائي احتياطي في حال لم يحدد الأدمن تصنيفاً صريحاً
function resolveCategory(item) {
    if (item.category) return item.category;
    const itemId = item.id.toLowerCase();
    if (itemId.includes("pepperoni") || itemId.includes("bbq") || itemId.includes("meat")) return "meat";
    if (itemId.includes("veggie") || itemId.includes("mushroom") || itemId.includes("four-cheese")) return "veggie";
    return "classic";
}

// 🔥 بناء شبكة قائمة الطعام الموحدة (menu.html)
function renderMenuPageGrid(menuItems) {
    const menuGrid = document.getElementById("menuGridContainer");
    if (!menuGrid) return;

    menuGrid.innerHTML = "";

    if (menuItems.length === 0) {
        menuGrid.innerHTML = `<p class="empty-menu-msg">لا توجد وجبات بالمنيو حالياً، تابعنا قريباً 🍕</p>`;
        return;
    }

    menuItems.forEach((item, index) => {
        const itemCard = document.createElement("div");
        itemCard.className = "gallery-item right";
        itemCard.style.animationDelay = `${index * 0.1}s`;

        const category = resolveCategory(item);
        itemCard.setAttribute("data-category", category);

        const displayPrice = item.prices ? item.prices.small : 0;
        const coverImg = getCoverImage(item);

        itemCard.innerHTML = `
            <a href="pizza-details.html?id=${item.id}" style="text-decoration:none; color:inherit;">
                <div class="item-img-box">
                    <span class="item-tag">${index === 0 ? 'الأكثر مبيعاً' : 'مميز'}</span>
                    <img src="${coverImg}" alt="${item.title}">
                </div>
            </a>
            <div class="item-info">
                <h3><a href="pizza-details.html?id=${item.id}">${item.title}</a></h3>
                <p>${item.desc}</p>
                <div class="item-footer">
                    <span class="item-price">تبدأ من ${displayPrice.toFixed(2)} ر.س</span>
                    <button onclick="window.location.href='pizza-details.html?id=${item.id}'" class="add-to-cart-quick" title="تخصيص وطلب">
                        <i class="fa-solid fa-pizza-slice"></i>
                    </button>
                </div>
            </div>
        `;
        menuGrid.appendChild(itemCard);
    });

    setupFilterSystem(".filter-btn", ".gallery-item");
    applyScrollAnimations();
}

function setupFilterSystem(btnClass, itemClass) {
    const filterButtons = document.querySelectorAll(btnClass);
    if(filterButtons.length === 0) return;

    filterButtons.forEach(button => {
        button.replaceWith(button.cloneNode(true));
    });

    const newFilterButtons = document.querySelectorAll(btnClass);
    newFilterButtons.forEach(button => {
        button.addEventListener("click", () => {
            const activeBtn = document.querySelector(`${btnClass}.active`);
            if (activeBtn) activeBtn.classList.remove("active");
            button.classList.add("active");

            const filterValue = button.getAttribute("data-filter");
            const items = document.querySelectorAll(itemClass);

            items.forEach(item => {
                if (filterValue === "all" || item.getAttribute("data-category") === filterValue) {
                    item.classList.remove("hide-item");
                    setTimeout(() => item.classList.add("show"), 50);
                } else {
                    item.classList.remove("show");
                    item.classList.add("hide-item");
                }
            });
        });
    });
}

// ====================================================
// 🛒 إدارة السلة والـ Sidebar ودعم خيارات الدفع والملاحظات
// ====================================================
let cart = JSON.parse(localStorage.getItem("restaurant_cart")) || [];

function handleOrderNowAction() {
    const sidebar = document.getElementById("cartSidebar");
    if (cart.length === 0) {
        const toast = document.getElementById("toastNotification");
        if(toast) {
            toast.innerText = "سلتك فارغة، اختر وجبتك الشهية أولاً! 🍕";
            toast.classList.add("show-toast");
            setTimeout(() => toast.classList.remove("show-toast"), 2500);
        }
    } else {
        if(sidebar) sidebar.classList.add("open");
    }
}

document.addEventListener("click", (e) => {
    if (e.target.closest(".order-btn")) {
        e.preventDefault();
        handleOrderNowAction();
    }
    if (e.target.closest("#cartToggleBtn") || e.target.closest("#closeCartBtn")) {
        const sidebar = document.getElementById("cartSidebar");
        if(sidebar) sidebar.classList.toggle("open");
    }
});

function updateCartUI() {
    const cartItemsLists = document.querySelectorAll("#cartItemsList");
    const cartTotalSums = document.querySelectorAll("#cartTotalSum");
    const cartButtonsContainers = document.querySelectorAll("#cartButtonsContainer");
    const cartBadge = document.getElementById("cartBadge");

    let totalQty = 0;
    cart.forEach(i => totalQty += i.qty);
    if(cartBadge) cartBadge.innerText = totalQty;

    let total = 0;

    cartItemsLists.forEach(list => {
        if(cart.length === 0) {
            list.innerHTML = '<p class="empty-cart-msg" style="text-align:center; padding:20px; color:#888;">السلة فارغة حالياً</p>';
            return;
        }
        list.innerHTML = "";

        cart.forEach((item, index) => {
            let itemTotal = item.price * item.qty;
            if(list === cartItemsLists[0]) total += itemTotal;

            let crustName = item.crustName || item.crust || "إفتراضي";
            let toppingsArray = item.toppingsNames || item.toppings || [];
            let toppingsText = toppingsArray.length > 0 ? `+ إضافات: ${toppingsArray.join(', ')}` : '';
            let notesText = item.notes ? `<br><small style="color:#999; font-size:10.5px;">📝 ${item.notes}</small>` : '';

            const itemRow = document.createElement("div");
            itemRow.className = "cart-item";
            itemRow.style.cssText = "display: flex; justify-content: space-between; align-items: center; padding: 12px 0; border-bottom: 1px solid rgba(0,0,0,0.05); direction: rtl;";
            itemRow.innerHTML = `
                <div>
                    <h4 style="margin:0; font-size:14px; color: var(--black);">${item.title} (${item.size})</h4>
                    <small style="color: #666; display:block; font-size:11px;">عجينة: ${crustName} ${toppingsText}</small>
                    ${notesText}
                    <div style="display: flex; align-items: center; gap: 8px; margin-top: 5px;">
                        <button onclick="changeQty(${index}, -1)" style="width:22px; height:22px; border:1px solid #ddd; background:#fff; cursor:pointer; color:#000;">-</button>
                        <span style="font-weight:bold; color: var(--black);">${item.qty}</span>
                        <button onclick="changeQty(${index}, 1)" style="width:22px; height:22px; border:1px solid #ddd; background:#fff; cursor:pointer; color:#000;">+</button>
                    </div>
                </div>
                <div style="display:flex; align-items:center; gap:10px;">
                    <strong style="color:#e63946; font-size:13px;">${itemTotal.toFixed(2)} ر.س</strong>
                    <button onclick="removeFromCart(${index})" style="background:none; border:none; color:#d90429; cursor:pointer;"><i class="fa-solid fa-trash"></i></button>
                </div>
            `;
            list.appendChild(itemRow);
        });
    });

    cartTotalSums.forEach(sum => sum.innerText = total.toFixed(2) + " ر.س");

    // زر تأكيد الطلب عبر واتساب
    cartButtonsContainers.forEach(container => {
        if(cart.length === 0) {
            container.innerHTML = "";
            return;
        }
        container.innerHTML = `
            <div style="margin-top:10px; direction: rtl; text-align: right;">
                <input type="text" id="checkoutNotes" placeholder="أضف ملاحظات أو عنوان التوصيل..." style="width:100%; padding:10px; margin-bottom:12px; border-radius:8px; border:1px solid #ccc; font-family: inherit; box-sizing: border-box;">
                <button id="processCheckoutBtn" class="checkout-btn" style="width:100%; padding:14px; border-radius:30px; border:none; cursor:pointer; font-weight:bold; font-size:15px; transition: transform 0.2s;">
                    <i class="fa-brands fa-whatsapp"></i> تأكيد الطلب عبر واتساب
                </button>
            </div>
        `;
        const btn = container.querySelector("#processCheckoutBtn");
        if(btn) btn.onclick = processCheckout;
    });
}

window.changeQty = function(index, change) {
    if(cart[index]) {
        cart[index].qty += change;
        if(cart[index].qty <= 0) {
            cart.splice(index, 1);
        }
    }
    localStorage.setItem("restaurant_cart", JSON.stringify(cart));
    updateCartUI();
}

window.removeFromCart = function(index) {
    cart.splice(index, 1);
    localStorage.setItem("restaurant_cart", JSON.stringify(cart));
    updateCartUI();
}

// ⚠️ ضع رقم واتساب المطعم هنا (مع كود الدولة بدون + أو 00)
const WHATSAPP_NUMBER = "966500000000";

function processCheckout() {
    if (cart.length === 0) return;

    let totalSum = 0;
    let orderText = "🍕 *طلب جديد من Oven'd Pizza*\n\n";

    cart.forEach((item, i) => {
        const itemTotal = item.price * item.qty;
        totalSum += itemTotal;
        orderText += `*${i + 1}. ${item.title}*\n`;
        orderText += `   📏 الحجم: ${item.size}\n`;
        orderText += `   🍞 العجينة: ${item.crustName || item.crust || 'كلاسيك'}\n`;
        const tops = item.toppingsNames || item.toppings || [];
        if (tops.length > 0) orderText += `   ➕ إضافات: ${tops.join(', ')}\n`;
        if (item.notes) orderText += `   📝 ملاحظة: ${item.notes}\n`;
        orderText += `   💰 السعر: ${itemTotal.toFixed(2)} ر.س (x${item.qty})\n\n`;
    });

    const notes = document.getElementById("checkoutNotes")?.value?.trim();
    if (notes) orderText += `📌 *ملاحظات التوصيل:* ${notes}\n\n`;

    orderText += `💵 *المجموع الإجمالي: ${totalSum.toFixed(2)} ر.س*`;

    const encodedMsg = encodeURIComponent(orderText);
    const waURL = `https://wa.me/${WHATSAPP_NUMBER}?text=${encodedMsg}`;

    // إرسال الطلب للسيرفر (للأرشفة في الداشبورد)
    fetch(`${API_URL}/orders`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            items: cart,
            total_price: totalSum,
            customer_notes: notes || "",
            payment_method: "واتساب",
            timestamp: new Date().toISOString()
        })
    }).catch(() => {}); // لا يوقف العملية حتى لو فشل السيرفر

    // فتح واتساب مباشرة
    window.open(waURL, "_blank");

    // تفريغ السلة بعد التأكيد
    cart = [];
    localStorage.removeItem("restaurant_cart");
    updateCartUI();

    const sidebar = document.getElementById("cartSidebar");
    if(sidebar) sidebar.classList.remove("open");

    const toast = document.getElementById("toastNotification");
    if(toast) {
        toast.innerText = "تم فتح واتساب لتأكيد طلبك! 🎉";
        toast.classList.add("show-toast");
        setTimeout(() => toast.classList.remove("show-toast"), 3000);
    }
}

document.addEventListener("DOMContentLoaded", () => {
    loadMenuAndDetails();
    updateCartUI();
});
