document.addEventListener("DOMContentLoaded", function () {
  document.querySelectorAll(".logic-link").forEach(link => {
      link.addEventListener("click", function (event) {
          event.preventDefault();
          window.open(this.getAttribute("data-page"), "_blank");
      });
  });
});
