const DB_NAME = "portfolioGalleryDB";
const STORE_NAME = "images";
const galleryGrid = document.getElementById("galleryGrid");
const galleryEmpty = document.getElementById("galleryEmpty");
const imageInput = document.getElementById("imageInput");
const toast = document.getElementById("toast");

function openDB() {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open(DB_NAME, 1);
    request.onupgradeneeded = () => {
      const db = request.result;
      if (!db.objectStoreNames.contains(STORE_NAME)) {
        db.createObjectStore(STORE_NAME, { keyPath: "id", autoIncrement: true });
      }
    };
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });
}
async function dbAction(mode, action, value) {
  const db = await openDB();
  return new Promise((resolve, reject) => {
    const tx = db.transaction(STORE_NAME, mode);
    const store = tx.objectStore(STORE_NAME);
    const request = action === "all" ? store.getAll() : action === "add" ? store.add(value) : store.delete(value);
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
    tx.oncomplete = () => db.close();
  });
}
function showToast(message) {
  toast.textContent = message;
  toast.classList.add("show");
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => toast.classList.remove("show"), 2600);
}
function safeText(text) {
  return String(text).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
}
async function renderGallery() {
  try {
    const images = await dbAction("readonly", "all");
    galleryGrid.querySelectorAll(".image-tile").forEach(el => el.remove());
    galleryEmpty.style.display = images.length ? "none" : "flex";
    images.reverse().forEach(item => {
      const tile = document.createElement("article");
      tile.className = "image-tile";
      const url = URL.createObjectURL(item.blob);
      tile.innerHTML = `<img src="${url}" alt="${safeText(item.name)}"><span class="image-name">${safeText(item.name)}</span><button class="delete-image" aria-label="Hapus gambar">Hapus ×</button>`;
      tile.querySelector("button").addEventListener("click", async () => {
        if (confirm(`Hapus gambar "${item.name}" dari galeri?`)) {
          await dbAction("readwrite", "delete", item.id);
          URL.revokeObjectURL(url);
          await renderGallery();
          showToast("Gambar berhasil dihapus.");
        }
      });
      galleryGrid.appendChild(tile);
    });
  } catch (error) {
    showToast("Browser tidak mendukung penyimpanan gambar ini.");
    console.error(error);
  }
}
imageInput.addEventListener("change", async event => {
  const files = [...event.target.files];
  if (!files.length) return;
  let added = 0;
  for (const file of files) {
    if (!file.type.startsWith("image/")) continue;
    try {
      await dbAction("readwrite", "add", { name: file.name, blob: file, createdAt: Date.now() });
      added++;
    } catch (error) {
      showToast("Penyimpanan penuh atau gambar terlalu besar.");
      console.error(error);
      break;
    }
  }
  await renderGallery();
  if (added) showToast(`${added} gambar berhasil disimpan di galeri.`);
  imageInput.value = "";
});
document.getElementById("themeToggle").addEventListener("click", () => {
  document.body.classList.toggle("light");
  const light = document.body.classList.contains("light");
  document.getElementById("themeToggle").textContent = light ? "☾" : "☼";
  localStorage.setItem("portfolioTheme", light ? "light" : "dark");
});
if (localStorage.getItem("portfolioTheme") === "light") {
  document.body.classList.add("light");
  document.getElementById("themeToggle").textContent = "☾";
}
renderGallery();
