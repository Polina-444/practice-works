document.addEventListener("DOMContentLoaded", function () {
  const modal = document.getElementById("projectModal");
  if (modal) {
    modal.addEventListener("show.bs.modal", function (event) {
      const button = event.relatedTarget;
      if (!button) return;
      document.getElementById("projectModalLabel").textContent = button.dataset.title || "Описание проекта";
      document.getElementById("modalTask").textContent = button.dataset.task || "";
      document.getElementById("modalTools").textContent = button.dataset.tools || "";
    });
  }

  const form = document.getElementById("contactForm");
  const alertBox = document.getElementById("formAlert");
  if (form && alertBox) {
    form.addEventListener("submit", function (event) {
      event.preventDefault();
      alertBox.classList.add("d-none");
      if (!form.checkValidity()) {
        form.classList.add("was-validated");
        return;
      }
      form.reset();
      form.classList.remove("was-validated");
      alertBox.classList.remove("d-none");
      window.setTimeout(function () { alertBox.classList.add("d-none"); }, 6000);
    });
  }
});