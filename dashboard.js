document.addEventListener("DOMContentLoaded", () => {
    initApp();
});

function initApp() {
    const user = JSON.parse(localStorage.getItem("eco_currentUser"));
    if (!user) return window.location.href = "login.html";
    
    // Inisialisasi default data
    if (user.creditLimit === undefined) user.creditLimit = 5000000;
    if (user.usedLimit === undefined) user.usedLimit = 0;
    if (!user.transactions) user.transactions = [];
    
    const name = user.email.split("@")[0].toUpperCase();
    document.getElementById("userNameDisplay").textContent = name;
    document.getElementById("sideUserName").textContent = name;
    
    updateDisplay(user);
}

function updateDisplay(user) {
    document.getElementById("balance").textContent = formatRp(user.saldo);
    
    // Update Limit
    const availLimit = user.creditLimit - user.usedLimit;
    document.getElementById("creditLimit").textContent = formatRp(availLimit);
    document.getElementById("limitProgress").style.width = (availLimit / user.creditLimit * 100) + "%";

    // Update Insight & Budgeting
    const expense = user.transactions
        .filter(t => t.type !== "Top Up" && t.type !== "Pinjaman")
        .reduce((s, t) => s + t.amount, 0);
    
    document.getElementById("totalExpense").textContent = formatRp(expense);
    const usage = (expense / 3000000) * 100;
    document.getElementById("expenseBar").style.width = Math.min(usage, 100) + "%";
    
    const status = document.getElementById("financialStatus");
    const tip = document.getElementById("insightText");
    if(usage > 80) { status.textContent="Boros"; status.className="status-tag red"; tip.innerHTML="<i class='fas fa-exclamation-triangle'></i> Hentikan pengeluaran non-primer!"; }
    else if(usage > 40) { status.textContent="Waspada"; status.className="status-tag orange"; tip.innerHTML="<i class='fas fa-info-circle'></i> Pengeluaran mulai meningkat."; }
    else { status.textContent="Hemat"; status.className="status-tag green"; tip.innerHTML="<i class='fas fa-lightbulb'></i> Keuangan Anda sehat hari ini."; }

    // Render List Transaksi
    const list = document.getElementById("transactionList");
    if(user.transactions.length === 0) {
        list.innerHTML = "<p style='text-align:center;color:#999;padding:20px;'>Belum ada aktivitas</p>";
        return;
    }
    list.innerHTML = user.transactions.slice(0, 5).map(t => `
        <div class="tx-card">
            <div class="tx-icon ${isInc(t.type)?'in':'out'}">${isInc(t.type)?'↓':'↑'}</div>
            <div class="tx-info"><strong>${t.info}</strong><small>${t.date}</small></div>
            <div class="tx-val ${isInc(t.type)?'green':'red'}">${isInc(t.type)?'+':'-'}${formatRp(t.amount)}</div>
        </div>
    `).join("");
}

// KEAMANAN PIN (FIXED)
function requestPin(callback) {
    const modal = document.getElementById("pinModal");
    const input = document.getElementById("pinInput");
    const btn = document.getElementById("confirmPinBtn");

    modal.style.display = "flex";
    input.value = "";
    input.focus();

    btn.onclick = () => {
        if (input.value === "123456") {
            modal.style.display = "none";
            showLoading(callback);
        } else {
            alert("PIN Salah! Default: 123456");
            input.value = "";
        }
    };
}

function showLoading(cb) {
    const loader = document.getElementById("loadingOverlay");
    loader.style.display = "flex";
    setTimeout(() => { loader.style.display = "none"; cb(); }, 1200);
}

// LOGIKA MENU
function openTopUpMenu() {
    const a = +prompt("Nominal Top Up:");
    if(a >= 10000) requestPin(() => { const u=getU(); u.saldo+=a; addT(u,"Top Up",a,"Top Up Saldo"); });
}

function openTransferMenu() {
    const r = prompt("Rekening/HP Tujuan:");
    const a = +prompt("Nominal Transfer:");
    const u = getU();
    if(a > u.saldo) return alert("Saldo tidak cukup");
    requestPin(() => { u.saldo-=a; addT(u,"Transfer",a,`Kirim ke ${r}`); });
}

function openBayarMenu() {
    const a = +prompt("Nominal Bayar:");
    const m = prompt("Pilih Metode:\n1. Saldo Tunai\n2. Paylater");
    const u = getU();
    if(m === "1") {
        if(a > u.saldo) return alert("Saldo kurang");
        requestPin(() => { u.saldo-=a; addT(u,"Bayar",a,"Pembayaran Tunai"); });
    } else {
        if(a > (u.creditLimit - u.usedLimit)) return alert("Limit kurang");
        requestPin(() => { u.usedLimit+=a; addT(u,"Paylater",a,"Belanja Paylater"); });
    }
}

function openLoanMenu() {
    document.getElementById("loanModal").style.display="flex";
    document.getElementById("loanAmount").oninput = () => {
        const amt = +document.getElementById("loanAmount").value;
        const tnr = +document.getElementById("loanTenor").value;
        if(amt >= 500000) document.getElementById("loanCalculation").innerHTML = `Cicilan: <strong>${formatRp((amt+(amt*0.01*tnr))/tnr)}</strong>/bln`;
    };
}

function submitLoan() {
    const a = +document.getElementById("loanAmount").value;
    if(a < 500000) return alert("Minimal Rp 500.000");
    closeModal('loanModal');
    requestPin(() => { const u=getU(); u.saldo+=a; addT(u,"Pinjaman",a,"Pencairan Pinjaman"); });
}

function openZakatMenu() { document.getElementById("zakatModal").style.display="flex"; }
function submitZakat() {
    const a = +document.getElementById("zakatAmount").value;
    const u = getU();
    if(a > u.saldo) return alert("Saldo tidak cukup");
    closeModal('zakatModal');
    requestPin(() => { u.saldo-=a; addT(u,"Ziswaf",a,"Pembayaran Zakat/Infaq"); });
}

// UTILS
function formatRp(n) { return "Rp " + Math.round(n).toLocaleString("id-ID"); }
function isInc(t) { return t === "Top Up" || t === "Pinjaman"; }
function getU() { return JSON.parse(localStorage.getItem("eco_currentUser")); }
function addT(u, type, amount, info) {
    u.transactions.unshift({ type, amount, info, date: new Date().toLocaleString("id-ID") });
    localStorage.setItem("eco_currentUser", JSON.stringify(u));
    const users = JSON.parse(localStorage.getItem("eco_users")) || [];
    const idx = users.findIndex(x => x.email === u.email);
    if(idx !== -1) users[idx] = u;
    localStorage.setItem("eco_users", JSON.stringify(users));
    updateDisplay(u);
    alert("Transaksi Berhasil!");
}
function closeModal(id) { document.getElementById(id).style.display="none"; }
function logout() { localStorage.removeItem("eco_currentUser"); window.location.href="login.html"; }
// 1. FUNGSI TOAST NOTIFICATION (Ganti alert() dengan ini)
function showToast(message, type = "success") {
    const container = document.getElementById("toastContainer");
    const toast = document.createElement("div");
    toast.className = `toast ${type}`;
    toast.innerHTML = `
        <i class="fas ${type === 'success' ? 'fa-check-circle' : 'fa-exclamation-circle'}"></i>
        <span>${message}</span>
    `;
    container.appendChild(toast);

    // Hilang otomatis dalam 3 detik
    setTimeout(() => {
        toast.style.opacity = "0";
        setTimeout(() => toast.remove(), 500);
    }, 3000);
}

// 2. FUNGSI SCAN QRIS
function openQRIS() {
    document.getElementById("qrisModal").style.display = "flex";
}

function processQRIS() {
    const code = document.getElementById("qrisCode").value;
    if (!code) return showToast("Kode QRIS tidak terdeteksi", "error");

    const amount = +prompt("Masukkan Nominal Pembayaran QRIS:");
    if (!amount || amount <= 0) return;

    const u = getU();
    if (amount > u.saldo) return showToast("Saldo tidak mencukupi", "error");

    closeModal('qrisModal');
    requestPin(() => {
        u.saldo -= amount;
        addT(u, "QRIS", amount, `Bayar QRIS: ${code}`);
        showToast("Pembayaran QRIS Berhasil!");
    });
}

// 3. UPDATE FUNGSI addT (Agar pakai Toast)
function addT(u, type, amount, info) {
    u.transactions.unshift({ 
        type, 
        amount, 
        info, 
        date: new Date().toLocaleString("id-ID") 
    });
    localStorage.setItem("eco_currentUser", JSON.stringify(u));
    
    // Update data di daftar user utama juga
    const users = JSON.parse(localStorage.getItem("eco_users")) || [];
    const idx = users.findIndex(x => x.email === u.email);
    if(idx !== -1) users[idx] = u;
    localStorage.setItem("eco_users", JSON.stringify(users));

    updateDisplay(u);
    showToast(`${type} Berhasil!`); // Mengganti alert()
}