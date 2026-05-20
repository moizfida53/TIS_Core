/**
 * AddTelephone.js  – Refactored (Bootstrap 5, DataTables, no jqxWidgets)
 * All original logic preserved.
 */

// ── Module-level state ────────────────────────────────────────
let Telephone   = [];
let AssignNo    = [];
let Providers   = [];
let Employees   = [];
let phoneNumber = [];

let dtTelephone = null;
let dtAssignNo  = null;

$(document).ready(function () {

  loadLineTypes();
  GetData();

  // ── Numeric-only guard for sub number field ────────────────
  $('#txtSubNo').on('keydown', function (e) {
    const allowed = [46, 8, 9, 27, 13, 110, 190];
    const isCtrl  = e.ctrlKey && [65, 67, 88].includes(e.keyCode);
    const isNav   = e.keyCode >= 35 && e.keyCode <= 39;
    const isNum   = (e.keyCode >= 48 && e.keyCode <= 57) || (e.keyCode >= 96 && e.keyCode <= 105);
    if (allowed.includes(e.keyCode) || isCtrl || isNav) return;
    if (!isNum || e.shiftKey) e.preventDefault();
  });

  // Employee picker modal: open on button click
  $(document).on('click', '#btnOpenEmployee', function () {
    FillEmployee();
    $('#modalEmployee').modal('show');
  });

  // Number picker modal
  $(document).on('click', '#btnOpenNumber', function () {
    FillNumber();
    $('#modalNumber').modal('show');
  });

  // Cost center picker modal
  $(document).on('click', '#btnOpenCostCenter', function () {
    FillCostCenter();
    $('#modalCostCenter').modal('show');
  });

  // ── CRUD buttons ──────────────────────────────────────────
  $(document).on('click', '#btnAdd',       function (e) { e.preventDefault(); AddTelephone();   });
  $(document).on('click', '#btnUpdate',    function (e) { e.preventDefault(); UpdateTelephone();});
  $(document).on('click', '#btnCancel',    function (e) { e.preventDefault(); ClearTelephone(); });
  $(document).on('click', '#btnDel',       function (e) { e.preventDefault(); DelTelephoneClick(); });
  $(document).on('click', '#btnAssign',    function (e) { e.preventDefault(); Assign();         });
  $(document).on('click', '#btnUpdateAsg', function (e) { e.preventDefault(); UpdateAssign();   });
  $(document).on('click', '#btnCancelAsg', function (e) { e.preventDefault(); ClearAssign();    });
  $(document).on('click', '#btnDelAsg',    function (e) { e.preventDefault(); DelAssignClick(); });

  // Export buttons
  $(document).on('click', '#btnExportTelephone', function (e) {
    e.preventDefault(); ExportToExcel();
  });
  $(document).on('click', '#btnExportAssign', function (e) {
    e.preventDefault(); Export_ToExcel();
  });

  // Provider CRUD (window1 equivalent – now Bootstrap modal)
  $(document).on('click', '#btnAddCountry',    function (e) { e.preventDefault(); if (typeof AddCountry    === 'function') AddCountry(); });
  $(document).on('click', '#btnUpdateCountry', function (e) { e.preventDefault(); if (typeof UpdateCountry === 'function') UpdateCountry(); });
  $(document).on('click', '#btnDeleteCountry', function (e) { e.preventDefault(); if (typeof DeleteCountry === 'function') DeleteCountry(); });
  $(document).on('click', '#btnCancleCountry', function (e) { e.preventDefault(); if (typeof ClearCountry  === 'function') ClearCountry(); });

  // Hide update/delete buttons initially
  $('#btnUpdate').hide();
  $('#btnDel').hide();
  $('#btnUpdateAsg').hide();
  $('#btnDelAsg').hide();
});

// ─────────────────────────────────────────────────────────────
// DATA LOADING
// ─────────────────────────────────────────────────────────────
function GetData() {
  TIS.ajax({
    url: '../../Admin/GetTelData',
    success: function (result) {
      Telephone   = result.dtTel      || [];
      AssignNo    = result.dtAsg      || [];
      phoneNumber = result.dtUnAsg    || [];
      Providers   = result.dtProvider || [];
      Employees   = result.dtEmp      || [];
      FillTelephone();
      FillProvider();
      FillAssignNo();
    }
  });
}

function GetTelNo() {
  TIS.ajax({
    url: '../../Admin/GetTelNo',
    success: function (result) {
      Telephone   = result.dtTel   || [];
      phoneNumber = result.dtUnAsg || [];
      FillTelephone();
    }
  });
}

function GetAsgNo() {
  TIS.ajax({
    type: 'POST',
    url: '../../Admin/GetAsgNo?1=1',
    data: '',
    success: function (result) {
      AssignNo    = result.dtAsg   || [];
      phoneNumber = result.dtUnAsg || [];
      Telephone   = result.dtTel   || [];
      FillAssignNo();
      FillTelephone();
    }
  });
}

function loadLineTypes() {
  TIS.ajax({
    url: '/Telephone/GetLineTypes',
    success: function (data) {
      const $ddl = $('#cmbLineType').empty()
        .append('<option value="">-- Select Line Type --</option>');
      (data || []).forEach(function (item) {
        $ddl.append($('<option>').val(item.Id).text(item.Name));
      });
    }
  });
}

// ─────────────────────────────────────────────────────────────
// FILL DROPDOWNS / MODALS
// ─────────────────────────────────────────────────────────────
function FillProvider(selectedProviderId) {
  if (!Array.isArray(Providers) || !Providers.length) return;
  const $ddl = $('#cmbProvider').empty()
    .append('<option value="">Select Provider</option>');
  Providers.forEach(function (item) {
    $ddl.append($('<option>').val(item.ID).text(item.NAME));
  });
  if (selectedProviderId) $ddl.val(String(selectedProviderId));
}

// ── Employee picker ───────────────────────────────────────────
function FillEmployee() {
  if ($.fn.DataTable.isDataTable('#grdEmployee')) {
    $('#grdEmployee').DataTable().destroy();
  }
  TIS.makeTable('#grdEmployee',
    [
      { data: 'EmpId',   title: 'ID',   visible: false },
      { data: 'EmpNo',   title: 'Employee No' },
      { data: 'EmpName', title: 'Name' }
    ],
    Employees
  );
  TIS.onRowSelect($('#grdEmployee').DataTable(), function (row) {
    $('#hidEmployee').val(row.EmpId);
    $('#btnOpenEmployee').text(row.EmpName);
    $('#modalEmployee').modal('hide');
  });
}

// ── Number picker ─────────────────────────────────────────────
function FillNumber() {
  if ($.fn.DataTable.isDataTable('#grdNumber')) {
    $('#grdNumber').DataTable().destroy();
  }
  TIS.makeTable('#grdNumber',
    [
      { data: 'ID',          title: 'ID',          visible: false },
      { data: 'SUBNO',       title: 'Number' },
      { data: 'DESCRIPTION', title: 'Description' }
    ],
    phoneNumber
  );
  TIS.onRowSelect($('#grdNumber').DataTable(), function (row) {
    $('#hidNumber').val(row.ID);
    $('#btnOpenNumber').text(row.SUBNO);
    $('#modalNumber').modal('hide');
  });
}

// ── Cost Center picker ────────────────────────────────────────
function FillCostCenter() {
  TIS.ajax({
    url: '../../Telephone/GetCostCenter',
    success: function (data) {
      if ($.fn.DataTable.isDataTable('#grdCostCenter')) {
        $('#grdCostCenter').DataTable().destroy();
      }
      TIS.makeTable('#grdCostCenter',
        [
          { data: 'Id',   title: 'ID',   visible: false },
          { data: 'Code', title: 'Code' },
          { data: 'Name', title: 'Name' }
        ],
        data
      );
      TIS.onRowSelect($('#grdCostCenter').DataTable(), function (row) {
        $('#hidCostCenter').val(row.Id);
        $('#btnOpenCostCenter').text(row.Code + ' - ' + row.Name);
        $('#modalCostCenter').modal('hide');
      });
    }
  });
}

// ─────────────────────────────────────────────────────────────
// TELEPHONE GRID
// ─────────────────────────────────────────────────────────────
function FillTelephone() {
  dtTelephone = TIS.makeTable('#grdTelephone',
    [
      { data: 'ID',           title: 'ID',          visible: false },
      { data: 'SUBNO',        title: 'Mobile No.' },
      { data: 'PROVIDER',     title: 'Provider',    visible: false },
      { data: 'PROVIDERNAME', title: 'Provider' },
      { data: 'DESCRIPTION',  title: 'Description' },
      { data: 'ACCOUNTNO',    title: 'Account No.' },
      { data: 'ISASSIGNED',   title: 'Assigned',    render: TIS.boolRenderer },
      { data: 'LINETYPENAME', title: 'Line Type' },
      { data: 'TYPE',         title: 'Business',    render: TIS.boolRenderer }
    ],
    Telephone
  );

  TIS.onRowSelect(dtTelephone, function (row) {
    $('#hidID').val(row.ID);
    $('#txtSubNo').val(row.SUBNO);
    $('#txtSubDesc').val(row.DESCRIPTION);
    $('#txtAccountNo').val(row.ACCOUNTNO);
    $('#cmbLineType').val(row.LINETYPE);
    $('#cmbType').val(row.TYPE);
    FillProvider(row.PROVIDER);
    $('#btnAdd').hide();
    $('#btnUpdate').show();
    $('#btnDel').show();
  });
}

// ─────────────────────────────────────────────────────────────
// ASSIGN GRID
// ─────────────────────────────────────────────────────────────
function FillAssignNo() {
  dtAssignNo = TIS.makeTable('#grdAssignNo',
    [
      { data: 'ID',             title: 'ID',         visible: false },
      { data: 'SubNoId',        title: 'SubNoId',    visible: false },
      { data: 'SUBNO',          title: 'Telephone No.' },
      { data: 'UID',            title: 'UID',        visible: false },
      { data: 'EMPLOYEENAME',   title: 'Employee Name' },
      { data: 'EMPLOYEENO',     title: 'Employee No.' },
      { data: 'CostCenterName', title: 'Cost Center' },
      { data: 'DESCRIPTION',    title: 'Description' },
      { data: 'ALLOWANCELIMIT', title: 'Allowance Limit' },
      { data: 'BUSINESSLIMIT',  title: 'Business Limit' },
      { data: 'LINESTATUSNAME', title: 'Line Status' },
      {
        data: 'STARTDATE', title: 'Start Date',
        render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; }
      },
      {
        data: 'ENDDATE', title: 'End Date',
        render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; }
      }
    ],
    AssignNo
  );

  TIS.onRowSelect(dtAssignNo, function (row) {
    $('#hidAID').val(row.ID);
    $('#hidEmployee').val(row.UID);
    $('#hidNumber').val(row.SubNoId);
    $('#hidCostCenter').val(row.CostCenterID);
    $('#txtAlwLimit').val(row.ALLOWANCELIMIT);
    $('#txtBusLimit').val(row.BUSINESSLIMIT);
    $('#cmbLineStatus').val(row.LINESTATUS);
    $('#cmbStartDate').val(TIS.formatDateForInput(row.STARTDATE));
    $('#cmbEndDate').val(TIS.formatDateForInput(row.ENDDATE));
    $('#btnOpenEmployee').text(row.EMPLOYEENAME || 'Select Employee');
    $('#btnOpenNumber').text(row.SUBNO || 'Select Number');
    $('#btnOpenCostCenter').text(
      row.CostCenterID && row.CostCenterID > 0
        ? (row.CostCenterName || 'Select Cost Center')
        : 'Select Cost Center'
    );
    $('#btnAssign').hide();
    $('#btnUpdateAsg').show();
    $('#btnDelAsg').show();
  });
}

// ─────────────────────────────────────────────────────────────
// TELEPHONE CRUD
// ─────────────────────────────────────────────────────────────
function _getSelectedProvider() {
  const $opt = $('#cmbProvider option:selected');
  if (!$opt.length || !$opt.val()) return null;
  return { value: $opt.val(), text: $opt.text() };
}

function _isDuplicateTelNo(subno, excludeId) {
  if (!dtTelephone) return false;
  let found = false;
  dtTelephone.rows().every(function () {
    const d = this.data();
    if (d.SUBNO === subno && (!excludeId || String(d.ID) !== String(excludeId))) {
      found = true;
    }
  });
  return found;
}

function AddTelephone() {
  const subno = $('#txtSubNo').val().trim();
  if (!subno) { TIS.notify($('#txtSubNo'), 'Please Fill Telephone Number'); return; }
  if (_isDuplicateTelNo(subno)) { TIS.notify($('#txtSubNo'), 'Number already added'); return; }

  const provider = _getSelectedProvider();
  if (!provider) { TIS.notify($('#cmbProvider'), 'Please Select Provider'); return; }

  const Tel = {
    SUBNO: subno,
    PROVIDER: provider.value,
    DESCRIPTION: $('#txtSubDesc').val(),
    ACCOUNTNO: $('#txtAccountNo').val(),
    TYPE: $('#cmbType').val(),
    LINETYPE: $('#cmbLineType').val()
  };

  Swal.fire({
    title: 'Are you sure?', text: 'Do you want to add this Telephone number?',
    icon: 'question', showCancelButton: true,
    confirmButtonText: 'Yes, add!', cancelButtonText: 'Cancel'
  }).then(function (r) {
    if (!r.isConfirmed) return;
    TIS.ajax({
      type: 'POST', url: '../../Admin/AddTelephone',
      data: JSON.stringify({ Telephone: Tel }),
      success: function (result) {
        GetData(); ClearTelephone(); GetTelNo();
        Swal.fire(result.myMessage === 'succ'
          ? { title: 'Success!', text: 'Telephone number Added Successfully', icon: 'success' }
          : { title: 'Error!', text: 'Cannot complete transaction, contact Admin', icon: 'error' });
      }
    });
  });
}

function UpdateTelephone() {
  const subno = $('#txtSubNo').val().trim();
  if (!subno) { TIS.notify($('#txtSubNo'), 'Please Fill Telephone Number'); return; }
  if (_isDuplicateTelNo(subno, $('#hidID').val())) {
    TIS.notify($('#txtSubNo'), 'Number already added'); return;
  }

  const provider = _getSelectedProvider();
  if (!provider) { TIS.notify($('#cmbProvider'), 'Please Select Provider'); return; }

  const Tel = {
    ID: $('#hidID').val(), SUBNO: subno,
    PROVIDER: provider.value, DESCRIPTION: $('#txtSubDesc').val(),
    ACCOUNTNO: $('#txtAccountNo').val(), TYPE: $('#cmbType').val(),
    LINETYPE: $('#cmbLineType').val()
  };

  Swal.fire({
    title: 'Are you sure?', text: 'Do you want to update this Telephone number?',
    icon: 'warning', showCancelButton: true,
    confirmButtonText: 'Yes, update!', cancelButtonText: 'Cancel'
  }).then(function (r) {
    if (!r.isConfirmed) return;
    TIS.ajax({
      type: 'POST', url: '../../Admin/UpdateTelephone',
      data: JSON.stringify({ Telephone: Tel }),
      success: function (result) {
        GetData(); ClearTelephone(); GetTelNo();
        Swal.fire(result.myMessage === 'succ'
          ? { title: 'Success!', text: 'Telephone number Updated Successfully', icon: 'success' }
          : { title: 'Error!', text: 'Cannot complete transaction, contact Admin', icon: 'error' });
      }
    });
  });
}

function DelTelephone() {
  TIS.ajax({
    url: '../../Admin/DeleteTelephone',
    data: { ID: $('#hidID').val() },
    success: function (result) {
      ClearTelephone(); GetTelNo();
      if (result.myMessage === 'succ') {
        $.alert.open('info', 'Success', 'Telephone Number deleted successfully');
      } else if (result.myMessage === 'Exist') {
        $.alert.open('error', 'Error', 'Cannot Delete this Number! Because there is a Bill Assigned to this Number');
      }
    }
  });
}

function DelTelephoneClick() {
  $.alert.open('confirm', 'Are You Sure you want to Delete?', function (btn) {
    if (btn === 'yes') DelTelephone();
  });
}

function ClearTelephone() {
  $('#hidID, #txtSubNo, #txtSubDesc, #txtAccountNo').val('');
  $('#cmbType').val('True');
  $('#cmbLineType').val('0');
  $('#cmbProvider').val('');
  if (dtTelephone) dtTelephone.$('tr.selected').removeClass('selected');
  $('#btnUpdate').hide();
  $('#btnDel').hide();
  $('#btnAdd').show();
}

// ─────────────────────────────────────────────────────────────
// ASSIGN CRUD
// ─────────────────────────────────────────────────────────────
function _isDuplicateAssign(subNoId, startDate, excludeId) {
  if (!dtAssignNo) return false;
  let found = false;
  dtAssignNo.rows().every(function () {
    const d = this.data();
    const sameNum = String(d.SubNoId) === String(subNoId);
    const overlaps = d.ENDDATE && new Date(d.ENDDATE) > new Date(startDate);
    const notSelf  = !excludeId || String(d.ID) !== String(excludeId);
    if (sameNum && overlaps && notSelf) found = true;
  });
  return found;
}

function Assign() {
  if (!$('#hidEmployee').val()) { TIS.notify($('#btnOpenEmployee'), 'Please Select Employee'); return; }
  if (!$('#hidNumber').val())   { TIS.notify($('#btnOpenNumber'), 'Please Select Number'); return; }
  if (!$('#cmbStartDate').val()) { TIS.notify($('#cmbStartDate'), 'Please Select Start Date'); return; }
  if (!$('#cmbEndDate').val())   { TIS.notify($('#cmbEndDate'), 'Please Select End Date'); return; }

  const d1 = $('#cmbStartDate').val();
  const d2 = $('#cmbEndDate').val();
  if (new Date(d1) > new Date(d2)) { TIS.notify($('#cmbStartDate'), 'Start Date Cannot be more than End Date'); return; }

  if (_isDuplicateAssign($('#hidNumber').val(), d1, null)) {
    $.alert.open('error', 'Assign Cannot be done', 'Number Already Assigned to Someone Within this Date');
    return;
  }

  const Asg = {
    UID: $('#hidEmployee').val(), SubNoId: $('#hidNumber').val(),
    ALLOWANCELIMIT: $('#txtAlwLimit').val(), BUSINESSLIMIT: $('#txtBusLimit').val(),
    STARTDATE: d1, ENDDATE: d2,
    LINESTATUS: $('#cmbLineStatus').val(),
    CostCenterID: $('#hidCostCenter').val()
  };

  Swal.fire({
    title: 'Are you sure?', text: 'Do you want to Assign this Telephone number?',
    icon: 'question', showCancelButton: true,
    confirmButtonText: 'Yes, add!', cancelButtonText: 'Cancel'
  }).then(function (r) {
    if (!r.isConfirmed) return;
    TIS.ajax({
      type: 'POST', url: '../../Admin/Assign',
      data: JSON.stringify({ Assign: Asg }),
      success: function (result) {
        ClearAssign(); GetAsgNo();
        Swal.fire(result.myMessage === 'succ'
          ? { title: 'Success!', text: 'Telephone number Assigned Successfully', icon: 'success' }
          : { title: 'Error!', text: 'Cannot complete transaction, contact Admin', icon: 'error' });
      }
    });
  });
}

function UpdateAssign() {
  if (!$('#hidEmployee').val()) { TIS.notify($('#btnOpenEmployee'), 'Please Select Employee'); return; }
  if (!$('#hidNumber').val())   { TIS.notify($('#btnOpenNumber'), 'Please Select Number'); return; }
  if (!$('#hidCostCenter').val()) { TIS.notify($('#btnOpenCostCenter'), 'Please Select Cost Center'); return; }

  const d1 = $('#cmbStartDate').val();
  const d2 = $('#cmbEndDate').val();
  if (new Date(d1) > new Date(d2)) { TIS.notify($('#cmbStartDate'), 'Start Date Cannot be more than End Date'); return; }

  if (_isDuplicateAssign($('#hidNumber').val(), d1, $('#hidAID').val())) {
    $.alert.open('error', 'Assign Cannot be done', 'Number Already Assigned to Someone Within this Date');
    return;
  }

  const Asg = {
    ID: $('#hidAID').val(), UID: $('#hidEmployee').val(), SubNoId: $('#hidNumber').val(),
    ALLOWANCELIMIT: $('#txtAlwLimit').val(), BUSINESSLIMIT: $('#txtBusLimit').val(),
    STARTDATE: d1, ENDDATE: d2,
    LINESTATUS: $('#cmbLineStatus').val(),
    CostCenterID: $('#hidCostCenter').val()
  };

  Swal.fire({
    title: 'Are you sure?', text: 'Do you want to Update this Telephone number?',
    icon: 'question', showCancelButton: true,
    confirmButtonText: 'Yes, update!', cancelButtonText: 'Cancel'
  }).then(function (r) {
    if (!r.isConfirmed) return;
    TIS.ajax({
      type: 'POST', url: '../../Admin/UpdateAssign',
      data: JSON.stringify({ Assign: Asg }),
      success: function (result) {
        ClearAssign(); GetAsgNo();
        Swal.fire(result.myMessage === 'succ'
          ? { title: 'Success!', text: 'Telephone number Updated Successfully', icon: 'success' }
          : { title: 'Error!', text: 'Cannot complete transaction, contact Admin', icon: 'error' });
      }
    });
  });
}

function DelAssignClick() {
  $.alert.open('confirm', 'Are You Sure you want to Delete?', function (btn) {
    if (btn === 'yes') DelAssign();
  });
}

function DelAssign() {
  TIS.ajax({
    url: '../../Admin/DeleteAssign',
    data: { ID: $('#hidAID').val() },
    success: function (result) {
      ClearAssign(); GetAsgNo();
      if (result.myMessage === 'succ') {
        $.alert.open('info', 'Success', 'Assigned Record Deleted Successfully');
      } else {
        $.alert.open('error', 'Error', 'Sorry cannot complete transaction, Please contact Administrator');
      }
    }
  });
}

function ClearAssign() {
  $('#hidAID, #hidEmployee, #hidNumber, #hidCostCenter').val('');
  $('#txtAlwLimit, #txtBusLimit').val('');
  $('#cmbLineStatus').val('0');
  $('#cmbStartDate, #cmbEndDate').val('');
  $('#btnOpenEmployee').text('Select Employee');
  $('#btnOpenNumber').text('Select Number');
  $('#btnOpenCostCenter').text('Select Cost Center');
  if (dtAssignNo) dtAssignNo.$('tr.selected').removeClass('selected');
  $('#btnUpdateAsg').hide();
  $('#btnDelAsg').hide();
  $('#btnAssign').show();
}

// ─────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────
function ExportToExcel() {
  if (dtTelephone) {
    window.saveMyFile(null, 'Telephone_List.xls', dtTelephone.buttons.exportData(), 'application/vnd.ms-excel');
  }
}

function Export_ToExcel() {
  if (dtAssignNo) {
    window.saveMyFile(null, 'Assigned_Telephones.xls', dtAssignNo.buttons.exportData(), 'application/vnd.ms-excel');
  }
}
