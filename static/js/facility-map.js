(function () {
  var el = document.getElementById("facility-map");
  if (!el || typeof L === "undefined") return;
  var lat = Number(el.getAttribute("data-lat"));
  var lng = Number(el.getAttribute("data-lng"));
  var name = el.getAttribute("data-name") || "Facility";
  var price = el.getAttribute("data-price") || "";
  var map = L.map(el, { scrollWheelZoom: false }).setView([lat, lng], 15);
  var tiles = L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
    subdomains: "abcd",
    maxZoom: 20
  });
  var fallbackTried = false;
  tiles.on("tileerror", function () {
    if (fallbackTried) return;
    fallbackTried = true;
    map.removeLayer(tiles);
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
      maxZoom: 19
    }).addTo(map);
  });
  tiles.addTo(map);
  var icon = L.divIcon({
    className: "price-pin",
    html: '<span class="price-marker is-active">From $' + price + "/mo</span>",
    iconSize: [118, 30],
    iconAnchor: [59, 30]
  });
  L.marker([lat, lng], { icon: icon, title: name }).addTo(map).bindPopup(name);
})();
