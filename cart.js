const cartKey = "charmora-cart-v1";
const orderKey = "charmora-orders-v1";
const cartDialog = document.createElement("dialog");
cartDialog.className = "cart-dialog";
cartDialog.id = "cart-dialog";
cartDialog.setAttribute("aria-labelledby", "cart-title");
cartDialog.innerHTML = `
  <div class="cart-heading">
    <div><p class="eyebrow" id="cart-eyebrow">YOUR CHARMORA PICKS</p><h2 id="cart-title">Keranjangmu</h2></div>
    <form method="dialog"><button class="dialog-close" aria-label="Tutup keranjang">×</button></form>
  </div>
  <p class="cart-status" id="cart-status" role="status"></p>
  <div id="cart-view">
    <p class="cart-empty" id="cart-empty">Keranjangmu masih kosong.<br><a href="shop.html">Jelajahi koleksi Shop ↗</a></p>
    <div class="cart-items" id="cart-items"></div>
    <div class="cart-footer">
      <p><span>Jumlah item</span><strong id="cart-item-count">0</strong></p>
      <p class="cart-total"><span>Total</span><strong id="cart-total">Rp 0</strong></p>
      <button class="button button-primary checkout-button" id="checkout-button" type="button" disabled>Lanjut ke pembayaran <span aria-hidden="true">↗</span></button>
    </div>
  </div>
  <section class="checkout-view" id="checkout-view" hidden aria-labelledby="checkout-title">
    <button class="text-link checkout-back" id="back-to-cart" type="button">← Kembali ke keranjang</button>
    <h3 id="checkout-title">Pilih pembayaran</h3>
    <p class="checkout-total">Total pesanan <strong id="checkout-total">Rp 0</strong></p>
    <fieldset class="payment-options" id="payment-options">
      <legend>Metode pembayaran</legend>
      <label><input type="radio" name="payment-method" value="qris" checked> QRIS <span>Simulasi barcode</span></label>
      <label><input type="radio" name="payment-method" value="cash"> Cash <span>Bayar tunai</span></label>
    </fieldset>
    <div class="checkout-instructions" id="checkout-instructions" aria-live="polite"></div>
    <div class="checkout-actions" id="checkout-actions">
      <button class="button button-primary" id="qris-success" type="button">Simulasikan pembayaran berhasil</button>
      <button class="button button-primary" id="cash-order" type="button" hidden>Buat pesanan cash</button>
      <button class="button button-primary" id="finish-order" type="button" hidden>Selesai</button>
    </div>
    <p class="checkout-feedback" id="checkout-feedback" role="status"></p>
  </section>`;
document.body.append(cartDialog);

const cartStatus = cartDialog.querySelector("#cart-status");
const cartItems = cartDialog.querySelector("#cart-items");
const cartEmpty = cartDialog.querySelector("#cart-empty");
const cartView = cartDialog.querySelector("#cart-view");
const checkoutView = cartDialog.querySelector("#checkout-view");
const checkoutInstructions = cartDialog.querySelector("#checkout-instructions");
const checkoutFeedback = cartDialog.querySelector("#checkout-feedback");
const checkoutActions = cartDialog.querySelector("#checkout-actions");
const paymentOptions = cartDialog.querySelector("#payment-options");
const headerCartButton = document.querySelector("#open-cart");
let cart = [];
let currentOrderCode = "";

const formatPrice = (price) => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
}).format(price);

function calculatePrice(type, details) {
  const basePrice = type === "Photostrip Keychain" ? 28000 : 24000;
  const choices = Array.isArray(details) ? details : [];
  const selectedShape = choices.find((detail) => detail.label === "Bentuk frame")?.value;
  const selectedBead = choices.find((detail) => detail.label === "Manik favorit")?.value;
  const shapePrices = { Strip: 0, Kotak: 3000, Hati: 5000, Bintang: 4000 };
  const beadPrices = { Pita: 2000, Bunga: 3000, Bintang: 4000, "Kupu-kupu": 7000, Hati: 5000 };
  const shapePrice = type === "Photostrip Keychain" ? shapePrices[selectedShape] || 0 : 0;
  return Math.min(40000, basePrice + shapePrice + (beadPrices[selectedBead] || 0));
}

function loadCart() {
  try {
    const storedCart = JSON.parse(localStorage.getItem(cartKey) || "[]");
    if (!Array.isArray(storedCart)) throw new TypeError("Format keranjang tidak valid.");
    return storedCart;
  } catch (error) {
    console.error("Keranjang Charmora gagal dimuat.", error);
    cartStatus.textContent = "Keranjang tidak dapat dimuat. Coba muat ulang halaman.";
    return [];
  }
}

function saveCart() {
  try {
    localStorage.setItem(cartKey, JSON.stringify(cart));
    cartStatus.textContent = "";
    return true;
  } catch (error) {
    console.error("Perubahan keranjang Charmora gagal disimpan.", error);
    cartStatus.textContent = "Perubahan keranjang tidak bisa disimpan di browser ini.";
    return false;
  }
}

function cartCount() {
  return cart.reduce((total, item) => total + item.quantity, 0);
}

function cartTotal() {
  return cart.reduce((total, item) => total + calculatePrice(item.type, item.details) * item.quantity, 0);
}

function renderCart() {
  const count = cartCount();
  document.querySelector("#cart-count").textContent = String(count);
  headerCartButton.setAttribute("aria-label", `Lihat keranjang, ${count} item`);
  cartDialog.querySelector("#cart-item-count").textContent = String(count);
  cartDialog.querySelector("#cart-total").textContent = formatPrice(cartTotal());
  cartEmpty.hidden = count > 0;
  cartItems.hidden = count === 0;
  cartDialog.querySelector("#checkout-button").disabled = count === 0;
  cartItems.replaceChildren();

  cart.forEach((item) => {
    const price = calculatePrice(item.type, item.details);
    const card = document.createElement("article");
    card.className = "cart-item";
    const heading = document.createElement("div");
    heading.className = "cart-item-heading";
    const title = document.createElement("h3");
    title.textContent = item.type;
    const removeButton = document.createElement("button");
    removeButton.className = "cart-remove";
    removeButton.type = "button";
    removeButton.dataset.cartAction = "remove";
    removeButton.dataset.itemId = item.id;
    removeButton.setAttribute("aria-label", `Hapus ${item.type} dari keranjang`);
    removeButton.textContent = "Hapus";
    heading.append(title, removeButton);

    const detailText = document.createElement("p");
    detailText.className = "cart-item-details";
    detailText.textContent = (Array.isArray(item.details) ? item.details : [])
      .map((detail) => `${detail.label}: ${detail.value}`).join(" · ");

    const itemPrice = document.createElement("p");
    itemPrice.className = "cart-item-price";
    itemPrice.textContent = `${formatPrice(price)} per item · ${formatPrice(price * item.quantity)} subtotal`;

    const quantity = document.createElement("div");
    quantity.className = "cart-quantity";
    const decrease = document.createElement("button");
    decrease.type = "button";
    decrease.dataset.cartAction = "decrease";
    decrease.dataset.itemId = item.id;
    decrease.setAttribute("aria-label", `Kurangi jumlah ${item.type}`);
    decrease.textContent = "−";
    const quantityLabel = document.createElement("span");
    quantityLabel.textContent = `Jumlah: ${item.quantity}`;
    const increase = document.createElement("button");
    increase.type = "button";
    increase.dataset.cartAction = "increase";
    increase.dataset.itemId = item.id;
    increase.setAttribute("aria-label", `Tambah jumlah ${item.type}`);
    increase.textContent = "+";
    quantity.append(decrease, quantityLabel, increase);

    card.append(heading, detailText, itemPrice, quantity);
    cartItems.append(card);
  });
}

function makeOrderCode() {
  const date = new Date();
  const dateCode = [date.getFullYear(), date.getMonth() + 1, date.getDate()]
    .map((part) => String(part).padStart(2, "0")).join("");
  const randomCode = Math.random().toString(36).slice(2, 6).toUpperCase();
  return `CHM-${dateCode}-${randomCode}`;
}

function createSimulatedQrCode(orderCode) {
  const namespace = "http://www.w3.org/2000/svg";
  const size = 21;
  const cellSize = 6;
  const svg = document.createElementNS(namespace, "svg");
  svg.setAttribute("viewBox", `0 0 ${size * cellSize} ${size * cellSize}`);
  svg.setAttribute("class", "simulated-qr");
  svg.setAttribute("role", "img");
  svg.setAttribute("aria-label", "Kode QR simulasi, bukan kode pembayaran yang dapat dipindai");

  const background = document.createElementNS(namespace, "rect");
  background.setAttribute("width", "100%");
  background.setAttribute("height", "100%");
  background.setAttribute("fill", "#ffffff");
  svg.append(background);

  const addCell = (x, y, color) => {
    const cell = document.createElementNS(namespace, "rect");
    cell.setAttribute("x", String(x * cellSize));
    cell.setAttribute("y", String(y * cellSize));
    cell.setAttribute("width", String(cellSize));
    cell.setAttribute("height", String(cellSize));
    cell.setAttribute("fill", color);
    svg.append(cell);
  };
  const finderOrigins = [[0, 0], [size - 7, 0], [0, size - 7]];
  const isFinderArea = (x, y) => finderOrigins.some(([left, top]) =>
    x >= left && x < left + 7 && y >= top && y < top + 7);

  finderOrigins.forEach(([left, top]) => {
    for (let y = 0; y < 7; y += 1) {
      for (let x = 0; x < 7; x += 1) {
        const isOuter = x === 0 || x === 6 || y === 0 || y === 6;
        const isCenter = x >= 2 && x <= 4 && y >= 2 && y <= 4;
        if (isOuter || isCenter) addCell(left + x, top + y, "#29252b");
      }
    }
  });

  for (let y = 0; y < size; y += 1) {
    for (let x = 0; x < size; x += 1) {
      if (isFinderArea(x, y)) continue;
      const codePoint = orderCode.charCodeAt((x + y * size) % orderCode.length);
      if ((x * 17 + y * 31 + codePoint) % 3 !== 0) addCell(x, y, "#29252b");
    }
  }
  return svg;
}

function renderPaymentInstructions() {
  const method = cartDialog.querySelector('input[name="payment-method"]:checked').value;
  const qrisButton = cartDialog.querySelector("#qris-success");
  const cashButton = cartDialog.querySelector("#cash-order");
  qrisButton.hidden = method !== "qris";
  cashButton.hidden = method !== "cash";
  checkoutInstructions.replaceChildren();

  if (method === "qris") {
    const message = document.createElement("p");
    message.textContent = "Pindai kode QR simulasi ini untuk melihat alur pembayaran.";
    const qrCode = createSimulatedQrCode(currentOrderCode);
    const disclaimer = document.createElement("p");
    disclaimer.className = "payment-disclaimer";
    disclaimer.textContent = "Kode ini hanya visual simulasi dan tidak dapat digunakan untuk transaksi.";
    checkoutInstructions.append(message, qrCode, disclaimer);
    return;
  }

  const orderLabel = document.createElement("p");
  orderLabel.className = "order-code-label";
  orderLabel.textContent = "Kode pesanan cash";
  const orderCode = document.createElement("strong");
  orderCode.className = "order-code";
  orderCode.textContent = currentOrderCode;
  const cashNote = document.createElement("p");
  cashNote.textContent = "Simpan kode ini dan tunjukkan saat melakukan pembayaran tunai.";
  checkoutInstructions.append(orderLabel, orderCode, cashNote);
}

function showCartView() {
  cartDialog.querySelector("#cart-eyebrow").textContent = "YOUR CHARMORA PICKS";
  cartDialog.querySelector("#cart-title").textContent = "Keranjangmu";
  cartView.hidden = false;
  checkoutView.hidden = true;
  currentOrderCode = "";
  checkoutFeedback.textContent = "";
}

function startCheckout() {
  if (cartCount() === 0) return;
  const user = window.charmoraAuth.currentUser();
  if (!user || user.role !== "customer") {
    if (user?.role === "admin") {
      cartStatus.textContent = "Checkout hanya tersedia untuk akun pelanggan. Keluar dari akun admin lalu masuk sebagai pelanggan.";
      return;
    }
    const page = `${window.location.pathname.split("/").pop()}?checkout=1`;
    window.location.href = `login.html?next=${encodeURIComponent(page)}`;
    return;
  }
  currentOrderCode = makeOrderCode();
  cartDialog.querySelector('input[name="payment-method"][value="qris"]').checked = true;
  cartDialog.querySelector("#cart-eyebrow").textContent = "SELANGKAH LAGI";
  cartDialog.querySelector("#cart-title").textContent = "Checkout pesanan";
  cartDialog.querySelector("#checkout-total").textContent = formatPrice(cartTotal());
  cartView.hidden = true;
  checkoutView.hidden = false;
  checkoutFeedback.textContent = "";
  paymentOptions.hidden = false;
  checkoutActions.querySelector("#finish-order").hidden = true;
  renderPaymentInstructions();
}

function completeOrder(method) {
  const previousCart = cart;
  const orderAmount = cartTotal();
  const user = window.charmoraAuth.currentUser();
  if (!user || user.role !== "customer") {
    checkoutFeedback.textContent = "Masuk dengan akun pelanggan untuk membuat pesanan.";
    return;
  }

  let previousOrders;
  try {
    previousOrders = JSON.parse(localStorage.getItem(orderKey) || "[]");
    if (!Array.isArray(previousOrders)) throw new TypeError("Format pesanan tidak valid.");
  } catch (error) {
    console.error("Pesanan Charmora gagal dimuat.", error);
    checkoutFeedback.textContent = "Pesanan tidak dapat disimpan karena data pesanan browser tidak valid.";
    return;
  }

  const now = new Date().toISOString();
  const order = {
    id: currentOrderCode,
    customer: { email: user.email, name: user.name },
    items: previousCart.map((item) => ({
      ...item,
      details: Array.isArray(item.details) ? item.details.map((detail) => ({ ...detail })) : []
    })),
    total: orderAmount,
    paymentMethod: method,
    status: method === "qris" ? "Diproses" : "Menunggu pembayaran",
    createdAt: now,
    updatedAt: now
  };
  try {
    localStorage.setItem(orderKey, JSON.stringify([order, ...previousOrders]));
  } catch (error) {
    console.error("Pesanan Charmora gagal disimpan.", error);
    checkoutFeedback.textContent = "Pesanan belum tersimpan. Periksa penyimpanan browser lalu coba lagi.";
    return;
  }

  cart = [];
  if (!saveCart()) {
    cart = previousCart;
    try {
      localStorage.setItem(orderKey, JSON.stringify(previousOrders));
    } catch (error) {
      console.error("Pesanan yang gagal diselesaikan tidak dapat dibatalkan.", error);
      checkoutFeedback.textContent = "Keranjang gagal diperbarui dan pesanan perlu diperiksa di panel admin.";
      renderCart();
      return;
    }
    renderCart();
    checkoutFeedback.textContent = "Pesanan belum tersimpan. Periksa penyimpanan browser lalu coba lagi.";
    return;
  }

  renderCart();
  paymentOptions.hidden = true;
  checkoutInstructions.replaceChildren();
  const confirmation = document.createElement("div");
  confirmation.className = "order-confirmation";
  const heading = document.createElement("h3");
  heading.textContent = method === "qris" ? "Simulasi pembayaran berhasil!" : "Pesanan cash berhasil dibuat.";
  const codeLabel = document.createElement("p");
  codeLabel.textContent = "Kode pesanan";
  const code = document.createElement("strong");
  code.className = "order-code";
  code.textContent = currentOrderCode;
  const amount = document.createElement("p");
  amount.textContent = `Total: ${formatPrice(orderAmount)}`;
  const note = document.createElement("p");
  note.textContent = method === "qris"
    ? "Ini hanya konfirmasi simulasi, tidak ada pembayaran sungguhan."
    : "Simpan kode ini dan lakukan pembayaran secara tunai.";
  confirmation.append(heading, codeLabel, code, amount, note);
  checkoutInstructions.append(confirmation);
  checkoutActions.querySelector("#qris-success").hidden = true;
  checkoutActions.querySelector("#cash-order").hidden = true;
  checkoutActions.querySelector("#finish-order").hidden = false;
  checkoutFeedback.textContent = "";
}

cartItems.addEventListener("click", (event) => {
  if (!(event.target instanceof Element)) return;
  const button = event.target.closest("[data-cart-action]");
  if (!button) return;
  const itemIndex = cart.findIndex((item) => item.id === button.dataset.itemId);
  if (itemIndex === -1) return;

  if (button.dataset.cartAction === "remove") {
    cart.splice(itemIndex, 1);
  } else if (button.dataset.cartAction === "increase") {
    cart[itemIndex].quantity += 1;
  } else if (button.dataset.cartAction === "decrease") {
    cart[itemIndex].quantity -= 1;
    if (cart[itemIndex].quantity < 1) cart.splice(itemIndex, 1);
  }

  if (saveCart()) renderCart();
});

headerCartButton.addEventListener("click", () => {
  showCartView();
  renderCart();
  cartDialog.showModal();
});
cartDialog.querySelector("#checkout-button").addEventListener("click", startCheckout);
cartDialog.querySelector("#back-to-cart").addEventListener("click", showCartView);
cartDialog.querySelector("#payment-options").addEventListener("change", renderPaymentInstructions);
cartDialog.querySelector("#qris-success").addEventListener("click", () => completeOrder("qris"));
cartDialog.querySelector("#cash-order").addEventListener("click", () => completeOrder("cash"));
cartDialog.querySelector("#finish-order").addEventListener("click", () => cartDialog.close());

window.addEventListener("storage", (event) => {
  if (event.key === cartKey) {
    cart = loadCart();
    showCartView();
    renderCart();
  }
});

cart = loadCart();
renderCart();

window.charmoraCart = {
  add(item) {
    const existing = cart.find((cartItem) => cartItem.id === item.id);
    if (existing) existing.quantity += 1;
    else cart.push(item);
    if (!saveCart()) {
      if (existing) existing.quantity -= 1;
      else cart.pop();
      return false;
    }
    renderCart();
    return true;
  },
  calculatePrice,
  open() {
    showCartView();
    renderCart();
    cartDialog.showModal();
  }
};

if (new URLSearchParams(window.location.search).get("checkout") === "1") {
  showCartView();
  renderCart();
  cartDialog.showModal();
  startCheckout();
}
