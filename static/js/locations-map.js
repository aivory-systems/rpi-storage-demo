(function () {
  if (typeof L === "undefined") return;

  var TILE_URL = "https://tile.openstreetmap.org/{z}/{x}/{y}.png";
  var TILE_ATTR = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap contributors</a>';

  function parseFacilities(root) {
    var dataEl = root.querySelector(".facility-data");
    if (!dataEl) return [];
    var raw = (dataEl.textContent || "").trim();
    var facilities = JSON.parse(raw);
    if (typeof facilities === "string") facilities = JSON.parse(facilities);
    return facilities;
  }

  function minPrice(facility) {
    var prices = (facility.units || []).map(function (unit) {
      return Number(unit.price);
    });
    if (!prices.length) return null;
    return Math.min.apply(null, prices);
  }

  function compactMoney(value) {
    var amount = Number(value);
    return amount % 1 === 0 ? String(Math.round(amount)) : amount.toFixed(2);
  }

  function escapeHtml(value) {
    return String(value)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function directionsUrl(facility) {
    var dest = encodeURIComponent(
      facility.street + ", " + facility.city + ", " + facility.region + " " + facility.postal
    );
    return "https://www.google.com/maps/dir/?api=1&destination=" + dest;
  }

  function popupHtml(facility) {
    var price = minPrice(facility);
    return (
      '<div class="map-popup">' +
      '<img src="/images/' + escapeHtml(facility.image) + '.jpg" alt="' + escapeHtml(facility.imageAlt) + '">' +
      '<div class="map-popup-body">' +
      "<h3>" + escapeHtml(facility.name) + "</h3>" +
      "<p>" + escapeHtml(facility.street) + ", " + escapeHtml(facility.city) + ", " + escapeHtml(facility.region) + " " + escapeHtml(facility.postal) + "</p>" +
      "<p><strong>From $" + compactMoney(price) + "/mo</strong></p>" +
      '<p class="map-popup-links"><a href="' + escapeHtml(facility.url) + '">View Units</a> <a href="' + directionsUrl(facility) + '" rel="noopener">Directions</a></p>' +
      "</div></div>"
    );
  }

  function addTiles(map) {
    L.tileLayer(TILE_URL, {
      attribution: TILE_ATTR,
      maxZoom: 19
    }).addTo(map);
  }

  function markerIcon(facility, isActive, nudge) {
    var price = minPrice(facility);
    var cls = "price-marker" + (isActive ? " is-active" : "");
    var x = (nudge && nudge.x) || 0;
    var y = (nudge && nudge.y) || 0;
    return L.divIcon({
      className: "price-pin",
      html: '<span class="' + cls + '">$' + compactMoney(price) + "/mo</span>",
      iconSize: [72, 28],
      iconAnchor: [36 - x, 28 - y],
      popupAnchor: [x, -26 + y]
    });
  }

  function initLocationsMap(mapEl) {
    var root = mapEl.closest(".locations-map-block") || mapEl.parentNode;
    var facilities = parseFacilities(root);
    if (!facilities.length) return;

    var cards = Array.prototype.slice.call(document.querySelectorAll(".card[data-id]"));
    var filter = "all";
    var activeId = null;
    var markers = {};
    var markerNudge = {};
    var map = L.map(mapEl, { scrollWheelZoom: false, zoomControl: true }).setView([39.52, -77.94], 11);
    addTiles(map);
    L.control.attribution({ prefix: false }).addTo(map);

    function matches(facility) {
      if (filter === "falling-waters") return facility.area === "falling-waters";
      if (filter === "martinsburg") return facility.area === "martinsburg";
      if (filter === "rv") return !!facility.rvBoat;
      return true;
    }

    function visibleFacilities() {
      return facilities.filter(matches);
    }

    function spreadMarkers() {
      markerNudge = {};
      var placed = [];
      Object.keys(markers).forEach(function (id) {
        var point = map.latLngToContainerPoint(markers[id].getLatLng());
        var nudge = { x: 0, y: 0 };
        var guard = 0;
        while (guard < 10) {
          var hit = placed.some(function (other) {
            return Math.abs(point.x + nudge.x - other.x) < 84 && Math.abs(point.y + nudge.y - other.y) < 34;
          });
          if (!hit) break;
          nudge.y -= 36;
          nudge.x += guard % 2 === 0 ? 28 : -28;
          guard += 1;
        }
        markerNudge[id] = nudge;
        placed.push({ x: point.x + nudge.x, y: point.y + nudge.y });
        var facility = facilities.filter(function (item) { return item.id === id; })[0];
        if (facility) markers[id].setIcon(markerIcon(facility, id === activeId, nudge));
      });
    }

    function setActive(id, opts) {
      opts = opts || {};
      activeId = id;
      cards.forEach(function (card) {
        card.classList.toggle("is-active", card.getAttribute("data-id") === id);
      });
      Object.keys(markers).forEach(function (key) {
        var facility = facilities.filter(function (item) { return item.id === key; })[0];
        if (!facility) return;
        markers[key].setIcon(markerIcon(facility, key === id, markerNudge[key]));
        markers[key].setZIndexOffset(key === id ? 800 : 0);
      });
      if (opts.pan && markers[id]) map.panTo(markers[id].getLatLng());
      if (opts.openPopup && markers[id]) markers[id].openPopup();
    }

    function fitVisible(list) {
      if (!list.length) {
        map.setView([39.52, -77.94], 11);
        return;
      }
      if (list.length === 1) {
        map.setView([list[0].lat, list[0].lng], 14);
        return;
      }
      var bounds = L.latLngBounds(list.map(function (item) { return [item.lat, item.lng]; }));
      map.fitBounds(bounds, { padding: [56, 56], maxZoom: 13, animate: false });
      spreadMarkers();
    }

    function renderCards(list) {
      var ids = list.map(function (item) { return item.id; });
      cards.forEach(function (card) {
        var show = ids.indexOf(card.getAttribute("data-id")) !== -1;
        card.hidden = !show;
      });
    }

    function renderMarkers(list) {
      Object.keys(markers).forEach(function (id) {
        map.removeLayer(markers[id]);
      });
      markers = {};
      list.forEach(function (facility) {
        var marker = L.marker([facility.lat, facility.lng], {
          icon: markerIcon(facility, facility.id === activeId, { x: 0, y: 0 }),
          title: facility.name,
          riseOnHover: true
        }).addTo(map);
        marker.bindPopup(popupHtml(facility), { closeButton: true, maxWidth: 260 });
        marker.on("mouseover", function () {
          setActive(facility.id);
        });
        marker.on("click", function () {
          setActive(facility.id, { openPopup: true });
        });
        markers[facility.id] = marker;
      });
      spreadMarkers();
    }

    function applyFilters(fit) {
      var list = visibleFacilities();
      renderCards(list);
      renderMarkers(list);
      if (fit !== false) fitVisible(list);
    }

    function setFilter(next) {
      filter = next;
      root.querySelectorAll("[data-filter]").forEach(function (btn) {
        var on = btn.getAttribute("data-filter") === filter;
        btn.classList.toggle("is-active", on);
        btn.setAttribute("aria-pressed", on ? "true" : "false");
      });
      applyFilters(true);
    }

    root.querySelectorAll("[data-filter]").forEach(function (btn) {
      btn.addEventListener("click", function () {
        setFilter(btn.getAttribute("data-filter"));
      });
    });

    var resetBtn = root.querySelector("[data-map-reset]");
    if (resetBtn) {
      resetBtn.addEventListener("click", function () {
        activeId = null;
        setFilter("all");
        cards.forEach(function (card) { card.classList.remove("is-active"); });
        map.closePopup();
      });
    }

    cards.forEach(function (card) {
      card.addEventListener("mouseenter", function () {
        if (card.hidden) return;
        setActive(card.getAttribute("data-id"), { pan: true });
      });
      card.addEventListener("click", function (event) {
        if (event.target.closest("a")) return;
        if (card.hidden) return;
        setActive(card.getAttribute("data-id"), { pan: true, openPopup: true });
      });
    });

    map.on("zoomend", spreadMarkers);
    applyFilters(true);
    setTimeout(function () {
      map.invalidateSize();
      fitVisible(visibleFacilities());
    }, 80);
  }

  function initFacilityMap(el) {
    var lat = Number(el.getAttribute("data-lat"));
    var lng = Number(el.getAttribute("data-lng"));
    var name = el.getAttribute("data-name") || "Facility";
    var price = el.getAttribute("data-price") || "";
    var amount = Number(price);
    var pinPrice = amount % 1 === 0 ? String(Math.round(amount)) : amount.toFixed(2);
    var map = L.map(el, { scrollWheelZoom: false }).setView([lat, lng], 15);
    addTiles(map);
    L.control.attribution({ prefix: false }).addTo(map);
    var icon = L.divIcon({
      className: "price-pin",
      html: '<span class="price-marker is-active">$' + pinPrice + "/mo</span>",
      iconSize: [72, 28],
      iconAnchor: [36, 28]
    });
    L.marker([lat, lng], { icon: icon, title: name }).addTo(map).bindPopup(name);
    setTimeout(function () { map.invalidateSize(); }, 80);
  }

  document.querySelectorAll(".locations-map").forEach(initLocationsMap);
  document.querySelectorAll(".facility-map").forEach(initFacilityMap);
})();
