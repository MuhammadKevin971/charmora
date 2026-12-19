const filterButtons = document.querySelectorAll("[data-filter]");
const products = document.querySelectorAll("[data-product]");

filterButtons.forEach((button) => {
  button.addEventListener("click", () => {
    const filter = button.dataset.filter;
    filterButtons.forEach((filterButton) => {
      filterButton.setAttribute("aria-pressed", String(filterButton === button));
    });
    products.forEach((product) => {
      product.hidden = filter !== "all" && product.dataset.product !== filter;
    });
  });
});
