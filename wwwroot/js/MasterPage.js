/**
 * MasterPage.js  – Refactored (Bootstrap 5, no jqxWidgets)
 * Logic preserved: mobile menu, login-as modal, employee grid search.
 */

let employeeData = [];
let filteredData = [];
let dtLoginAs = null;

$(document).ready(function () {

  // ── Mobile sidebar toggle ──────────────────────────────────
  $('#mobileMenuToggle').on('click', openMobileMenu);
  $('#mobileNavClose, #mobileNavOverlay').on('click', closeMobileMenu);

  // Mobile sub-menu accordion
  document.querySelectorAll('.mobile-submenu-toggle').forEach(function (toggle) {
    toggle.addEventListener('click', function () {
      this.classList.toggle('active');
      const sub = this.nextElementSibling;
      if (sub) sub.classList.toggle('active');
    });
  });

  // ── Login-As modal ─────────────────────────────────────────
  $('#btnLoginAs, #mobileLoginBtn').on('click', openLoginModal);
  $('#modalClose').on('click', closeLoginModal);
  $('#modalOverlay').on('click', function (e) {
    if (e.target === this) closeLoginModal();
  });

  // Live search inside login-as modal
  $('#searchInput').on('input', function () {
    filterEmployees($(this).val().toLowerCase());
  });

  // ── Keyboard shortcuts ─────────────────────────────────────
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') {
      closeLoginModal();
      closeMobileMenu();
    }
  });

  // ── Responsive: close sidebar on resize ───────────────────
  window.addEventListener('resize', function () {
    if (window.innerWidth > 991) closeMobileMenu();
  });
});

// ── Mobile menu ───────────────────────────────────────────────
function openMobileMenu() {
  document.getElementById('mobileNavSidebar').classList.add('open');
  document.getElementById('mobileNavOverlay').classList.add('active');
  document.body.style.overflow = 'hidden';
}

function closeMobileMenu() {
  const sb = document.getElementById('mobileNavSidebar');
  const ov = document.getElementById('mobileNavOverlay');
  if (sb) sb.classList.remove('open');
  if (ov) ov.classList.remove('active');
  document.body.style.overflow = '';
}

// ── Login-As modal ────────────────────────────────────────────
function openLoginModal() {
  document.getElementById('modalOverlay').classList.add('active');
  document.getElementById('modalContainer').classList.add('active');
  document.body.style.overflow = 'hidden';
  closeMobileMenu();
  loadEmployees();
}

function closeLoginModal() {
  document.getElementById('modalOverlay').classList.remove('active');
  document.getElementById('modalContainer').classList.remove('active');
  document.body.style.overflow = '';
  $('#searchInput').val('');
}

function loadEmployees() {
  TIS.ajax({
    url: '../../Ajax/getEmployees',
    success: function (result) {
      employeeData = result.EmpList || [];
      filteredData = employeeData;
      renderLoginGrid(filteredData);
    },
    error: function () {
      $('#gridBody').html(
        '<div class="text-center p-4 text-muted">' +
        '<i class="fa fa-exclamation-triangle fa-2x mb-2 d-block text-warning"></i>' +
        'Failed to load employees.</div>'
      );
    }
  });
}

function filterEmployees(term) {
  filteredData = term
    ? employeeData.filter(function (e) {
        return (e.UserName  || '').toLowerCase().includes(term) ||
               (e.EmpName   || '').toLowerCase().includes(term) ||
               (e.EmpNo     || '').toLowerCase().includes(term);
      })
    : employeeData;
  renderLoginGrid(filteredData);
}

function renderLoginGrid(data) {
  const $body = $('#gridBody').empty();

  if (!data.length) {
    $body.html(
      '<div class="text-center p-4 text-muted">' +
      '<i class="fa fa-search fa-2x mb-2 d-block"></i>No employees found.</div>'
    );
    return;
  }

  data.forEach(function (emp) {
    $body.append(
      $('<div class="grid-row d-flex gap-3 p-2 border-bottom cursor-pointer">')
        .append(
          $('<div class="grid-cell flex-1">').text(emp.UserName || ''),
          $('<div class="grid-cell flex-fill">').text(emp.EmpName || ''),
          $('<div class="grid-cell" style="min-width:90px">').text(emp.EmpNo || '')
        )
        .on('click', function () { selectEmployee(emp.UserName); })
    );
  });
}

function selectEmployee(username) {
  closeLoginModal();

  fetch('../../User/SetSession?Username=' + encodeURIComponent(username))
    .then(function (r) { return r.json(); })
    .then(function () {
      window.location.href = '../../User/Analyse';
    })
    .catch(function () {
      Swal.fire('Error', 'Failed to set session. Please try again.', 'error');
    });
}
