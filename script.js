// =========================
// Dark Mode
// =========================

const themeBtn = document.getElementById("themeBtn");

if(localStorage.getItem("theme") === "dark"){

    document.body.classList.add("dark");
    themeBtn.innerHTML='<i class="fa-solid fa-sun"></i>';

}

themeBtn.onclick = ()=>{

    document.body.classList.toggle("dark");

    if(document.body.classList.contains("dark")){

        localStorage.setItem("theme","dark");
        themeBtn.innerHTML='<i class="fa-solid fa-sun"></i>';

    }else{

        localStorage.setItem("theme","light");
        themeBtn.innerHTML='<i class="fa-solid fa-moon"></i>';

    }

}

// =========================
// Reveal Animation
// =========================

const observer = new IntersectionObserver(entries=>{

    entries.forEach(entry=>{

        if(entry.isIntersecting){

            entry.target.classList.add("show");

        }

    });

},{
    threshold:.15
});

document.querySelectorAll(".left,.right").forEach(el=>{

    el.classList.add("hidden");

    observer.observe(el);

});

// =========================
// Floating Mouse Effect
// =========================

const image=document.querySelector(".image-box");

document.addEventListener("mousemove",(e)=>{

    let x=(window.innerWidth/2-e.pageX)/35;

    let y=(window.innerHeight/2-e.pageY)/35;

    image.style.transform=`translate(${x}px,${y}px)`;

});

// =========================
// Ripple Buttons
// =========================

document.querySelectorAll("button").forEach(btn=>{

    btn.addEventListener("mouseenter",()=>{

        btn.style.transform="scale(1.05)";

    });

    btn.addEventListener("mouseleave",()=>{

        btn.style.transform="scale(1)";

    });

});

// =========================
// Header Shadow
// =========================

window.addEventListener("scroll",()=>{

    const header=document.querySelector("header");

    if(window.scrollY>40){

        header.style.boxShadow="0 15px 40px rgba(0,0,0,.15)";

    }else{

        header.style.boxShadow="none";

    }

});

// =========================
// Floating Icons Speed
// =========================

document.querySelectorAll(".floating").forEach(icon=>{

    let speed=Math.random()*2+1;

    setInterval(()=>{

        icon.style.transform=`translateY(${Math.sin(Date.now()/700*speed)*10}px)`;

    },20);

});

// =========================
// Scroll Top Button
// =========================

const topBtn=document.createElement("button");

topBtn.innerHTML='<i class="fa-solid fa-arrow-up"></i>';

topBtn.id="topBtn";

document.body.appendChild(topBtn);

topBtn.onclick=()=>{

    window.scrollTo({

        top:0,

        behavior:"smooth"

    });

}

window.addEventListener("scroll",()=>{

    if(window.scrollY>400){

        topBtn.style.opacity="1";
        topBtn.style.pointerEvents="auto";

    }else{

        topBtn.style.opacity="0";
        topBtn.style.pointerEvents="none";

    }

});