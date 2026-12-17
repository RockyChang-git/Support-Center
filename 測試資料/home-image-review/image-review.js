const links = [...document.querySelectorAll(".original-list [data-image]")];
const picker = document.getElementById("photo-picker");
const image = document.getElementById("review-photo");
const caption = document.getElementById("shown-product");

// 資料集中在下方原圖清單。點選清單或下拉選單都更新橘框中的照片。
function showPhoto(link) {
  if (!link) return;
  const { key, image: path, alt } = link.dataset;
  picker.value = key;
  image.src = path;
  image.alt = alt;
  image.parentElement.dataset.photo = key;
  caption.textContent = link.textContent;
}

links.forEach((link) => {
  picker.add(new Option(link.textContent, link.dataset.key));
  link.addEventListener("click", () => showPhoto(link));
});

picker.addEventListener("change", () => showPhoto(links.find((link) => link.dataset.key === picker.value)));
document.getElementById("picker-wrap").hidden = false;
