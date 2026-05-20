/**
 * DelegateBills.js  – Refactored (Bootstrap 5, DataTables, no jqxWidgets)
 */
let DBEmployees = [];
let DBSecData   = [];
let dtDBGrid    = null;

$(document).ready(function () {
  $('#btnUpdate').hide();
  $('#btnDel').hide();

  $(document).on('click', '#btnOpenManager', function () { DBFillManager(); $('#modalDBManager').modal('show'); });
  $(document).on('click', '#btnOpenSec',     function () { DBFillSecretary(); $('#modalDBSec').modal('show'); });
  $(document).on('click', '#btnAdd',    function (e) { e.preventDefault(); DBAdd();    });
  $(document).on('click', '#btnUpdate', function (e) { e.preventDefault(); DBUpdate(); });
  $(document).on('click', '#btnDel',    function (e) { e.preventDefault(); DBDel();    });
  $(document).on('click', '#btnCancel', function (e) { e.preventDefault(); DBClear();  });
  $(document).on('click', '#excelExport', function (e) {
    e.preventDefault();
    if (dtDBGrid) window.saveMyFile(null, 'My Excel File.xls', '', 'application/vnd.ms-excel');
  });

  DBGetData();
});

function DBGetData() {
  TIS.ajax({
    url: '../../Admin/GetDelegate',
    success: function (result) {
      DBEmployees = result.EmpList || [];
      DBSecData   = result.dtSec  || [];
      DBFillGrid();
    }
  });
}

function DBFillManager() {
  if ($.fn.DataTable.isDataTable('#grdDBMan')) $('#grdDBMan').DataTable().destroy();
  TIS.makeTable('#grdDBMan', [{ data: 'EmpId', title: 'EID' }, { data: 'EmpName', title: 'Name' }, { data: 'EmpNo', title: 'No.' }], DBEmployees);
  TIS.onRowSelect($('#grdDBMan').DataTable(), function (row) {
    $('#hidMan').val(row.EmpId); $('#btnOpenManager').text(row.EmpName + ' – ' + row.EmpNo);
    $('#modalDBManager').modal('hide');
  });
}

function DBFillSecretary() {
  if ($.fn.DataTable.isDataTable('#grdDBSec')) $('#grdDBSec').DataTable().destroy();
  TIS.makeTable('#grdDBSec', [{ data: 'EmpId', title: 'EID' }, { data: 'EmpName', title: 'Name' }, { data: 'EmpNo', title: 'No.' }], DBEmployees);
  TIS.onRowSelect($('#grdDBSec').DataTable(), function (row) {
    $('#hidSec').val(row.EmpId); $('#btnOpenSec').text(row.EmpName + ' – ' + row.EmpNo);
    $('#modalDBSec').modal('hide');
  });
}

function DBFillGrid() {
  dtDBGrid = TIS.makeTable('#grdData',
    [
      { data: 'ID',       title: 'ID',        visible: false },
      { data: 'secid',    title: 'SecID',     visible: false },
      { data: 'SecName',  title: 'Delegated To' },
      { data: 'managerid',title: 'OwnerID',   visible: false },
      { data: 'ManName',  title: 'Bill Owner' },
      { data: 'app',      title: 'Approval',  render: TIS.boolRenderer },
      { data: 'idt',      title: 'Identify',  render: TIS.boolRenderer }
    ], DBSecData
  );
  TIS.onRowSelect(dtDBGrid, function (row) {
    $('#hidID').val(row.ID); $('#hidMan').val(row.managerid); $('#hidSec').val(row.secid);
    $('#btnOpenManager').text(row.ManName); $('#btnOpenSec').text(row.SecName);
    $('#chkIdt').prop('checked', row.idt); $('#chkApp').prop('checked', row.app);
    $('#btnAdd').hide(); $('#btnUpdate').show(); $('#btnDel').show();
  });
}

function DBAdd() {
  if (!$('#hidMan').val()) { alert('Please Select Manager'); return; }
  if (!$('#hidSec').val()) { alert('Please Select Secretary'); return; }
  TIS.ajax({
    url: '../../Admin/SaveDelegate',
    data: { secid: $('#hidSec').val(), managerid: $('#hidMan').val(), app: $('#chkApp').is(':checked'), idt: $('#chkIdt').is(':checked') },
    success: function (result) { alert(result.myMessage); DBClear(); DBGetData(); }
  });
}

function DBUpdate() {
  if (!$('#hidMan').val()) { alert('Please Select Manager'); return; }
  if (!$('#hidSec').val()) { alert('Please Select Secretary'); return; }
  TIS.ajax({
    url: '../../Admin/UpdateDelegate',
    data: { ID: $('#hidID').val(), secid: $('#hidSec').val(), managerid: $('#hidMan').val(), app: $('#chkApp').is(':checked'), idt: $('#chkIdt').is(':checked') },
    success: function (result) { alert(result.myMessage); DBClear(); DBGetData(); }
  });
}

function DBDel() {
  TIS.ajax({
    url: '../../Admin/DeleteDelegate',
    data: { ID: $('#hidID').val() },
    success: function (result) { DBClear(); alert(result.myMessage); DBGetData(); }
  });
}

function DBClear() {
  $('#hidID, #hidMan, #hidSec').val('');
  $('#btnOpenManager').text('Select Employee'); $('#btnOpenSec').text('Delegate To');
  $('#chkIdt, #chkApp').prop('checked', false);
  if (dtDBGrid) dtDBGrid.$('tr.selected').removeClass('selected');
  $('#btnUpdate').hide(); $('#btnDel').hide(); $('#btnAdd').show();
}

// ─────────────────────────────────────────────────────────────
// Config.js – Refactored
// ─────────────────────────────────────────────────────────────
$(document).ready(function () {
  ConfigFill();
  $(document).on('click', '#btnSave', function (e) { e.preventDefault(); SaveConfig(); });
});

function ConfigFill() {
  TIS.ajax({
    url: '../../Setting/GetConfig',
    success: function (result) {
      const D = result.dtConfig;
      ['#txtEmpReminder','#txtMgrReminder','#txtFBReminder','#txtLMReminder','#txtSMTP','#txtAdminEmail','#txtHostUrl','#txtSupGrade']
        .forEach(function (s, i) {
          const keys = ['EmpReminder','MgrReminder','FBReminder','LMReminder','SMTP','AdminEmail','HostUrl','SupGrade'];
          $(s).val(D[keys[i]] || '');
        });
      [['#chkGrade','EnableGrade'],['#chkEmail','DntSndEmail'],['#chkHidePerCalls','HidePerCalls'],
       ['#chkGM','GMApp'],['#chkDiscrepancy','EnableDiscrepancy'],['#chkSkipAppBusZero','SkipAppBusZero'],
       ['#chkDedBusCharges','DedBusCharges'],['#chkZeroUnlimited','ZeroUnlimited'],['#chkAlwWav','AlwWav'],
       ['#chkDelete','EnableDelete'],['#chkAlwTrainFB','AlwTrainFB'],['#chkAllowance','HideAllowanceLimit'],
       ['#chkPersonal','HidePersonalLimit']].forEach(function (p) { $(p[0]).prop('checked', D[p[1]]); });
    }
  });
}

function SaveConfig() {
  const Config = {
    EmpReminder: $('#txtEmpReminder').val(), MgrReminder: $('#txtMgrReminder').val(),
    FBReminder: $('#txtFBReminder').val(), LMReminder: $('#txtLMReminder').val(),
    SMTP: $('#txtSMTP').val(), AdminEmail: $('#txtAdminEmail').val(),
    HostUrl: $('#txtHostUrl').val(), SupGrade: $('#txtSupGrade').val(),
    EnableGrade: $('#chkGrade').is(':checked'), DntSndEmail: $('#chkEmail').is(':checked'),
    HidePerCalls: $('#chkHidePerCalls').is(':checked'), GMApp: $('#chkGM').is(':checked'),
    EnableDiscrepancy: $('#chkDiscrepancy').is(':checked'), SkipAppBusZero: $('#chkSkipAppBusZero').is(':checked'),
    DedBusCharges: $('#chkDedBusCharges').is(':checked'), ZeroUnlimited: $('#chkZeroUnlimited').is(':checked'),
    AlwWav: $('#chkAlwWav').is(':checked'), EnableDelete: $('#chkDelete').is(':checked'),
    AlwTrainFB: $('#chkAlwTrainFB').is(':checked'),
    HideAllowanceLimit: $('#chkAllowance').is(':checked'), HidePersonalLimit: $('#chkPersonal').is(':checked')
  };
  TIS.ajax({
    type: 'POST', url: '../../Setting/SaveConfig',
    data: JSON.stringify({ Config: Config }),
    success: function (result) { alert(result.Message); }
  });
}

// ─────────────────────────────────────────────────────────────
// auditReport.js – Refactored
// ─────────────────────────────────────────────────────────────
let auditUid = null;
let dtAudit  = null;

$(document).ready(function () {
  AuditGetUserName();
  $(document).on('click', '#btnOpenAuditUser', function () { AuditGetUserName(); $('#modalAuditUser').modal('show'); });
  $(document).on('click', '#btnAuditSearch', function () { AuditSearch(); });
  $(document).on('click', '#btnAuditClear',  function () { AuditClear();  });
});

function AuditSearch() {
  const d1 = $('#cmbStartDate').val();
  const d2 = $('#cmbEndDate').val();
  if (new Date(d1) > new Date(d2)) { alert('Start Date Cannot be more than End Date'); return; }
  TIS.ajax({
    url: '../../AuditReport/Search',
    data: { StartDate: d1, EndDate: d2, Event: $('#cmbEvents').val(), Uid: auditUid, Status: $('#cmbStatus').val() },
    success: function (result) { AuditFillGrid(result.dtAuditReport); }
  });
}

function AuditFillGrid(result) {
  dtAudit = TIS.makeTable('#grdReport',
    [
      { data: 'ID',          title: 'ID' },
      { data: 'ACTION_NAME', title: 'Action' },
      { data: 'RESULT',      title: 'Result' },
      { data: 'USER',        title: 'User Name' },
      { data: 'USERID',      title: 'User ID' },
      { data: 'DATE1',       title: 'Date' },
      { data: 'FORM_ID',     title: 'Form' },
      {
        data: null, title: 'Details', orderable: false,
        render: function (d, t, row) {
          return '<button class="btn btn-sm btn-info btnAuditView" data-id="' + row.ID + '"><i class="fa fa-eye me-1"></i>View</button>';
        }
      }
    ], result || []
  );

  $(document).on('click', '.btnAuditView', function () {
    const id = $(this).data('id');
    TIS.ajax({
      url: '../../AuditReport/Details', data: { ID: id },
      success: function (result) {
        TIS.makeTable('#grdDetails',
          [
            { data: 'ID',         title: 'ID' },
            { data: 'SNO',        title: 'SNo' },
            { data: 'AT_ID',      title: 'Master ID' },
            { data: 'OLD_VALUE',  title: 'Old Value' },
            { data: 'NEW_VALUE',  title: 'New Value' },
            { data: 'FIELD_NAME', title: 'Field Name' }
          ], result.dtDetails || []
        );
        $('#modalAuditDetails').modal('show');
      }
    });
  });
}

function AuditGetUserName() {
  TIS.ajax({
    url: '../../AuditReport/getEmp',
    success: function (result) {
      if ($.fn.DataTable.isDataTable('#grdAuditUser')) $('#grdAuditUser').DataTable().destroy();
      TIS.makeTable('#grdAuditUser',
        [
          { data: 'UserName', title: 'Username' },
          { data: 'EmpName',  title: 'Employee Name' },
          { data: 'EmpNo',    title: 'Employee No.' },
          { data: 'Uid',      title: 'User ID' }
        ], result.EmpList || []
      );
      TIS.onRowSelect($('#grdAuditUser').DataTable(), function (row) {
        auditUid = row.Uid;
        $('#btnOpenAuditUser').text(row.UserName + ' – ' + row.EmpNo);
        $('#modalAuditUser').modal('hide');
      });
    }
  });
}

function AuditClear() {
  if (dtAudit) { dtAudit.destroy(); dtAudit = null; }
  $('#btnOpenAuditUser').text('Select User');
  auditUid = null;
}

// ─────────────────────────────────────────────────────────────
// provider.js – Refactored
// ─────────────────────────────────────────────────────────────
let dtProviders = null;

$(document).ready(function () {
  $('#btnUpdate').hide(); $('#btnDelete').hide();
  $(document).on('click', '#btnAdd',    function () { ProviderAdd();    });
  $(document).on('click', '#btnUpdate', function () { ProviderUpdate(); });
  $(document).on('click', '#btnDelete', function () { ProviderDelete(); });
  $(document).on('click', '#btnCancel', function () { ProviderClear();  });
  ProviderFillGrid();
});

function ProviderFillGrid() {
  TIS.ajax({
    url: '../../Setting/GetProvider',
    success: function (result) {
      dtProviders = TIS.makeTable('#grdData',
        [
          { data: 'ID',      title: 'ID' },
          { data: 'NAME',    title: 'Name' },
          { data: 'IsVoip',  title: 'Is VoIP', render: TIS.boolRenderer }
        ], result.ProviderList || []
      );
      TIS.onRowSelect(dtProviders, function (row) {
        $('#hidID').val(row.ID); $('#txtProvider').val(row.NAME);
        $('#chkVoip').prop('checked', row.IsVoip);
        $('#btnAdd').hide(); $('#btnUpdate').show(); $('#btnDelete').show();
      });
    }
  });
}

function ProviderAdd() {
  if (!$('#txtProvider').val()) { alert('Please Enter Provider Name'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Setting/AddProvider',
    data: JSON.stringify({ Provider: { NAME: $('#txtProvider').val(), IsVoip: $('#chkVoip').is(':checked') } }),
    success: function (r) { alert(r.Message); ProviderClear(); ProviderFillGrid(); }
  });
}

function ProviderUpdate() {
  if (!$('#txtProvider').val()) { alert('Please Enter Provider Name'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Setting/UpdateProvider',
    data: JSON.stringify({ Provider: { ID: $('#hidID').val(), NAME: $('#txtProvider').val(), IsVoip: $('#chkVoip').is(':checked') } }),
    success: function (r) { alert(r.Message); ProviderClear(); ProviderFillGrid(); }
  });
}

function ProviderDelete() {
  TIS.ajax({
    type: 'POST', url: '../../Setting/DeleteProvider',
    data: JSON.stringify({ Provider: { ID: $('#hidID').val() } }),
    success: function (r) { alert(r.Message); ProviderClear(); ProviderFillGrid(); }
  });
}

function ProviderClear() {
  if (dtProviders) dtProviders.$('tr.selected').removeClass('selected');
  $('#hidID').val(''); $('#txtProvider').val(''); $('#chkVoip').prop('checked', false);
  $('#btnAdd').show(); $('#btnUpdate').hide(); $('#btnDelete').hide();
}

// ─────────────────────────────────────────────────────────────
// ReAssign-bill.js – Refactored
// ─────────────────────────────────────────────────────────────
let RAEmployees = [];
let RAProvider  = [];
let dtRAData    = null;
let RAemployeeDataAssign = [];
let RAfilteredDataAssign = [];

$(document).ready(function () {
  RAFillYear(); RAGetData();

  $(document).on('click', '#btnOpenRAEmployee', function () { RAFillEmployee(); $('#modalRAEmployee').modal('show'); });
  $(document).on('click', '#btnSearch', function () { RASearch(); });
  $(document).on('click', '#btnCancel', function () { location.reload(); });
  $(document).on('click', '#modalClose-Assign', function () { RACloseAssignModal(); });

  document.getElementById('searchInput-Assign') &&
    document.getElementById('searchInput-Assign').addEventListener('input', function () {
      const term = this.value.toLowerCase();
      RAfilteredDataAssign = term
        ? RAemployeeDataAssign.filter(function (e) {
            return (e.EmpName||'').toLowerCase().includes(term) || (e.EmpNo||'').toLowerCase().includes(term);
          })
        : RAemployeeDataAssign;
      RARenderGrid(RAfilteredDataAssign);
    });
});

function RAGetData() {
  TIS.ajax({
    url: '../../Bill/GetSearchData', data: { IsStatus: 'false' },
    success: function (result) {
      RAEmployees = result.EmpList     || [];
      RAProvider  = result.ProviderList || [];
      RAFillProvider();
    }
  });
}

function RAFillYear() {
  const $d = $('#cmbYear').empty().append('<option value="">Select Year</option>');
  for (let i = 2024; i <= 2030; i++) $d.append($('<option>').val(i).text(i));
}

function RAFillProvider() {
  const $d = $('#cmbProvider').empty().append('<option value="">Select Provider</option>');
  (RAProvider || []).forEach(function (p) { $d.append($('<option>').val(p.ID).text(p.NAME)); });
}

function RAFillEmployee() {
  if ($.fn.DataTable.isDataTable('#grdRAEmployee')) $('#grdRAEmployee').DataTable().destroy();
  TIS.makeTable('#grdRAEmployee', [{ data: 'EmpId', title: 'EID' }, { data: 'EmpName', title: 'Name' }, { data: 'EmpNo', title: 'No.' }], RAEmployees);
  TIS.onRowSelect($('#grdRAEmployee').DataTable(), function (row) {
    $('#hidEmp').val(row.EmpId); $('#btnOpenRAEmployee').text(row.EmpName + ' – ' + row.EmpNo);
    $('#modalRAEmployee').modal('hide');
  });
}

function RASearch() {
  const Search = {
    Month: $('#cmbMonth').val() || 0, Year: $('#cmbYear').val() || 0,
    Provider: $('#cmbProvider').val() || 0, UID: $('#hidEmp').val() || 0
  };
  TIS.ajax({
    type: 'POST', url: '../../Bill/SearchOpenBill',
    data: JSON.stringify({ Search: Search }),
    success: function (result) { RAFillGrid(result.dtData); $('#grdData').show(); }
  });
}

function RAFillGrid(dtData) {
  dtRAData = TIS.makeTable('#grdData',
    [
      { data: 'Id',          title: 'Id',           visible: false },
      { data: 'BillDate',    title: 'Bill Date',    render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
      { data: 'Mobile',      title: 'Mobile' },
      { data: 'EmpName',     title: 'Employee Name' },
      { data: 'ManagerName', title: 'Manager Name' },
      { data: 'TotalAmount', title: 'Amount' },
      {
        data: null, title: 'Assign To', orderable: false,
        render: function (d, t, row) {
          return '<button class="btn btn-sm btn-primary btn-assign" data-id="' + row.Id + '" data-uid="' + row.Uid + '">' +
                 '<i class="fa fa-user-plus me-1"></i>Assign</button>';
        }
      }
    ], dtData || []
  );

  $(document).on('click', '.btn-assign', function (e) {
    e.stopPropagation();
    window.currentBillId = $(this).data('id');
    window.currentUid    = $(this).data('uid');
    RAOpenAssignModal();
  });
}

function RAOpenAssignModal() {
  const $ovl = $('#modalOverlay-Assign'); const $dlg = $('#modalContainer-Assign');
  if ($ovl.length) $ovl.addClass('active');
  if ($dlg.length) $dlg.addClass('active');
  document.body.style.overflow = 'hidden';
  RARenderGrid([]);
  TIS.ajax({
    url: '../../Ajax/getEmployees',
    success: function (result) {
      RAemployeeDataAssign = result.EmpList || [];
      RAfilteredDataAssign = RAemployeeDataAssign;
      RARenderGrid(RAfilteredDataAssign);
    }
  });
}

function RARenderGrid(data) {
  const $b = $('#gridBody-Assign').empty();
  if (!data.length) { $b.html('<div class="text-center p-3 text-muted">No employees found</div>'); return; }
  data.forEach(function (emp) {
    $b.append(
      $('<div class="grid-row d-flex gap-3 p-2 border-bottom cursor-pointer">')
        .append($('<div class="flex-grow-1">').text(emp.EmpNo || ''), $('<div class="flex-grow-1">').text(emp.EmpName || ''))
        .on('click', function () {
          document.querySelectorAll('#gridBody-Assign .grid-row').forEach(function (r) { r.classList.remove('selected-row'); });
          this.classList.add('selected-row');
          RASelectEmployee(emp.EmpName, emp.EmpId);
        })
    );
  });
}

function RASelectEmployee(empName, empId) {
  const billId = window.currentBillId;
  RACloseAssignModal();

  Swal.fire({
    title: 'Re-Assign Bill', text: 'Are you sure you want to Re-Assign the Bill?',
    icon: 'question', showCancelButton: true,
    confirmButtonText: 'Yes', cancelButtonText: 'Cancel',
    confirmButtonColor: '#3085d6', cancelButtonColor: '#d33'
  }).then(function (r) {
    if (!r.isConfirmed) return;
    Swal.fire({ title: 'Please wait…', allowOutsideClick: false, allowEscapeKey: false, didOpen: function () { Swal.showLoading(); } });
    $.ajax({
      url: '../../Bill/ReAssigningBill', type: 'POST',
      data: { billId: billId, Uid: empId },
      success: function (response) {
        Swal.close();
        if (response.success) {
          Swal.fire('Success', 'Successfully Re-Assigned', 'success').then(function () { RASearch(); });
        } else {
          Swal.fire('Error', response.message, 'error');
        }
      },
      error: function (xhr, status, err) { Swal.fire('Error', err, 'error'); }
    });
  });
}

function RACloseAssignModal() {
  const $ovl = $('#modalOverlay-Assign'); const $dlg = $('#modalContainer-Assign');
  if ($ovl.length) $ovl.removeClass('active');
  if ($dlg.length) $dlg.removeClass('active');
  document.body.style.overflow = '';
  const $s = document.getElementById('searchInput-Assign');
  if ($s) $s.value = '';
}

// ─────────────────────────────────────────────────────────────
// Re-Imburse-Bill.js – Refactored
// ─────────────────────────────────────────────────────────────
let RIEmployees = [];
let RIProvider  = [];
let dtRIData    = null;

$(document).ready(function () {
  RIFillYear(); RIGetData();
  $(document).on('click', '#btnOpenRIEmployee', function () { RIFillEmployee(); $('#modalRIEmployee').modal('show'); });
  $(document).on('click', '#btnSearch', function () { RISearch(); });
  $(document).on('click', '#btnSave',   function () { RISaveChanges(); });
  $(document).on('click', '#btnCancel', function () { RIClear(); });
  $('#btnSave').hide();
});

function RIGetData() {
  TIS.ajax({
    url: '../../Bill/GetSearchData', data: { IsStatus: 'false' },
    success: function (result) {
      RIEmployees = result.EmpList     || [];
      RIProvider  = result.ProviderList || [];
      RIFillProvider();
    }
  });
}

function RIFillYear() {
  const $d = $('#cmbYear').empty().append('<option value="">Select Year</option>');
  for (let i = 2024; i <= 2030; i++) $d.append($('<option>').val(i).text(i));
}

function RIFillProvider() {
  const $d = $('#cmbProvider').empty().append('<option value="">Select Provider</option>');
  (RIProvider || []).forEach(function (p) { $d.append($('<option>').val(p.ID).text(p.NAME)); });
}

function RIFillEmployee() {
  if ($.fn.DataTable.isDataTable('#grdRIEmployee')) $('#grdRIEmployee').DataTable().destroy();
  TIS.makeTable('#grdRIEmployee', [{ data: 'EmpId', title: 'EID' }, { data: 'EmpName', title: 'Name' }, { data: 'EmpNo', title: 'No.' }], RIEmployees);
  TIS.onRowSelect($('#grdRIEmployee').DataTable(), function (row) {
    $('#hidEmp').val(row.EmpId); $('#btnOpenRIEmployee').text(row.EmpName + ' – ' + row.EmpNo);
    $('#modalRIEmployee').modal('hide');
  });
}

function RISearch() {
  const Search = {
    Month: $('#cmbMonth').val() || 0, Year: $('#cmbYear').val() || 0,
    Provider: $('#cmbProvider').val() || 0, UID: $('#hidEmp').val() || 0
  };
  TIS.ajax({
    type: 'POST', url: '../../Bill/SearchCloseBill',
    data: JSON.stringify({ Search: Search }),
    success: function (result) { RIFillGrid(result.dtData); $('#grdData').show(); $('#btnSave').show(); }
  });
}

function RIFillGrid(dtData) {
  dtRIData = TIS.makeTable('#grdData',
    [
      { data: 'Id',          title: 'Id',       visible: false },
      { data: 'BillDate',    title: 'Bill Date', render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
      { data: 'Mobile',      title: 'Mobile' },
      { data: 'EmpName',     title: 'Employee Name' },
      { data: 'ManagerName', title: 'Manager Name' },
      { data: 'TotalAmount', title: 'Amount' }
    ], dtData || [], { select: { style: 'multi' } }
  );
}

function RISaveChanges() {
  const BillID = [];
  if (dtRIData) dtRIData.rows({ selected: true }).every(function () { BillID.push(this.data().Id); });
  if (!BillID.length) { alert('Select At Least One Record'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Bill/ReimbursingBill',
    data: JSON.stringify({ Bill: { BillID: BillID } }),
    success: function (result) { alert(result.Message); RIClear(); }
  });
}

function RIClear() {
  ['#cmbMonth','#cmbYear','#cmbProvider'].forEach(function (s) { $(s).val(''); });
  $('#hidEmp').val('');
  if (dtRIData) { dtRIData.rows({ selected: true }).deselect(); $('#grdData').hide(); }
  $('#btnSave').hide();
}
