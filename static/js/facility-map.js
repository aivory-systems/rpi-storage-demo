(function () {
  var el = document.getElementById("facility-map");
  if (!el || typeof L === "undefined") return;
  var lat = Number(el.getAttribute("data-lat"));
  var lng = Number(el.getAttribute("data-lng"));
  var name = el.getAttribute("data-name") || "Facility";
  var price = el.getAttribute("data-price") || "";
  var amount = Number(price);
  var pinPrice = amount % 1 === 0 ? String(Math.round(amount)) : amount.toFixed(2);
  var map = L.map(el, { scrollWheelZoom: false }).setView([lat, lng], 15);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    maxZoom: 19
  }).addTo(map);
  var icon = L.divIcon({
    className: "price-pin",
    html: '<span class="price-marker is-active">$' + pinPrice + "/mo</span>",
    iconSize: [68, 26],
    iconAnchor: [34, 26]
  });
  L.marker([lat, lng], { icon: icon, title: name }).addTo(map).bindPopup(name);
})();
