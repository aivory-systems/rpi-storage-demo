(function () {
  function encode(value) {
    return encodeURIComponent(value || "");
  }
  document.querySelectorAll("form[data-mailto]").forEach(function (form) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      var to = form.getAttribute("data-mailto");
      var subject = form.getAttribute("data-subject") || "Website inquiry";
      var lines = [];
      Array.prototype.forEach.call(form.elements, function (el) {
        if (!el.name || el.type === "submit" || el.name === "company") return;
        if ((el.type === "checkbox" || el.type === "radio") && !el.checked) return;
        var label = el.getAttribute("data-label") || el.name;
        lines.push(label + ": " + el.value);
      });
      window.location.href = "mailto:" + to + "?subject=" + encode(subject) + "&body=" + encode(lines.join("\n"));
    });
  });
})();
