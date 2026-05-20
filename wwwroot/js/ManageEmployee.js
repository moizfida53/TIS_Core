/**
 * ManageEmployee.js  – Refactored (Bootstrap 5, DataTables, no jqxWidgets)
 * All original logic preserved.
 */

let employees  = [];
let Roles      = [];
let Countries  = [];
let CostCenter = [];
let Companies  = [];
let selectedCompany = 0;

let dtEmployee   = null;
let dtCostCenter = null;
let dtCountries  = null;
let dtManager    = null;
let dtCompany    = null;

$(document).ready(function () {
  $('#btnUpdate').hide();
  $('#btnDel').hide();

  // ── Button handlers ───────────────────────────────────────
  $(document).on('click', '#btnAdd',    function (e) { e.preventDefault(); AddEmployee();    });
  $(document).on('click', '#btnUpdate', function (e) { e.preventDefault(); UpdateEmployee(); });
  $(document).on('click', '#btnCancel', function (e) { e.preventDefault(); Clear();          });

  // Manager / Role / CC / Company pickers (open modal)
  $(document).on('click', '#btnOpenManager', function () { FillManager(); $('#modalManager').modal('show'); });
  $(document).on('click', '#btnOpenRole',    function () { FillRole();    $('#modalRole').modal('show');    });
  $(document).on('click', '#btnOpenCC',      function () { OpenCC();                                       });
  $(document).on('click', '#btnOpenCompany', function () { FillCompanyModal(); $('#modalCompany').modal('show'); });

  // CC modal buttons
  $(document).on('click', '#btnAddCC',    function () { AddCC();    });
  $(document).on('click', '#btnUpdateCC', function () { UpdateCC(); });
  $(document).on('click', '#btnDelCC',    function () { DelCC();    });
  $(document).on('click', '#btnCanCC',    function () { ClearCC();  });

  // Country modal buttons
  $(document).on('click', '#btnAddCountry',    function () { AddCountry();    });
  $(document).on('click', '#btnUpdateCountry', function () { UpdateCountry(); });
  $(document).on('click', '#btnDeleteCountry', function () { DeleteCountry(); });
  $(document).on('click', '#btnCancleCountry', function () { ClearCountry();  });

  // Export
  $(document).on('click', '#btnManageEmployeeExportExcel', function (e) {
    e.preventDefault(); ExportToExcel();
  });

  GetData();
  GetCompanyList();
});

// ─────────────────────────────────────────────────────────────
// DATA LOADING
// ─────────────────────────────────────────────────────────────
function GetData() {
  TIS.ajax({
    url: '../../Admin/GetUser',
    success: function (result) {
      employees  = result.dtEmp       || [];
      Roles      = result.RoleList    || [];
      Countries  = result.CountryList || [];
      CostCenter = result.dtCC        || [];
      FillGrid();
      FillCountry();
    }
  });
}

function GetCompanyList() {
  TIS.ajax({
    url: '../../BillReport/GetReportFiltersData',
    success: function (result) {
      Companies = result.CompanyList || [];
    }
  });
}

// ─────────────────────────────────────────────────────────────
// PICKER MODALS
// ─────────────────────────────────────────────────────────────
function FillManager() {
  if ($.fn.DataTable.isDataTable('#grdManager')) $('#grdManager').DataTable().destroy();
  TIS.makeTable('#grdManager',
    [
      { data: 'UID',        title: 'UID',         visible: false },
      { data: 'NAME',       title: 'Name' },
      { data: 'EMPLOYEENO', title: 'Employee No.' }
    ], employees
  );
  TIS.onRowSelect($('#grdManager').DataTable(), function (row) {
    $('#hidManager').val(row.UID);
    $('#btnOpenManager').text(row.NAME + ' – ' + row.EMPLOYEENO);
    $('#modalManager').modal('hide');
  });
}

function FillRole() {
  if ($.fn.DataTable.isDataTable('#grdRole')) $('#grdRole').DataTable().destroy();
  TIS.makeTable('#grdRole',
    [
      { data: 'ID',   title: 'ID',   visible: false },
      { data: 'ROLE', title: 'Role' }
    ], Roles
  );
  TIS.onRowSelect($('#grdRole').DataTable(), function (row) {
    $('#hidRole').val(row.ID);
    $('#btnOpenRole').text(row.ROLE);
    $('#modalRole').modal('hide');
  });
}

function FillCompanyModal() {
  if ($.fn.DataTable.isDataTable('#grdCompany')) $('#grdCompany').DataTable().destroy();
  TIS.makeTable('#grdCompany',
    [
      { data: 'ID',      title: 'ID',      visible: false },
      { data: 'COMPANY', title: 'Company' }
    ], Companies
  );
  TIS.onRowSelect($('#grdCompany').DataTable(), function (row) {
    selectedCompany = row.ID;
    $('#hidCompany').val(row.ID);
    $('#btnOpenCompany').text(row.COMPANY);
    $('#modalCompany').modal('hide');
  });
}

function FillCountry() {
  const $lb = $('#lbCountry').empty();
  (Countries || []).forEach(function (c) {
    $lb.append(
      $('<div class="form-check">').append(
        $('<input class="form-check-input" type="checkbox">').val(c.COUNTRYID),
        $('<label class="form-check-label">').text(c.COUNTRYNAME)
      )
    );
  });
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE GRID
// ─────────────────────────────────────────────────────────────
function FillGrid() {
  dtEmployee = TIS.makeTable('#grdEmployee',
    [
      { data: 'UID',         title: 'UID',         visible: false },
      { data: 'EMPLOYEENO',  title: 'Employee No.', className: 'text-center' },
      { data: 'NAME',        title: 'Name' },
      { data: 'EMAIL',       title: 'Email' },
      { data: 'ORG',         title: 'Department' },
      { data: 'DESCRIPTION', title: 'Designation' },
      { data: 'PAYROLL',     title: 'Payroll',     className: 'text-center' },
      { data: 'ROLENAME',    title: 'Role',        visible: false },
      { data: 'MANAGERNAME', title: 'Manager',     visible: false },
      { data: 'COMPANY',     title: 'Company' },
      {
        data: 'IsActive', title: 'Active',
        render: function (d) {
          return d
            ? '<span class="tis-badge tis-badge--success"><i class="fa fa-check"></i> Active</span>'
            : '<span class="tis-badge tis-badge--danger"><i class="fa fa-times"></i> Inactive</span>';
        }
      }
    ],
    employees,
    {
      createdRow: function (row, data) {
        if (!data.IsActive) $(row).addClass('inactive-row text-muted fst-italic');
      }
    }
  );

  TIS.onRowSelect(dtEmployee, function (row) {
    $('#hidUID').val(row.UID);
    $('#txtName').val(row.NAME);
    $('#txtEmployeeNo').val(row.EMPLOYEENO);
    $('#txtEmail').val(row.EMAIL);
    $('#txtUsername').val(row.USERNAME);
    $('#txtDept').val(row.ORG);
    $('#txtDesc').val(row.DESCRIPTION);
    $('#txtGrade').val(row.GRADE);
    $('#txtExtension').val(row.EXTENSION);
    $('#txtPayroll').val(row.PAYROLL);
    $('#hidManager').val(row.MANAGERID);
    $('#hidRole').val(row.ROLEID);
    $('#btnCC').val(row.CCNO);
    $('#IsActive').prop('checked', row.IsActive === true);
    $('#btnOpenManager').text(row.MANAGERNAME || 'Select Manager');
    $('#btnOpenRole').text(row.ROLENAME || 'Select Role');

    selectedCompany = row.COMPANYID;
    $('#btnOpenCompany').text(row.COMPANY || 'Select Company');

    // Check country
    $('#lbCountry input[type="checkbox"]').prop('checked', false);
    $('#lbCountry input[value="' + row.COUNTRYID + '"]').prop('checked', true);

    $('#btnAdd').hide();
    $('#btnUpdate').show();
    $('#btnDel').hide();
  });
}

// ─────────────────────────────────────────────────────────────
// EMPLOYEE CRUD
// ─────────────────────────────────────────────────────────────
function AddEmployee() {
  if (!$('#txtEmployeeNo').val()) { TIS.notify($('#txtEmployeeNo'), 'Please Fill Employee No'); return; }
  if (!$('#txtName').val())       { TIS.notify($('#txtName'), 'Please Fill Employee Name'); return; }

  // Duplicate check
  let dup = false;
  if (dtEmployee) {
    dtEmployee.rows().every(function () {
      if (this.data().EMPLOYEENO === $('#txtEmployeeNo').val()) dup = true;
    });
  }
  if (dup) { alert('Employee Number Already Created'); return; }

  if (!$('#txtUsername').val()) { TIS.notify($('#txtUsername'), 'Please Fill UserName'); return; }
  if (!$('#txtEmail').val())    { TIS.notify($('#txtEmail'), 'Please Fill Email'); return; }
  if (!$('#hidManager').val())  { TIS.notify($('#btnOpenManager'), 'Please Select Manager'); return; }
  if (!$('#hidRole').val())     { TIS.notify($('#btnOpenRole'), 'Please Select Role'); return; }
  if (!selectedCompany)         { TIS.notify($('#btnOpenCompany'), 'Please Select Company'); return; }

  Swal.fire({
    title: 'Are you sure?', text: 'Do you want to add this employee?',
    icon: 'question', showCancelButton: true,
    confirmButtonText: 'Yes, add!', cancelButtonText: 'Cancel'
  }).then(function (r) {
    if (r.isConfirmed) performAddEmployee();
  });
}

function performAddEmployee() {
  const Employ = {
    NAME: $('#txtName').val(), EMPLOYEENO: $('#txtEmployeeNo').val(),
    EMAIL: $('#txtEmail').val(), USERNAME: $('#txtUsername').val(),
    ORG: $('#txtDept').val(), DESCRIPTION: $('#txtDesc').val(),
    GRADE: $('#txtGrade').val(), EXTENSION: $('#txtExtension').val(),
    PAYROLL: $('#txtPayroll').val(), MANAGERID: $('#hidManager').val(),
    ROLEID: $('#hidRole').val(), CCNO: $('#btnCC').val(),
    IsActive: $('#IsActive').prop('checked'), COMPANYID: selectedCompany
  };
  const Contr = { SelectedValues: [1] };

  TIS.ajax({
    type: 'POST', url: '../../Admin/AddEmployee',
    data: JSON.stringify({ Emp: Employ, Cnt: Contr }),
    success: function (result) {
      Clear(); GetData();
      Swal.fire(result.myMessage === 'succ'
        ? { title: 'Success!', text: 'Employee Added Successfully', icon: 'success' }
        : { title: 'Error!', text: 'Cannot complete transaction, contact Admin', icon: 'error' });
    }
  });
}

function UpdateEmployee() {
  if (!$('#txtName').val())       { TIS.notify($('#txtName'), 'Please Fill Employee Name'); return; }
  if (!$('#txtEmployeeNo').val()) { TIS.notify($('#txtEmployeeNo'), 'Please Fill Employee No'); return; }

  let dup = false;
  if (dtEmployee) {
    dtEmployee.rows().every(function () {
      const d = this.data();
      if (d.EMPLOYEENO === $('#txtEmployeeNo').val() && String(d.UID) !== String($('#hidUID').val())) dup = true;
    });
  }
  if (dup) { alert('Employee Number Already Created'); return; }

  if (!$('#txtUsername').val()) { TIS.notify($('#txtUsername'), 'Please Fill UserName'); return; }
  if (!$('#txtEmail').val())    { TIS.notify($('#txtEmail'), 'Please Fill Email'); return; }
  if (!$('#hidManager').val())  { TIS.notify($('#btnOpenManager'), 'Please Select Manager'); return; }
  if (!$('#hidRole').val())     { TIS.notify($('#btnOpenRole'), 'Please Select Role'); return; }
  if (!selectedCompany)         { TIS.notify($('#btnOpenCompany'), 'Please Select Company'); return; }

  Swal.fire({
    title: 'Are you sure?', text: 'Do you want to update this employee?',
    icon: 'warning', showCancelButton: true,
    confirmButtonText: 'Yes, update!', cancelButtonText: 'Cancel'
  }).then(function (r) {
    if (r.isConfirmed) performUpdateEmployee();
  });
}

function performUpdateEmployee() {
  const Employ = {
    UID: $('#hidUID').val(), NAME: $('#txtName').val(),
    EMPLOYEENO: $('#txtEmployeeNo').val(), EMAIL: $('#txtEmail').val(),
    USERNAME: $('#txtUsername').val(), ORG: $('#txtDept').val(),
    DESCRIPTION: $('#txtDesc').val(), GRADE: $('#txtGrade').val(),
    EXTENSION: $('#txtExtension').val(), PAYROLL: $('#txtPayroll').val(),
    MANAGERID: $('#hidManager').val(), ROLEID: $('#hidRole').val(),
    CCNO: $('#btnCC').val(), IsActive: $('#IsActive').prop('checked'),
    COMPANYID: selectedCompany
  };
  const Contr = { SelectedValues: [1] };

  TIS.ajax({
    type: 'POST', url: '../../Admin/UpdateEmployee',
    data: JSON.stringify({ Emp: Employ, Cnt: Contr }),
    success: function (result) {
      Clear(); GetData();
      Swal.fire(result.myMessage === 'succ'
        ? { title: 'Success!', text: 'Employee Updated Successfully', icon: 'success' }
        : { title: 'Error!', text: 'Cannot complete transaction, contact Admin', icon: 'error' });
    }
  });
}

function DelClick() {
  $.alert.open('confirm', 'Are You Sure you want to Delete?', function (btn) {
    if (btn === 'yes') DelEmployee();
  });
}

function DelEmployee() {
  TIS.ajax({
    url: '../../Admin/DeleteEmployee',
    data: { UID: $('#hidUID').val() },
    success: function (result) {
      Clear(); GetData();
      if (result.myMessage === 'succ') $.alert.open('info', 'Success', 'Employee Deleted Successfully');
      else $.alert.open('error', 'Error', 'Sorry cannot complete transaction, Please contact Administrator');
    }
  });
}

function Clear() {
  ['#hidUID', '#txtName', '#txtEmployeeNo', '#txtEmail', '#txtUsername',
   '#txtDept', '#txtDesc', '#txtGrade', '#txtExtension', '#txtPayroll',
   '#hidManager', '#hidRole'].forEach(function (s) { $(s).val(''); });
  $('#btnCC').val('');
  $('#btnOpenManager').text('Select Manager');
  $('#btnOpenRole').text('Select Role');
  $('#btnOpenCompany').text('Select Company');
  $('#lbCountry input[type="checkbox"]').prop('checked', false);
  if (dtEmployee) dtEmployee.$('tr.selected').removeClass('selected');
  selectedCompany = 0;
  $('#btnUpdate').hide();
  $('#btnDel').hide();
  $('#btnAdd').show();
}

// ─────────────────────────────────────────────────────────────
// COST CENTER MODAL
// ─────────────────────────────────────────────────────────────
function OpenCC() {
  FillGridCC();
  $('#btnAddCC').show();
  $('#btnUpdateCC').hide();
  $('#btnDelCC').hide();
  $('#modalCC').modal('show');
}

function FillGridCC() {
  if ($.fn.DataTable.isDataTable('#grdCostCenter')) $('#grdCostCenter').DataTable().destroy();
  dtCostCenter = TIS.makeTable('#grdCostCenter',
    [
      { data: 'UID',    title: 'UID', visible: false },
      { data: 'CCName', title: 'Cost Center' },
      { data: 'CCNum',  title: 'Cost Center No.' }
    ], CostCenter
  );
  TIS.onRowSelect(dtCostCenter, function (row) {
    $('#hidCID').val(row.UID);
    $('#txtCCName').val(row.CCName);
    $('#txtCCNum').val(row.CCNum);
    $('#btnAddCC').hide();
    $('#btnUpdateCC').show();
    $('#btnDelCC').show();
  });
}

function AddCC() {
  if (!$('#txtCCName').val()) { TIS.notify($('#txtCCName'), 'Please Enter Cost Center Name'); return; }
  if (!$('#txtCCNum').val())  { TIS.notify($('#txtCCNum'), 'Please Enter Cost Center No.'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Admin/AddCC',
    data: JSON.stringify({ CC: { CCName: $('#txtCCName').val(), CCNum: $('#txtCCNum').val() } }),
    success: function (result) { ClearCC(); alert(result.myMessage); GetCC(); }
  });
}

function UpdateCC() {
  if (!$('#txtCCName').val()) { TIS.notify($('#txtCCName'), 'Please Enter Cost Center Name'); return; }
  if (!$('#txtCCNum').val())  { TIS.notify($('#txtCCNum'), 'Please Enter Cost Center No.'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Admin/UpdateCC',
    data: JSON.stringify({ CC: { UID: $('#hidCID').val(), CCName: $('#txtCCName').val(), CCNum: $('#txtCCNum').val() } }),
    success: function (result) { ClearCC(); alert(result.myMessage); GetCC(); }
  });
}

function DelCC() {
  TIS.ajax({
    type: 'POST', url: '../../Admin/DeleteCC',
    data: JSON.stringify({ CC: { UID: $('#hidCID').val() } }),
    success: function (result) { ClearCC(); alert(result.myMessage); GetCC(); }
  });
}

function GetCC() {
  TIS.ajax({
    url: '../../Admin/GetCC',
    success: function (result) { CostCenter = result.dtCC; FillGridCC(); }
  });
}

function ClearCC() {
  $('#hidCID, #txtCCName, #txtCCNum').val('');
  if (dtCostCenter) dtCostCenter.$('tr.selected').removeClass('selected');
  $('#btnUpdateCC').hide(); $('#btnDelCC').hide(); $('#btnAddCC').show();
}

// ─────────────────────────────────────────────────────────────
// COUNTRY CRUD
// ─────────────────────────────────────────────────────────────
function AddCountry() {
  if (!$('#txtCountryName').val()) { TIS.notify($('#txtCountryName'), 'Please Enter Country Name'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Admin/AddCountry',
    data: JSON.stringify({ Con: _buildCountryObj() }),
    success: function (r) { alert(r.Message); ClearCountry(); GetNewData(); }
  });
}

function UpdateCountry() {
  if (!$('#txtCountryName').val()) { TIS.notify($('#txtCountryName'), 'Please Enter Country Name'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Admin/UpdateCountry',
    data: JSON.stringify({ Con: _buildCountryObj() }),
    success: function (r) { alert(r.Message); ClearCountry(); GetNewData(); }
  });
}

function DeleteCountry() {
  TIS.ajax({
    type: 'POST', url: '../../Admin/DeleteCountry',
    data: JSON.stringify({ con: { COUNTRYID: $('#ID').val() } }),
    success: function (r) { alert(r.Message); ClearCountry(); GetNewData(); }
  });
}

function _buildCountryObj() {
  return {
    COUNTRYID: $('#ID').val(), COUNTRYNAME: $('#txtCountryName').val(),
    COUNTRYCODE: $('#txtDialCode').val(), CURRENCY: $('#txtCurrency').val(),
    EXCHANGERATE: $('#txtExchangeRate').val(), SHAYACODE: $('#txtCountryCode').val()
  };
}

function ClearCountry() {
  $('#ID, #txtCountryName, #txtCountryCode, #txtCurrency, #txtDialCode, #txtExchangeRate').val('');
  $('#btnUpdateCountry').hide(); $('#btnDeleteCountry').hide(); $('#btnAddCountry').show();
}

function GetNewData() {
  TIS.ajax({
    url: '../../Admin/GetNewData',
    success: function (result) { Countries = result.CountryList; FillCountry(); }
  });
}

function SyncBapi() {
  TIS.ajax({
    url: '../../SyncBapi/SyncBapiProd',
    success: function (result) { alert(result.Message); }
  });
}

// ─────────────────────────────────────────────────────────────
// EXPORT
// ─────────────────────────────────────────────────────────────
function ExportToExcel() {
  if (dtEmployee) {
    window.saveMyFile(null, 'employee_list.xls', dtEmployee.buttons.exportData(), 'application/vnd.ms-excel');
  }
}
