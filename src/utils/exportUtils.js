import { supabase } from "../lib/supabase";

export const exportFullInventory = async () => {
  // 1. Ambil data (urutkan berdasarkan nama)
  const { data, error } = await supabase
    .from("items")
    .select(`
      id,
      name,
      quantity,
      notes,
      created_at,
      category:categories(name),
      location:locations(name),
      item_units(condition, status)
    `)
    .order("name", { ascending: true });

  if (error) throw error;
  if (!data || data.length === 0) throw new Error("Tidak ada data inventaris.");

  // 2. Header Kolom
  const headers = [
    "No", "Nama Barang", "Kategori", "Lokasi", 
    "Total Unit", "Kondisi Baik", "Rusak Ringan", "Rusak Berat", 
    "Status Dipinjam", "Status Tersedia", "Catatan", "Tanggal Dibuat"
  ];

  // 3. Olah Data
  const rows = data.map((item, index) => {
    const units = item.item_units || [];
    const baik = units.filter(u => u.condition === "baik").length;
    const rusakRingan = units.filter(u => u.condition === "rusak_ringan").length;
    const rusakBerat = units.filter(u => u.condition === "rusak_berat").length;
    const dipinjam = units.filter(u => u.status === "dipinjam").length;
    const active = units.filter(u => u.status === "active").length;
    const totalUnit = (item.quantity && item.quantity > 0) ? item.quantity : units.length;

    return [
      index + 1,
      item.name || "-",
      item.category?.name || "-",
      item.location?.name || "-",
      totalUnit,
      baik,
      rusakRingan,
      rusakBerat,
      dipinjam,
      active,
      item.notes || "-",
      new Date(item.created_at).toLocaleDateString("id-ID"),
    ];
  });

  // 4. Bangun Struktur HTML untuk File Excel
  // Menggunakan style inline agar kompatibel dengan Excel
  let html = `
    <html xmlns:o="urn:schemas-microsoft-com:office:office" xmlns:x="urn:schemas-microsoft-com:office:excel" xmlns="http://www.w3.org/TR/REC-html40">
    <head>
      <meta charset="UTF-8">
      <style>
        table { border-collapse: collapse; font-family: 'Segoe UI', Arial, sans-serif; font-size: 12px; width: 100%; }
        th { background-color: #1A237E; color: #FFFFFF; font-weight: bold; text-align: center; padding: 10px; border: 1px solid #BDBDBD; }
        td { padding: 8px; border: 1px solid #BDBDBD; vertical-align: middle; }
        /* Baris selang-seling (zebra) untuk memudahkan baca */
        tr:nth-child(even) { background-color: #F3F4F6; }
        .text-center { text-align: center; }
        .text-left { text-align: left; }
        .bold { font-weight: bold; }
        .title { font-size: 16px; font-weight: bold; color: #1A237E; margin-bottom: 10px; }
        .subtitle { font-size: 12px; color: #6B7280; margin-bottom: 20px; }
      </style>
    </head>
    <body>
      <div class="title">Laporan Data Inventaris</div>
      <div class="subtitle">SMA Pasundan Rancaekek — Dicetak pada ${new Date().toLocaleDateString("id-ID", { weekday: 'long', year: 'numeric', month: 'long', day: 'numeric' })}</div>
      <table>
        <thead>
          <tr>
  `;

  // Tambahkan Header
  headers.forEach((h) => {
    html += `<th>${h}</th>`;
  });
  html += `</tr></thead><tbody>`;

  // Tambahkan Baris Data
  rows.forEach((row) => {
    html += `<tr>`;
    row.forEach((cell, i) => {
      // Kolom angka (No, Total, Kondisi) di tengah, teks di kiri
      const isNumber = [0, 4, 5, 6, 7, 8, 9].includes(i);
      const align = isNumber ? "text-center" : "text-left";
      
      // Beri warna khusus untuk kolom kondisi
      let color = "";
      if (i === 5 && cell > 0) color = "color: #10B981; font-weight: bold;"; // Baik (Hijau)
      if (i === 6 && cell > 0) color = "color: #F59E0B; font-weight: bold;"; // Rusak Ringan (Kuning)
      if (i === 7 && cell > 0) color = "color: #EF4444; font-weight: bold;"; // Rusak Berat (Merah)

      html += `<td class="${align}" style="${color}">${cell}</td>`;
    });
    html += `</tr>`;
  });

  html += `</tbody></table></body></html>`;

  // 5. Unduh File
  const blob = new Blob([html], { type: "application/vnd.ms-excel" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `Laporan_Inventaris_${new Date().toISOString().split("T")[0]}.xls`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
};