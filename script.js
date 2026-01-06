document.addEventListener("DOMContentLoaded", () => {
  const authForm = document.getElementById("authForm");
  const toggleAuth = document.getElementById("toggleAuth");

  if (!authForm || !toggleAuth) return;

  const authTitle = document.getElementById("authTitle");
  const submitBtn = document.getElementById("submitBtn");
  const confirmPassword = document.getElementById("confirmPassword");
  const termsBox = document.getElementById("termsBox");
  const promptText = document.getElementById("promptText");

  let isLogin = true;

  toggleAuth.addEventListener("click", (e) => {
    e.preventDefault();
    isLogin = !isLogin;

    authTitle.textContent = isLogin ? "Masuk" : "Daftar";
    submitBtn.textContent = isLogin ? "Masuk" : "Daftar";
    toggleAuth.textContent = isLogin ? "Daftar" : "Masuk";
    promptText.textContent = isLogin
      ? "Belum punya akun?"
      : "Sudah punya akun?";

    confirmPassword.style.display = isLogin ? "none" : "block";
    termsBox.style.display = isLogin ? "none" : "block";
  });

  authForm.addEventListener("submit", (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value;
    const confirm = confirmPassword.value;
    const agree = document.getElementById("agree");

    let users = JSON.parse(localStorage.getItem("eco_users")) || [];

    if (!isLogin) {
      if (password !== confirm) {
        alert("Password tidak sama");
        return;
      }

      if (agree && !agree.checked) {
        alert("Setujui syarat & ketentuan");
        return;
      }

      if (users.find(u => u.email === email)) {
        alert("Akun sudah terdaftar");
        return;
      }

      const newUser = {
        email,
        password,
        saldo: 250000,
        transactions: []
      };

      users.push(newUser);
      localStorage.setItem("eco_users", JSON.stringify(users));
      localStorage.setItem("eco_currentUser", JSON.stringify(newUser));

      window.location.href = "dashboard.html";
    } else {
      const user = users.find(
        u => u.email === email && u.password === password
      );

      if (!user) {
        alert("Email atau password salah");
        return;
      }

      localStorage.setItem("eco_currentUser", JSON.stringify(user));
      window.location.href = "dashboard.html";
    }
  });
});

// ===============================
// DATA SIMULASI
// ===============================
let saldo = 250000;

// ===============================
// UPDATE SALDO DI UI
// ===============================
function updateSaldo() {
  document.querySelector(".balance").innerText =
    "Rp " + saldo.toLocaleString("id-ID");
}

// ===============================
// TOP UP
// ===============================
function topUp() {
  let nominal = prompt("Masukkan nominal Top Up");

  if (!nominal || isNaN(nominal)) return;

  saldo += parseInt(nominal);
  updateSaldo();
  tambahRiwayat("Top Up", nominal);
  notif("Top Up berhasil");
}

// ===============================
// KIRIM
// ===============================
function kirim() {
  let nominal = prompt("Masukkan nominal Kirim");

  if (!nominal || isNaN(nominal)) return;
  if (nominal > saldo) {
    alert("Saldo tidak cukup");
    return;
  }

  saldo -= parseInt(nominal);
  updateSaldo();
  tambahRiwayat("Kirim", nominal);
  notif("Transfer berhasil");
}

// ===============================
// TARIK
// ===============================
function tarik() {
  let nominal = prompt("Masukkan nominal Tarik");

  if (!nominal || isNaN(nominal)) return;
  if (nominal > saldo) {
    alert("Saldo tidak cukup");
    return;
  }

  saldo -= parseInt(nominal);
  updateSaldo();
  tambahRiwayat("Tarik", nominal);
  notif("Penarikan berhasil");
}

// ===============================
// PINJAMAN
// ===============================
function pinjaman() {
  let nominal = prompt("Masukkan jumlah pinjaman");

  if (!nominal || isNaN(nominal)) return;

  tambahRiwayat("Pinjaman disetujui", nominal);
  notif("Pinjaman disetujui 🎉");
}

// ===============================
// RIWAYAT
// ===============================
function tambahRiwayat(jenis, nominal, type="plus") {
  const history = document.querySelector(".wallet-history");

  const item = document.createElement("div");
  item.className = "tx-row";

  item.innerHTML = `
    <div class="tx-left">
      <div class="tx-icon ${type}">
        ${type === "plus" ? "⬆" : "⬇"}
      </div>
      <div>
        <strong>${jenis}</strong>
        <small>${new Date().toLocaleString()}</small>
      </div>
    </div>
    <div class="tx-amount ${type}">
      ${type === "plus" ? "+" : "-"} Rp ${parseInt(nominal).toLocaleString("id-ID")}
    </div>
  `;

  history.appendChild(item);
}

// ===============================
// NOTIFIKASI
// ===============================
function notif(text) {
  let notifBox = document.createElement("div");
  notifBox.className = "notif-box show";
  notifBox.innerText = text;

  document.body.appendChild(notifBox);

  setTimeout(() => {
    notifBox.remove();
  }, 2500);
}

// ===============================
// PROFILE
// ===============================
function toggleProfile() {
  document.getElementById("profilePopup").classList.toggle("show");
}

function logout() {
  alert("Logout berhasil");
  window.location.href = "login.html";
}

// INIT
updateSaldo();
function bayar() {
  const u = getUser();
  const merchant = prompt("Nama Toko/Merchant:");
  if (!merchant) return;
  
  const amount = +prompt("Jumlah Pembayaran:");
  if (amount > 0 && amount <= u.saldo) {
    u.saldo -= amount;
    addTx(u, "Pembayaran", amount, "Belanja di " + merchant);
    alert("Pembayaran Berhasil!");
  } else {
    alert("Saldo tidak cukup atau input salah.");
  }
}