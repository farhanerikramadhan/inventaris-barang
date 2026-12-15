import { supabase } from "../lib/supabase";

function cleanLetters(text) {
  if (!text) return "";
  return text.replace(/[^A-Za-z]/g, "").toUpperCase();
}

function cleanNumbers(text) {
  if (!text) return "";
  return text.replace(/[^0-9]/g, "");
}

/**
 * Generate Kode Unik Format:
 *   {2 HURUF BARANG}{ANGKA LOKASI}-{4 CHAR ITEM_ID}-{NO URUT 3 DIGIT}
 *
 * Contoh:
 *   - Meja Siswa, Kelas 10-5, item 4288e236, nomor 1 → ME105-4288-001
 *   - Air Conditioners, Kelas 12-3, item 823914c6, nomor 2 → AI123-8239-002
 *   - Air Conditioners, LABKOM (tanpa angka), item 90f00147, nomor 1 → AI-90f0-001
 */
export function buildUnitCode(itemId, itemName, locationName, unitNumber) {
  const namePart = cleanLetters(itemName).substring(0, 2).padEnd(2, "X");
  const locPart = cleanNumbers(locationName);
  const numPart = String(unitNumber).padStart(3, "0");
  const idPart = itemId
    ? String(itemId).replace(/-/g, "").substring(0, 4)
    : "0000";
  return `${namePart}${locPart}-${idPart}-${numPart}`;
}

/**
 * Cari nomor urut yang KOSONG (slot terendah yang belum dipakai)
 * @param {Array<number>} usedNumbers
 * @param {number} count
 * @returns {Array<number>}
 */
export function findEmptySlots(usedNumbers, count) {
  const usedSet = new Set(usedNumbers);
  const result = [];
  let candidate = 1;
  while (result.length < count) {
    if (!usedSet.has(candidate)) {
      result.push(candidate);
    }
    candidate++;
  }
  return result;
}

/**
 * Generate kode barang format: INV-YYYY-XXXX
 */
export async function generateItemCode() {
  const year = new Date().getFullYear();
  const prefix = `INV-${year}-`;

  const { data, error } = await supabase
    .from("items")
    .select("code")
    .like("code", `${prefix}%`)
    .order("code", { ascending: false })
    .limit(1);

  if (error) throw error;

  let nextNum = 1;
  if (data && data.length > 0) {
    const lastCode = data[0].code;
    const lastNum = parseInt(lastCode.replace(prefix, ""), 10);
    if (!isNaN(lastNum)) nextNum = lastNum + 1;
  }

  return `${prefix}${String(nextNum).padStart(4, "0")}`;
}