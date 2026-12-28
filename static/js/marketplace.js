(function () {
  var dataEl = document.getElementById("facility-data");
  var mapEl = document.getElementById("market-map");
  if (!dataEl || !mapEl || typeof L === "undefined") return;

  var raw = (dataEl.textContent || "").trim();
  var facilities = JSON.parse(raw);
  if (typeof facilities === "string") facilities = JSON.parse(facilities);
  var cards = Array.prototype.slice.call(document.querySelectorAll(".facility-card"));
  var category = "all";
  var area = "all";
  var size = "any";
  var sort = "price";
  var activeId = null;
  var map;
  var markers = {};
  var tileLayer;
  var fallbackTried = false;

  function money(value) {
    return Number(value).toFixed(2);
  }

  function minPrice(facility, sizeFilter) {
    var prices = facility.units
      .filter(function (unit) {
        return sizeFilter === "any" || unit.bucket === sizeFilter;
      })
      .map(function (unit) {
        return Number(unit.price);
      });
    if (!prices.length) return null;
    return Math.min.apply(null, prices);
  }

  function matches(facility) {
    if (area !== "all" && facility.area !== area) return false;
    if (category === "self" && !facility.selfStorage) return false;
    if (category === "rv" && !facility.rvBoat) return false;
    if (category === "driveup" && !facility.driveUp) return false;
    if (size !== "any" && minPrice(facility, size) === null) return false;
    return true;
  }

  function visibleFacilities() {
    var list = facilities.filter(matches);
    list.sort(function (a, b) {
      if (sort === "name") return a.name.localeCompare(b.name);
      var pa = minPrice(a, size);
      var pb = minPrice(b, size);
      if (pa !== pb) return pa - pb;
      return a.name.localeCompare(b.name);
    });
    return list;
  }

  function directionsUrl(facility) {
    var dest = encodeURIComponent(
      facility.street + ", " + facility.city + ", " + facility.region + " " + facility.postal
    );
    return "https://www.google.com/maps/dir/?api=1&destination=" + dest;
  }

  function popupHtml(facility) {
    var price = minPrice(facility, size);
    return (
      '<div class="map-popup">' +
      '<img src="/images/' + facility.image + '.jpg" alt="' + facility.imageAlt.replace(/"/g, "") + '">' +
      '<div class="map-popup-body">' +
      "<h3>" + facility.name + "</h3>" +
      "<p>" + facility.street + ", " + facility.city + ", " + facility.region + " " + facility.postal + "</p>" +
      "<p><strong>From $" + money(price) + "/mo</strong></p>" +
      '<p><a href="' + facility.url + '">View Units</a></p>' +
      "</div></div>"
    );
  }

  var markerNudge = {};

  function markerIcon(facility, isActive) {
    var price = minPrice(facility, size);
    var cls = "price-marker" + (isActive ? " is-active" : "");
    var nudge = markerNudge[facility.id] || { x: 0, y: 0 };
    return L.divIcon({
      className: "price-pin",
      html: '<span class="' + cls + '" style="transform:translate(' + nudge.x + "px," + nudge.y + 'px)">From $' + money(price) + "/mo</span>",
      iconSize: [124, 30],
      iconAnchor: [62, 30],
      popupAnchor: [0, -28]
    });
  }

  function spreadMarkers() {
    if (!map) return;
    markerNudge = {};
    var placed = [];
    Object.keys(markers).forEach(function (id) {
      var point = map.latLngToContainerPoint(markers[id].getLatLng());
      var nudge = { x: 0, y: 0 };
      var guard = 0;
      while (guard < 8) {
        var hit = placed.some(function (other) {
          return Math.abs(point.x + nudge.x - other.x) < 118 && Math.abs(point.y + nudge.y - other.y) < 32;
        });
        if (!hit) break;
        nudge.y -= 34;
        nudge.x += 10;
        guard += 1;
      }
      markerNudge[id] = nudge;
      placed.push({ x: point.x + nudge.x, y: point.y + nudge.y });
      var facility = facilities.filter(function (item) { return item.id === id; })[0];
      markers[id].setIcon(markerIcon(facility, id === activeId));
    });
  }

  function setActive(id, opts) {
    opts = opts || {};
    activeId = id;
    cards.forEach(function (card) {
      card.classList.toggle("is-active", card.getAttribute("data-id") === id);
    });
    Object.keys(markers).forEach(function (key) {
      var marker = markers[key];
      var facility = facilities.filter(function (item) { return item.id === key; })[0];
      if (!facility || !matches(facility)) return;
      marker.setIcon(markerIcon(facility, key === id));
      marker.setZIndexOffset(key === id ? 800 : 0);
    });
    if (opts.scrollCard) {
      var card = document.getElementById("card-" + id);
      if (card) card.scrollIntoView({ block: "nearest" });
    }
    if (opts.pan && markers[id] && map) {
      map.panTo(markers[id].getLatLng());
    }
    if (opts.openPopup && markers[id]) {
      markers[id].openPopup();
    }
  }

  function fitVisible(list) {
    if (!map) return;
    if (!list.length) {
      map.setView([39.52, -77.94], 11);
      return;
    }
    if (list.length === 1) {
      map.setView([list[0].lat, list[0].lng], 14);
      return;
    }
    var bounds = L.latLngBounds(list.map(function (item) { return [item.lat, item.lng]; }));
    map.fitBounds(bounds, { padding: [52, 52], maxZoom: 13 });
    setTimeout(spreadMarkers, 0);
  }

  function renderCards(list) {
    var listEl = document.getElementById("facility-list");
    var empty = document.getElementById("empty-state");
    var ids = list.map(function (item) { return item.id; });
    cards.forEach(function (card) {
      var id = card.getAttribute("data-id");
      var show = ids.indexOf(id) !== -1;
      card.hidden = !show;
      var rows = card.querySelectorAll("[data-units] li");
      Array.prototype.forEach.call(rows, function (row) {
        row.hidden = !(size === "any" || row.getAttribute("data-bucket") === size);
      });
      var priceEl = card.querySelector(".price-from");
      var facility = facilities.filter(function (item) { return item.id === id; })[0];
      if (priceEl && facility) {
        var price = minPrice(facility, size);
        if (price !== null) priceEl.textContent = "From $" + money(price) + "/mo";
      }
    });
    list.forEach(function (facility) {
      var card = document.getElementById("card-" + facility.id);
      if (card) listEl.appendChild(card);
    });
    if (empty) {
      empty.hidden = list.length !== 0;
      listEl.appendChild(empty);
    }
    var count = document.getElementById("result-count");
    if (count) {
      count.textContent = list.length === 1 ? "1 facility" : list.length + " facilities";
    }
  }

  function renderMarkers(list) {
    Object.keys(markers).forEach(function (id) {
      map.removeLayer(markers[id]);
    });
    markers = {};
    list.forEach(function (facility) {
      var marker = L.marker([facility.lat, facility.lng], {
        icon: markerIcon(facility, facility.id === activeId),
        title: facility.name,
        riseOnHover: true
      }).addTo(map);
      marker.bindPopup(popupHtml(facility), { closeButton: true, maxWidth: 260 });
      marker.on("click", function () {
        setActive(facility.id, { scrollCard: true, openPopup: true });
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

  function addTiles() {
    tileLayer = L.tileLayer("https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png", {
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> &copy; <a href="https://carto.com/attributions">CARTO</a>',
      subdomains: "abcd",
      maxZoom: 20
    });
    tileLayer.on("tileerror", function () {
      if (fallbackTried) return;
      fallbackTried = true;
      map.removeLayer(tileLayer);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
        maxZoom: 19
      }).addTo(map);
    });
    tileLayer.addTo(map);
  }

  function setViewMode(mode) {
    var split = document.getElementById("split-market");
    var listBtn = document.getElementById("view-list");
    var mapBtn = document.getElementById("view-map");
    split.classList.toggle("is-list", mode === "list");
    split.classList.toggle("is-map", mode === "map");
    listBtn.classList.toggle("is-active", mode === "list");
    mapBtn.classList.toggle("is-active", mode === "map");
    listBtn.setAttribute("aria-pressed", mode === "list" ? "true" : "false");
    mapBtn.setAttribute("aria-pressed", mode === "map" ? "true" : "false");
    if (mode === "map" && map) {
      mapEl.scrollIntoView({ block: "start" });
      setTimeout(function () {
        map.invalidateSize();
        fitVisible(visibleFacilities());
      }, 50);
    }
  }

  map = L.map(mapEl, { scrollWheelZoom: true, zoomControl: true }).setView([39.52, -77.94], 11);
  addTiles();
  L.control.attribution({ prefix: false }).addTo(map);
  map.on("zoomend", spreadMarkers);

  document.querySelectorAll("[data-category]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      category = btn.getAttribute("data-category");
      document.querySelectorAll("[data-category]").forEach(function (other) {
        var on = other === btn;
        other.classList.toggle("is-active", on);
        other.setAttribute("aria-pressed", on ? "true" : "false");
      });
      applyFilters(true);
    });
  });

  document.getElementById("filter-area").addEventListener("change", function (event) {
    area = event.target.value;
    applyFilters(true);
  });
  document.getElementById("filter-size").addEventListener("change", function (event) {
    size = event.target.value;
    applyFilters(true);
  });
  document.getElementById("filter-sort").addEventListener("change", function (event) {
    sort = event.target.value;
    applyFilters(false);
  });
  document.getElementById("reset-map").addEventListener("click", function () {
    category = "all";
    area = "all";
    size = "any";
    sort = "price";
    document.getElementById("filter-area").value = "all";
    document.getElementById("filter-size").value = "any";
    document.getElementById("filter-sort").value = "price";
    document.querySelectorAll("[data-category]").forEach(function (btn) {
      var on = btn.getAttribute("data-category") === "all";
      btn.classList.toggle("is-active", on);
      btn.setAttribute("aria-pressed", on ? "true" : "false");
    });
    applyFilters(true);
  });
  document.getElementById("view-list").addEventListener("click", function () { setViewMode("list"); });
  document.getElementById("view-map").addEventListener("click", function () { setViewMode("map"); });

  document.querySelectorAll("[data-size-filter]").forEach(function (btn) {
    btn.addEventListener("click", function () {
      size = btn.getAttribute("data-size-filter");
      document.getElementById("filter-size").value = size;
      if (size === "rv") {
        category = "rv";
        document.querySelectorAll("[data-category]").forEach(function (tab) {
          var on = tab.getAttribute("data-category") === "rv";
          tab.classList.toggle("is-active", on);
          tab.setAttribute("aria-pressed", on ? "true" : "false");
        });
      }
      applyFilters(true);
      document.getElementById("locations").scrollIntoView();
    });
  });

  cards.forEach(function (card) {
    card.addEventListener("mouseenter", function () {
      setActive(card.getAttribute("data-id"), { pan: true });
    });
    card.addEventListener("click", function (event) {
      if (event.target.closest("a")) return;
      setActive(card.getAttribute("data-id"), { pan: true, openPopup: true });
    });
  });

  applyFilters(true);
  window.RPIMarketplace = { map: map, applyFilters: applyFilters };
})();
