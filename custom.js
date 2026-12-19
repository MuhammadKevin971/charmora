const choices = {
  type: { value: "Photostrip Keychain" },
  strap: { value: "Rose", color: "#d994b6" },
  frame: { value: "Lilac", color: "#81509c" },
  shape: { value: "Strip" },
  bead: { value: "Pita", icon: "🎀" }
};

const preview = document.querySelector("#charm-preview");
const previewPhoto = document.querySelector(".preview-photo");
const previewPendant = document.querySelector("#preview-pendant");
const previewCaption = document.querySelector("#preview-caption");
const addConfirmDialog = document.querySelector("#add-confirm-dialog");
const summaryList = document.querySelector("#summary-list");
const addFeedback = document.querySelector("#add-feedback");
const customizerPrice = document.querySelector("#customizer-price");
const formatCustomPrice = (price) => new Intl.NumberFormat("id-ID", {
  style: "currency",
  currency: "IDR",
  maximumFractionDigits: 0
}).format(price);
const choiceLabels = {
  type: "Jenis charm",
  strap: "Warna tali",
  frame: "Warna frame",
  shape: "Bentuk frame",
  bead: "Manik favorit"
};
const getSummaryEntries = () => Object.entries(choices)
  .filter(([key]) => choices.type.value !== "Bag Charm" || !["frame", "shape"].includes(key));
const getPrice = () => window.charmoraCart.calculatePrice(
  choices.type.value,
  getSummaryEntries().map(([key, choice]) => ({ label: choiceLabels[key], value: choice.value }))
);
const updatePrice = () => {
  customizerPrice.textContent = formatCustomPrice(getPrice());
};

document.querySelectorAll("[data-choice-group]").forEach((button) => {
  button.addEventListener("click", () => {
    const { choiceGroup, value, color, icon } = button.dataset;
    choices[choiceGroup] = { value, color, icon };

    document.querySelectorAll(`[data-choice-group="${choiceGroup}"]`).forEach((option) => {
      const selected = option === button;
      option.classList.toggle("is-selected", selected);
      option.setAttribute("aria-pressed", String(selected));
    });

    if (choiceGroup === "strap") preview.style.setProperty("--cord-color", color);
    if (choiceGroup === "frame") preview.style.setProperty("--frame-color", color);
    if (choiceGroup === "type") {
      const isBagCharm = value === "Bag Charm";
      preview.classList.toggle("is-bag-charm", isBagCharm);
      previewPhoto.querySelector("span").textContent = isBagCharm ? "charm\nmade for you" : "little\nmoments";
      document.querySelectorAll(".frame-choice-group").forEach((group) => {
        group.hidden = isBagCharm;
      });
      previewCaption.textContent = isBagCharm ? "A charm made for you" : "A little piece of you";
    }
    if (choiceGroup === "shape") {
      previewPhoto.classList.remove("shape-square", "shape-heart", "shape-star");
      const shapeClass = { Kotak: "shape-square", Hati: "shape-heart", Bintang: "shape-star" }[value];
      if (shapeClass) previewPhoto.classList.add(shapeClass);
    }
    if (choiceGroup === "bead") previewPendant.textContent = icon;
    updatePrice();
  });
});

const requestedType = new URLSearchParams(window.location.search).get("type");
if (requestedType === "Bag Charm") {
  document.querySelector('[data-choice-group="type"][data-value="Bag Charm"]').click();
}
updatePrice();

document.querySelector("#create-charm").addEventListener("click", () => {
  const entries = getSummaryEntries();
  const details = entries.map(([key, choice]) => ({
    label: choiceLabels[key],
    value: choice.value
  }));
  const item = {
    id: JSON.stringify(details.map(({ label, value }) => [label, value])),
    type: choices.type.value,
    details,
    price: getPrice(),
    quantity: 1
  };

  if (!window.charmoraCart.add(item)) {
    addFeedback.textContent = "Racikan belum bisa ditambahkan. Periksa pengaturan penyimpanan browser.";
    return;
  }

  summaryList.replaceChildren();
  entries.forEach(([key, choice]) => {
    const item = document.createElement("li");
    const label = document.createElement("span");
    const value = document.createElement("span");
    label.textContent = choiceLabels[key];
    value.textContent = choice.value;
    item.append(label, value);
    summaryList.append(item);
  });
  const priceItem = document.createElement("li");
  const priceLabel = document.createElement("span");
  const priceValue = document.createElement("span");
  priceLabel.textContent = "Harga";
  priceValue.textContent = formatCustomPrice(item.price);
  priceItem.append(priceLabel, priceValue);
  summaryList.append(priceItem);
  addFeedback.textContent = "";
  addConfirmDialog.showModal();
});

document.querySelector("#view-cart").addEventListener("click", () => {
  addConfirmDialog.close();
  window.charmoraCart.open();
});
