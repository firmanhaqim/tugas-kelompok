// ===================================================
//  app.js  -  Fungsi yang dipakai di semua halaman
//  Data disimpan di localStorage (di browser)
// ===================================================

// ---------- Data user (login & registrasi) ----------
function ambilUsers() {
  return JSON.parse(localStorage.getItem("users")) || [];
}

function simpanUsers(users) {
  localStorage.setItem("users", JSON.stringify(users));
}

function emailAktif() {
  return localStorage.getItem("userAktif");
}

function ambilUserAktif() {
  const users = ambilUsers();
  for (let i = 0; i < users.length; i++) {
    if (users[i].email === emailAktif()) {
      return users[i];
    }
  }
  return null;
}

// Kalau belum login, kembalikan ke halaman login
function cekLogin() {
  if (!emailAktif() || !ambilUserAktif()) {
    window.location.href = "login.html";
  }
}

function logout() {
  localStorage.removeItem("userAktif");
  window.location.href = "login.html";
}

// ---------- Data keuangan per user ----------
function ambilData() {
  const data = JSON.parse(localStorage.getItem("data_" + emailAktif()));
  if (data) {
    return data;
  }
  // data awal kalau user baru
  return {
    transaksi: [],
    anggaran: 0,
    tabungan: { nama: "", target: 0, terkumpul: 0 }
  };
}

function simpanData(data) {
  localStorage.setItem("data_" + emailAktif(), JSON.stringify(data));
}

function tambahTransaksi(jenis, kategori, jumlah, tanggal, catatan) {
  const data = ambilData();
  data.transaksi.push({
    id: Date.now(),
    jenis: jenis,          // "pemasukan" atau "pengeluaran"
    kategori: kategori,
    jumlah: Number(jumlah),
    tanggal: tanggal,
    catatan: catatan
  });
  simpanData(data);
}

function hapusTransaksi(id) {
  if (!confirm("Yakin mau menghapus transaksi ini?")) {
    return;
  }
  const data = ambilData();
  const sisa = [];
  for (let i = 0; i < data.transaksi.length; i++) {
    const t = data.transaksi[i];
    if (t.id === id) {
      // kalau yang dihapus setoran tabungan, kurangi tabungan juga
      if (t.kategori === "Tabungan") {
        data.tabungan.terkumpul -= t.jumlah;
      }
    } else {
      sisa.push(t);
    }
  }
  data.transaksi = sisa;
  simpanData(data);
  location.reload();
}

// ---------- Perhitungan ----------
function hitungTotal(data, jenis) {
  let total = 0;
  for (let i = 0; i < data.transaksi.length; i++) {
    if (data.transaksi[i].jenis === jenis) {
      total += data.transaksi[i].jumlah;
    }
  }
  return total;
}

function hitungSaldo(data) {
  return hitungTotal(data, "pemasukan") - hitungTotal(data, "pengeluaran");
}

// Pengeluaran bulan ini (setoran tabungan tidak dihitung)
function pengeluaranBulanIni(data) {
  const bulanIni = tanggalHariIni().slice(0, 7); // contoh: 2026-12
  let total = 0;
  for (let i = 0; i < data.transaksi.length; i++) {
    const t = data.transaksi[i];
    if (t.jenis === "pengeluaran" && t.kategori !== "Tabungan" && t.tanggal.slice(0, 7) === bulanIni) {
      total += t.jumlah;
    }
  }
  return total;
}

// ---------- Fungsi bantu ----------
function rupiah(angka) {
  return "Rp " + Number(angka).toLocaleString("id-ID");
}

function tanggalHariIni() {
  const d = new Date();
  const bulan = String(d.getMonth() + 1).padStart(2, "0");
  const tgl = String(d.getDate()).padStart(2, "0");
  return d.getFullYear() + "-" + bulan + "-" + tgl;
}

// Mengamankan teks supaya tidak dibaca sebagai kode HTML
function aman(teks) {
  return String(teks).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

// Urutkan transaksi dari yang terbaru
function urutkanTerbaru(daftar) {
  const salinan = daftar.slice();
  salinan.sort(function (a, b) {
    if (a.tanggal !== b.tanggal) {
      return a.tanggal < b.tanggal ? 1 : -1;
    }
    return b.id - a.id;
  });
  return salinan;
}

// Mengisi tabel transaksi (dipakai di beberapa halaman)
function isiTabel(idTbody, daftar, denganHapus) {
  let html = "";
  if (daftar.length === 0) {
    html = '<tr><td colspan="5" class="kosong">Belum ada data</td></tr>';
  }
  for (let i = 0; i < daftar.length; i++) {
    const t = daftar[i];
    const kelas = t.jenis === "pemasukan" ? "plus" : "minus";
    const tanda = t.jenis === "pemasukan" ? "+" : "-";
    html += "<tr>";
    html += "<td>" + t.tanggal + "</td>";
    html += "<td>" + aman(t.kategori) + "</td>";
    html += "<td>" + aman(t.catatan || "-") + "</td>";
    html += '<td class="' + kelas + '">' + tanda + " " + rupiah(t.jumlah) + "</td>";
    if (denganHapus) {
      html += '<td><button class="btn-kecil" onclick="hapusTransaksi(' + t.id + ')">Hapus</button></td>';
    }
    html += "</tr>";
  }
  document.getElementById(idTbody).innerHTML = html;
}

// Mengatur lebar & warna progress bar
function aturBar(idBar, persen) {
  let lebar = persen;
  if (lebar > 100) lebar = 100;
  const bar = document.getElementById(idBar);
  bar.style.width = lebar + "%";
  if (persen < 70) {
    bar.style.background = "#16a34a";   // hijau
  } else if (persen < 100) {
    bar.style.background = "#f59e0b";   // kuning
  } else {
    bar.style.background = "#dc2626";   // merah
  }
}

// ---------- Menu samping ----------
function tampilkanMenu(halamanAktif) {
  const daftar = [
    ["dashboard", "dashboard.html", "🏠 Dashboard"],
    ["pemasukan", "pemasukan.html", "💰 Pemasukan"],
    ["pengeluaran", "pengeluaran.html", "🛒 Pengeluaran"],
    ["riwayat", "riwayat.html", "📜 Riwayat"],
    ["anggaran", "anggaran.html", "📊 Anggaran"],
    ["tabungan", "tabungan.html", "🎯 Tabungan"],
    ["laporan", "laporan.html", "📈 Laporan"],
    ["profil", "profil.html", "👤 Profil"]
  ];
  let html = "<h2>💼 SakuMahasiswa</h2>";
  for (let i = 0; i < daftar.length; i++) {
    const kelas = daftar[i][0] === halamanAktif ? "aktif" : "";
    html += '<a class="' + kelas + '" href="' + daftar[i][1] + '">' + daftar[i][2] + "</a>";
  }
  html += '<a href="#" onclick="logout()">🚪 Keluar</a>';
  document.getElementById("menu").innerHTML = html;
}
