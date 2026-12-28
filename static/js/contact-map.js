(function () {
  var dataEl = document.getElementById("facility-data");
  var mapEl = document.getElementById("contact-map");
  if (!dataEl || !mapEl || typeof L === "undefined") return;
  var raw = (dataEl.textContent || "").trim();
  var facilities = JSON.parse(raw);
  if (typeof facilities === "string") facilities = JSON.parse(facilities);
  var map = L.map(mapEl, { scrollWheelZoom: false });
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", {
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>',
    maxZoom: 19
  }).addTo(map);
  var bounds = [];
  facilities.forEach(function (facility) {
    var min = Math.min.apply(null, facility.units.map(function (unit) { return Number(unit.price); }));
    var pinPrice = min % 1 === 0 ? String(Math.round(min)) : min.toFixed(2);
    var icon = L.divIcon({
      className: "price-pin",
      html: '<span class="price-marker">$' + pinPrice + "/mo</span>",
      iconSize: [68, 26],
      iconAnchor: [34, 26],
      popupAnchor: [0, -24]
    });
    L.marker([facility.lat, facility.lng], { icon: icon, title: facility.name })
      .addTo(map)
      .bindPopup("<strong>" + facility.name + "</strong><br>" + facility.street + "<br>From $" + pinPrice + "/mo<br><a href=\"" + facility.url + "\">View Units</a>");
    bounds.push([facility.lat, facility.lng]);
  });
  map.fitBounds(bounds, { padding: [36, 36] });
})();
