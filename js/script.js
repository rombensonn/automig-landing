(function () {
  var form = document.getElementById("bookingForm");
  var status = document.getElementById("formStatus");

  if (!form) {
    return;
  }

  var fields = {
    name: document.getElementById("name"),
    phone: document.getElementById("phone"),
    service: document.getElementById("service"),
    consent: document.getElementById("consent")
  };

  var errors = {
    name: document.getElementById("nameError"),
    phone: document.getElementById("phoneError"),
    service: document.getElementById("serviceError"),
    consent: document.getElementById("consentError")
  };

  var allowedServices = [
    "Ремонт ДВС",
    "Техническое обслуживание",
    "Замена масла АКПП",
    "Замена масла в Двигателе",
    "Компьютерная диагностика",
    "Диагностика авто",
    "Другое из карточки АвтоМиг"
  ];

  function canUseDesktopMotion() {
    return window.matchMedia("(min-width: 721px) and (hover: hover) and (pointer: fine)").matches &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  }

  function setError(fieldName, message) {
    var field = fields[fieldName];
    var error = errors[fieldName];

    if (error) {
      error.textContent = message || "";
    }

    if (fieldName === "consent") {
      var consentBox = document.querySelector(".consent");
      if (consentBox) {
        consentBox.classList.toggle("is-invalid", Boolean(message));
      }
      return;
    }

    if (field) {
      if (message) {
        field.setAttribute("aria-invalid", "true");
        field.setAttribute("aria-describedby", fieldName + "Error");
      } else {
        field.removeAttribute("aria-invalid");
        field.removeAttribute("aria-describedby");
      }
    }
  }

  function setStatus(message, type) {
    status.textContent = message || "";
    status.classList.remove("is-success", "is-error");

    if (type) {
      status.classList.add("is-" + type);
    }
  }

  function validateName() {
    var value = fields.name.value.trim();

    if (value.length < 2) {
      setError("name", "Укажите имя, чтобы по заявке было понятно, к кому обратиться.");
      return false;
    }

    setError("name", "");
    return true;
  }

  function validatePhone() {
    var value = fields.phone.value.trim();
    var digits = value.replace(/\D/g, "");

    if (digits.length < 10) {
      setError("phone", "Укажите телефон с кодом города или оператора.");
      return false;
    }

    setError("phone", "");
    return true;
  }

  function validateService() {
    var value = fields.service.value;

    if (allowedServices.indexOf(value) === -1) {
      setError("service", "Выберите услугу из списка.");
      return false;
    }

    setError("service", "");
    return true;
  }

  function validateConsent() {
    if (!fields.consent.checked) {
      setError("consent", "Подтвердите согласие, иначе заявку нельзя отправить.");
      return false;
    }

    setError("consent", "");
    return true;
  }

  function validateForm() {
    var results = [
      validateName(),
      validatePhone(),
      validateService(),
      validateConsent()
    ];

    return results.every(Boolean);
  }

  function focusFirstInvalid() {
    var invalid = form.querySelector('[aria-invalid="true"]');

    if (invalid) {
      invalid.focus();
      return;
    }

    if (!fields.consent.checked) {
      fields.consent.focus();
    }
  }

  function saveLocalDemoLead(formData) {
    var lead = {
      created_at: new Date().toISOString(),
      name: formData.get("name"),
      phone: formData.get("phone"),
      service: formData.get("service"),
      message: formData.get("message"),
      preferred_time: formData.get("preferred_time")
    };

    try {
      localStorage.setItem("automig_last_lead", JSON.stringify(lead));
    } catch (error) {
      return false;
    }

    return true;
  }

  function setSubmitting(isSubmitting) {
    var submitButton = form.querySelector('button[type="submit"]');

    if (!submitButton) {
      return;
    }

    submitButton.disabled = isSubmitting;
    submitButton.textContent = isSubmitting ? "Отправляем..." : "Отправить заявку";
  }

  Object.keys(fields).forEach(function (fieldName) {
    var field = fields[fieldName];

    if (!field) {
      return;
    }

    var eventName = fieldName === "consent" || fieldName === "service" ? "change" : "blur";
    field.addEventListener(eventName, function () {
      if (fieldName === "name") {
        validateName();
      }

      if (fieldName === "phone") {
        validatePhone();
      }

      if (fieldName === "service") {
        validateService();
      }

      if (fieldName === "consent") {
        validateConsent();
      }
    });
  });

  document.querySelectorAll('a[href^="#"]').forEach(function (link) {
    link.addEventListener("click", function (event) {
      var targetId = link.getAttribute("href");

      if (!targetId || targetId === "#") {
        return;
      }

      var target = document.querySelector(targetId);

      if (!target) {
        return;
      }

      event.preventDefault();
      target.scrollIntoView({
        behavior: canUseDesktopMotion() ? "smooth" : "auto",
        block: "start"
      });

      if (!target.hasAttribute("tabindex")) {
        target.setAttribute("tabindex", "-1");
      }

      target.focus({ preventScroll: true });
    });
  });

  function initDesktopMotion() {
    if (!canUseDesktopMotion()) {
      return;
    }

    document.body.classList.add("motion-ready");

    document.querySelectorAll("[data-tilt]").forEach(function (card) {
      card.addEventListener("pointermove", function (event) {
        var rect = card.getBoundingClientRect();
        var x = (event.clientX - rect.left) / rect.width - 0.5;
        var y = (event.clientY - rect.top) / rect.height - 0.5;

        card.style.transform = "perspective(900px) rotateX(" + (-y * 4).toFixed(2) + "deg) rotateY(" + (x * 5).toFixed(2) + "deg) translateY(-2px)";
      });

      card.addEventListener("pointerleave", function () {
        card.style.transform = "";
      });
    });
  }

  initDesktopMotion();

  form.addEventListener("submit", function (event) {
    event.preventDefault();
    setStatus("", "");

    if (!validateForm()) {
      setStatus("Проверьте поля, отмеченные сообщением об ошибке.", "error");
      focusFirstInvalid();
      return;
    }

    var formData = new FormData(form);

    if (window.location.protocol === "file:") {
      saveLocalDemoLead(formData);
      form.reset();
      setStatus("Форма заполнена корректно. После размещения на PHP-хостинге заявка будет обработана через form.php.", "success");
      return;
    }

    setSubmitting(true);

    fetch(form.action, {
      method: "POST",
      body: formData,
      headers: {
        "Accept": "application/json"
      }
    })
      .then(function (response) {
        var contentType = response.headers.get("content-type") || "";
        var isLocalPreview = window.location.hostname === "localhost" ||
          window.location.hostname === "127.0.0.1" ||
          window.location.hostname === "::1" ||
          window.location.hostname.indexOf("github.io") !== -1;

        if (contentType.indexOf("application/json") === -1) {
          if (isLocalPreview) {
            saveLocalDemoLead(formData);
            return {
              ok: true,
              message: "Форма заполнена корректно. На PHP-хостинге обработчик form.php сохранит заявку."
            };
          }

          throw new Error("Сервер не вернул ответ формы в JSON-формате.");
        }

        return response.json().then(function (data) {
          if (!response.ok || !data.ok) {
            throw new Error(data.message || "Не получилось отправить заявку.");
          }

          return data;
        });
      })
      .then(function (data) {
        form.reset();
        setStatus(data.message || "Заявка отправлена.", "success");
      })
      .catch(function (error) {
        setStatus(error.message + " Можно позвонить: +7 (920) 531-98-60.", "error");
      })
      .finally(function () {
        setSubmitting(false);
      });
  });
})();
