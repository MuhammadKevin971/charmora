(() => {
  const orderKey = "charmora-orders-v1";
  const user = window.charmoraAuth.currentUser();
  if (!user || user.role !== "admin") {
    window.location.replace("login.html?next=admin.html");
    return;
  }

  const adminContent = document.querySelector("#admin-content");
  const orderList = document.querySelector("#order-list");
  const ordersEmpty = document.querySelector("#orders-empty");
  const orderCount = document.querySelector("#order-count");
  const orderEditor = document.querySelector("#order-editor");
  const orderForm = document.querySelector("#order-form");
  const adminFeedback = document.querySelector("#admin-feedback");
  const customerSelect = document.querySelector("#order-customer");
  let ordersLoadError = false;
  let orders = loadOrders();

  adminContent.hidden = false;
  document.querySelector("#admin-logout").addEventListener("click", () => {
    window.charmoraAuth.logout();
    window.location.href = "login.html";
  });

  function loadOrders() {
    try {
      const storedOrders = JSON.parse(localStorage.getItem(orderKey) || "[]");
      if (!Array.isArray(storedOrders)) throw new TypeError("Format pesanan tidak valid.");
      ordersLoadError = false;
      return storedOrders;
    } catch (error) {
      ordersLoadError = true;
      console.error("Pesanan Charmora gagal dimuat.", error);
      adminFeedback.textContent = "Pesanan tidak dapat dimuat. Periksa data browser.";
      return [];
    }
  }

  function saveOrders() {
    if (ordersLoadError) {
      adminFeedback.textContent = "Perubahan dibatalkan karena data pesanan tidak dapat dimuat.";
      return false;
    }
    try {
      localStorage.setItem(orderKey, JSON.stringify(orders));
      adminFeedback.textContent = "";
      return true;
    } catch (error) {
      console.error("Perubahan pesanan Charmora gagal disimpan.", error);
      adminFeedback.textContent = "Perubahan tidak dapat disimpan di browser ini.";
      return false;
    }
  }

  function formatPrice(price) {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0
    }).format(price);
  }

  function customerAccounts() {
    return [{ email: "pelanggan@charmora.com", name: "Pelanggan Demo" }];
  }

  function renderOrders() {
    orderList.replaceChildren();
    orderCount.textContent = `${orders.length} pesanan`;
    ordersEmpty.hidden = orders.length > 0;
    orders.forEach((order) => {
      const card = document.createElement("article");
      card.className = "admin-order-card";
      const info = document.createElement("div");
      info.className = "admin-order-info";
      const heading = document.createElement("div");
      heading.className = "admin-order-title";
      const code = document.createElement("h3");
      code.textContent = order.id;
      const status = document.createElement("span");
      status.className = `order-status status-${order.status === "Selesai" ? "done" : order.status === "Dibatalkan" ? "cancelled" : order.status === "Diproses" ? "processing" : "pending"}`;
      status.textContent = order.status;
      heading.append(code, status);
      const customer = document.createElement("p");
      customer.textContent = `${order.customer?.name || "Pelanggan"} · ${order.customer?.email || "Email tidak tersedia"}`;
      const items = document.createElement("p");
      items.textContent = (Array.isArray(order.items) ? order.items : [])
        .map((item) => `${item.type} × ${item.quantity}`).join(" · ") || "Pesanan manual";
      const total = document.createElement("strong");
      total.className = "admin-order-total";
      total.textContent = formatPrice(order.total);
      info.append(heading, customer, items, total);

      const actions = document.createElement("div");
      actions.className = "admin-order-actions";
      const editButton = document.createElement("button");
      editButton.className = "button button-secondary";
      editButton.type = "button";
      editButton.dataset.action = "edit";
      editButton.dataset.orderId = order.id;
      editButton.textContent = "Ubah";
      const deleteButton = document.createElement("button");
      deleteButton.className = "button button-secondary order-delete";
      deleteButton.type = "button";
      deleteButton.dataset.action = "delete";
      deleteButton.dataset.orderId = order.id;
      deleteButton.textContent = "Hapus";
      actions.append(editButton, deleteButton);
      card.append(info, actions);
      orderList.append(card);
    });
  }

  function openEditor(order) {
    customerSelect.replaceChildren();
    customerAccounts().forEach((customer) => {
      const option = document.createElement("option");
      option.value = customer.email;
      option.textContent = `${customer.name} (${customer.email})`;
      customerSelect.append(option);
    });
    orderForm.reset();
    document.querySelector("#order-id").value = order?.id || "";
    document.querySelector("#order-description").value = order
      ? (Array.isArray(order.items) ? order.items.map((item) => `${item.type} × ${item.quantity}`).join(", ") : "Pesanan manual")
      : "";
    document.querySelector("#order-total").value = order?.total || "";
    document.querySelector("#order-payment").value = order?.paymentMethod || "qris";
    document.querySelector("#order-status").value = order?.status || "Menunggu pembayaran";
    customerSelect.value = order?.customer?.email || customerAccounts()[0].email;
    document.querySelector("#editor-title").textContent = order ? "Ubah pesanan" : "Tambah pesanan";
    document.querySelector("#order-description").readOnly = Boolean(order);
    orderEditor.hidden = false;
    orderEditor.scrollIntoView({ behavior: "smooth", block: "start" });
  }

  function closeEditor() {
    orderEditor.hidden = true;
    orderForm.reset();
  }

  document.querySelector("#new-order-button").addEventListener("click", () => openEditor(null));
  document.querySelector("#cancel-edit").addEventListener("click", closeEditor);
  document.querySelector("#cancel-edit-secondary").addEventListener("click", closeEditor);

  orderForm.addEventListener("submit", (event) => {
    event.preventDefault();
    const formData = new FormData(orderForm);
    const customer = customerAccounts().find((account) => account.email === formData.get("customerEmail"));
    const total = Number(formData.get("total"));
    if (!customer || !Number.isSafeInteger(total) || total < 1) {
      adminFeedback.textContent = "Pelanggan atau total pesanan tidak valid.";
      return;
    }

    const orderId = formData.get("id");
    const existingIndex = orders.findIndex((order) => order.id === orderId);
    let updatedOrders;
    if (existingIndex >= 0) {
      updatedOrders = orders.map((order, index) => index === existingIndex ? {
        ...order,
        customer,
        total,
        paymentMethod: formData.get("paymentMethod"),
        status: formData.get("status"),
        updatedAt: new Date().toISOString()
      } : order);
    } else {
      const now = new Date().toISOString();
      const description = String(formData.get("description")).trim();
      updatedOrders = [{
        id: `CHM-ADM-${Date.now().toString(36).toUpperCase()}`,
        customer,
        items: [{ type: description, details: [], price: total, quantity: 1 }],
        total,
        paymentMethod: formData.get("paymentMethod"),
        status: formData.get("status"),
        createdAt: now,
        updatedAt: now
      }, ...orders];
    }

    const previousOrders = orders;
    orders = updatedOrders;
    if (!saveOrders()) {
      orders = previousOrders;
      return;
    }
    closeEditor();
    renderOrders();
    adminFeedback.textContent = "Pesanan berhasil disimpan.";
  });

  orderList.addEventListener("click", (event) => {
    if (!(event.target instanceof Element)) return;
    const button = event.target.closest("[data-action]");
    if (!button) return;
    const order = orders.find((item) => item.id === button.dataset.orderId);
    if (!order) return;
    if (button.dataset.action === "edit") {
      openEditor(order);
      return;
    }
    if (button.dataset.action === "delete" && window.confirm(`Hapus pesanan ${order.id}?`)) {
      const previousOrders = orders;
      orders = orders.filter((item) => item.id !== order.id);
      if (!saveOrders()) {
        orders = previousOrders;
        return;
      }
      renderOrders();
      adminFeedback.textContent = "Pesanan berhasil dihapus.";
    }
  });

  window.addEventListener("storage", (event) => {
    if (event.key === orderKey) {
      orders = loadOrders();
      renderOrders();
    }
  });

  renderOrders();
})();
