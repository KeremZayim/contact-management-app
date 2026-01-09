const { ipcRenderer, shell } = require("electron");
const Papa = require("papaparse");

let contacts = [];
let filteredContacts = [];
let selectedContactIds = new Set();
let currentView = "grid";
let singleDeleteId = null;

window.addEventListener("DOMContentLoaded", async () => {
  await loadContacts();
  setupEventListeners();
  setupInputControls();
});

function setupEventListeners() {
  document
    .getElementById("addContactBtn")
    .addEventListener("click", openAddModal);
  document.getElementById("importBtn").addEventListener("click", importFile);
  document
    .getElementById("exportBtn")
    .addEventListener("click", openExportModal);
  document
    .getElementById("refreshBtn")
    .addEventListener("click", () => loadContacts());
  document
    .getElementById("searchInput")
    .addEventListener("input", handleSearch);
  document.getElementById("sortSelect").addEventListener("change", handleSort);

  document
    .getElementById("listViewBtn")
    .addEventListener("click", () => switchView("list"));
  document
    .getElementById("tableViewBtn")
    .addEventListener("click", () => switchView("grid"));

  document
    .getElementById("themeToggleBtn")
    .addEventListener("click", toggleTheme);
  document
    .getElementById("dataPathBtn")
    .addEventListener("click", showDataPath);

  document
    .getElementById("deleteSelectedBtn")
    .addEventListener("click", () => openDeleteModal(false));
  document
    .getElementById("deleteSingleBtn")
    .addEventListener("click", () => openDeleteModal(true));
  document
    .getElementById("confirmDeleteBtn")
    .addEventListener("click", processDelete);

  document
    .getElementById("selectAllBtn")
    .addEventListener("click", toggleSelectAll);
  document
    .getElementById("clearSelectionBtn")
    .addEventListener("click", clearSelection);
  document
    .getElementById("contactForm")
    .addEventListener("submit", handleContactSubmit);
  document
    .getElementById("exportForm")
    .addEventListener("submit", handleExportSubmit);
  document.getElementById('githubLink').addEventListener('click', (e) => {
    e.preventDefault();
    shell.openExternal('https://github.com/KeremZayim');});

  window.onclick = function (event) {
    if (event.target.classList.contains("modal")) {
      closeContactModal();
      closeExportModal();
      closeDeleteModal();
    }
  };
}

function setupInputControls() {
  const phoneInput = document.getElementById("formPhone");
  phoneInput.addEventListener("input", function () {
    this.value = this.value.replace(/[^\d+]/g, "");
    if (this.value.indexOf("+") > 0) {
      this.value = this.value.replace(/\+/g, "");
    }
  });
}

function showNotification(message, type = "info") {
  const container = document.getElementById("notification-container");
  const toast = document.createElement("div");
  toast.className = `notification-toast ${type}`;
  toast.textContent = message;
  container.appendChild(toast);
  setTimeout(() => {
    toast.style.animation = "slideOutRight 0.5s ease forwards";
    setTimeout(() => toast.remove(), 500);
  }, 3000);
}

function openDeleteModal(isSingle = false) {
  if (isSingle) {
    singleDeleteId = document.getElementById("formContactId").value;
    document.getElementById("deleteConfirmText").textContent =
      "Bu kişiyi rehberden silmek istediğinizden emin misiniz?";
  } else {
    singleDeleteId = null;
    const count = selectedContactIds.size;
    if (count === 0) return;
    document.getElementById(
      "deleteConfirmText"
    ).textContent = `${count} adet kişiyi silmek istediğinizden emin misiniz?`;
  }
  document.getElementById("deleteConfirmModal").classList.add("show");
}

function closeDeleteModal() {
  document.getElementById("deleteConfirmModal").classList.remove("show");
}

async function processDelete() {
  if (singleDeleteId) {
    contacts = contacts.filter((c) => c.id != singleDeleteId);
    closeContactModal();
  } else {
    contacts = contacts.filter((c) => !selectedContactIds.has(c.id));
    selectedContactIds.clear();
  }
  await ipcRenderer.invoke("save-contacts", contacts);
  closeDeleteModal();
  await loadContacts();
  showNotification("Kayıt silindi.", "success");
}

function openAddModal() {
  document.getElementById("modalTitle").textContent = "Yeni Kişi Oluştur";
  document.getElementById("formContactId").value = "";
  document
    .getElementById("deleteSingleBtn")
    .style.setProperty("display", "none", "important");
  document.getElementById("contactForm").reset();
  document.getElementById("contactModal").classList.add("show");
}

window.editContact = function (id) {
  const contact = contacts.find((c) => c.id === id);
  if (!contact) return;
  document.getElementById("modalTitle").textContent = "Kişi Düzenle";
  document.getElementById("formContactId").value = contact.id;
  document.getElementById("formName").value = contact.name || "";
  document.getElementById("formPhone").value = contact.phone || "";
  document.getElementById("formEmail").value = contact.email || "";
  document.getElementById("formCompany").value = contact.company || "";
  document.getElementById("formNotes").value = contact.notes || "";
  document
    .getElementById("deleteSingleBtn")
    .style.setProperty("display", "flex", "important");
  document.getElementById("contactModal").classList.add("show");
};

function closeContactModal() {
  document.getElementById("contactModal").classList.remove("show");
}

async function handleContactSubmit(e) {
  e.preventDefault();
  const id = document.getElementById("formContactId").value;
  const newContact = {
    name: document.getElementById("formName").value.trim(),
    phone: document.getElementById("formPhone").value.trim(),
    email: document.getElementById("formEmail").value.trim(),
    company: document.getElementById("formCompany").value.trim(),
    notes: document.getElementById("formNotes").value.trim(),
  };

  if (id) {
    const index = contacts.findIndex((c) => c.id == id);
    if (index !== -1) contacts[index] = { ...contacts[index], ...newContact };
    showNotification("Kişi güncellendi.", "success");
  } else {
    newContact.id = Date.now();
    contacts.push(newContact);
    showNotification("Yeni kişi eklendi.", "success");
  }

  await ipcRenderer.invoke("save-contacts", contacts);
  closeContactModal();
  await loadContacts();
}

function openExportModal() {
  const now = new Date();
  const dateStr = `${now.getFullYear()}-${(now.getMonth() + 1)
    .toString()
    .padStart(2, "0")}-${now.getDate().toString().padStart(2, "0")}`;
  document.getElementById("exportFileName").value = `contacts-${dateStr}`;
  document.getElementById("exportModal").classList.add("show");
}

function closeExportModal() {
  document.getElementById("exportModal").classList.remove("show");
}

async function handleExportSubmit(e) {
  e.preventDefault();
  const fileName =
    document.getElementById("exportFileName").value || "contacts";
  const format = document.getElementById("exportFormat").value;
  const dataToExport =
    selectedContactIds.size > 0
      ? contacts.filter((c) => selectedContactIds.has(c.id))
      : contacts;
  const content =
    format === "csv"
      ? Papa.unparse(dataToExport)
      : JSON.stringify(dataToExport, null, 2);
  const result = await ipcRenderer.invoke("export-file", {
    content: content,
    defaultPath: `${fileName}.${format}`,
  });
  if (result.success) {
    closeExportModal();
    showNotification("Başarıyla aktarıldı.", "success");
  }
}

async function loadContacts() {
  try {
    contacts = await ipcRenderer.invoke("load-contacts");
    filteredContacts = [...contacts];
    applySorting();
    renderContacts();
    updateContactCount();
    updateSelectionUI();
  } catch (error) {
    console.error("Yükleme hatası:", error);
  }
}

function switchView(view) {
  currentView = view;
  const contactsList = document.getElementById("contactsList");
  document
    .getElementById("listViewBtn")
    .classList.toggle("active", view === "list");
  document
    .getElementById("tableViewBtn")
    .classList.toggle("active", view === "grid");
  contactsList.className =
    view === "list" ? "contacts-grid table-view" : "contacts-grid";
  renderContacts();
}

function renderContacts() {
  const contactsList = document.getElementById("contactsList");
  const emptyState = document.getElementById("emptyState");
  if (filteredContacts.length === 0) {
    contactsList.innerHTML = "";
    emptyState.classList.add("show");
    return;
  }
  emptyState.classList.remove("show");
  contactsList.classList.toggle("has-selection", selectedContactIds.size > 0);

  contactsList.innerHTML = filteredContacts
    .map((contact) => {
      const initials = getInitials(contact.name);
      const isSelected = selectedContactIds.has(contact.id);
      const cleanPhone = (contact.phone || "").replace(/\D/g, "");
      const waLink = cleanPhone ? `https://wa.me/${cleanPhone}` : null;

      return `
            <div class="contact-card ${
              isSelected ? "selected" : ""
            }" onclick="handleCardClick(${contact.id}, event)">
                <input type="checkbox" class="contact-checkbox" ${
                  isSelected ? "checked" : ""
                } 
                       onchange="toggleContactSelection(${
                         contact.id
                       }, this.checked)" onclick="event.stopPropagation()">
                <div class="contact-avatar">${initials}</div>
                <div class="contact-info-main">
                    <h3 class="card-name">${escapeHtml(contact.name)}</h3>
                    <p class="card-title-text">${escapeHtml(
                      contact.company || "Kişi"
                    )}</p>
                </div>
                <div class="card-details">
                    <div class="detail-item"><span>${
                      currentView === "grid" ? "📞 " : ""
                    }${escapeHtml(contact.phone || "-")}</span></div>
                </div>
                <div class="card-actions">
                    <button class="edit-hover-btn" onclick="window.editContact(${
                      contact.id
                    }); event.stopPropagation();" title="Düzenle">✎</button>
                    ${
                      waLink
                        ? `<button class="btn-card-secondary" onclick="shell.openExternal('${waLink}'); event.stopPropagation();">Mesaj</button>`
                        : `<button class="btn-card-secondary" disabled style="opacity:0.3;">Mesaj</button>`
                    }
                </div>
            </div>
        `;
    })
    .join("");
}

function updateSelectionUI() {
  const bar = document.getElementById("selectionBar");
  if (selectedContactIds.size > 0) {
    bar.style.display = "flex";
    document.getElementById(
      "selectionInfo"
    ).textContent = `${selectedContactIds.size} kişi seçildi`;
  } else {
    bar.style.display = "none";
  }
}

function handleCardClick(id, event) {
  if (event.target.tagName !== "BUTTON" && event.target.tagName !== "INPUT")
    toggleContactSelection(id, !selectedContactIds.has(id));
}

function toggleContactSelection(id, isChecked) {
  if (isChecked) selectedContactIds.add(id);
  else selectedContactIds.delete(id);
  updateSelectionUI();
  renderContacts();
}

function handleSearch(e) {
  const term = e.target.value.toLowerCase();
  filteredContacts = contacts.filter(
    (c) =>
      (c.name || "").toLowerCase().includes(term) ||
      (c.phone || "").toLowerCase().includes(term)
  );
  applySorting();
  renderContacts();
  updateContactCount();
}

function handleSort() {
  applySorting();
  renderContacts();
}

function applySorting() {
  const val = document.getElementById("sortSelect").value;
  if (val === "name-asc")
    filteredContacts.sort((a, b) => a.name.localeCompare(b.name, "tr"));
  else if (val === "name-desc")
    filteredContacts.sort((a, b) => b.name.localeCompare(a.name, "tr"));
  else if (val === "phone-asc")
    filteredContacts.sort((a, b) =>
      (a.phone || "").localeCompare(b.phone || "")
    );
  else if (val === "phone-desc")
    filteredContacts.sort((a, b) =>
      (b.phone || "").localeCompare(a.phone || "")
    );
}

function toggleTheme() {
  document.body.classList.toggle("dark-mode");
}
function getInitials(name) {
  if (!name) return "??";
  const p = name.trim().split(" ");
  return (p[0][0] + (p[p.length - 1] !== p[0] ? p[p.length - 1][0] : ""))
    .toUpperCase()
    .substring(0, 2);
}
function escapeHtml(t) {
  const d = document.createElement("div");
  d.textContent = t || "";
  return d.innerHTML;
}
function updateContactCount() {
  document.getElementById(
    "contactCount"
  ).textContent = `${filteredContacts.length} kişi`;
}
function clearSelection() {
  selectedContactIds.clear();
  updateSelectionUI();
  renderContacts();
}
function toggleSelectAll() {
  filteredContacts.forEach((c) => selectedContactIds.add(c.id));
  updateSelectionUI();
  renderContacts();
}
async function importFile() {
  const res = await ipcRenderer.invoke("import-file");
  if (res && res.success) loadContacts();
}
async function showDataPath() {
  await ipcRenderer.invoke("open-data-folder");
}
