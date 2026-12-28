(function () {
  var dataEl = document.getElementById("facility-data");
  var mapEl = document.getElementById("contact-map");
  if (!dataEl || !mapEl || typeof L === "undefined") return;
  var raw = (dataEl.textContent || "").trim();
  var facilities = JSON.parse(raw);
  if (typeof facilities === "string") facilities = JSON.parse(facilities);
  var map = L.map(mapEl, { scrollWheelZoom: false });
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
  var bounds = [];
  facilities.forEach(function (facility) {
    var min = Math.min.apply(null, facility.units.map(function (unit) { return Number(unit.price); }));
    var icon = L.divIcon({
      className: "price-pin",
      html: '<span class="price-marker">From $' + min.toFixed(2) + "/mo</span>",
      iconSize: [118, 30],
      iconAnchor: [59, 30],
      popupAnchor: [0, -28]
    });
    L.marker([facility.lat, facility.lng], { icon: icon, title: facility.name })
      .addTo(map)
      .bindPopup("<strong>" + facility.name + "</strong><br>" + facility.street + "<br><a href=\"" + facility.url + "\">View Units</a>");
    bounds.push([facility.lat, facility.lng]);
  });
  map.fitBounds(bounds, { padding: [36, 36] });
})();
