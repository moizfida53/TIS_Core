/**
 * ImportInvoice.js  – Refactored (Bootstrap 5, DataTables, no jqxWidgets)
 * All original logic preserved.
 */

let DataRows   = [];
let Columns;
let Providers  = [];
let ImportData = [];
let DbBased;

let dtUploadHistory = null;
let dtImport        = null;

$(document).ready(function () {
  $('#btnProcess').hide();
  $('#btnSave').hide();

  FillYear();
  FillProvider();
  FillGrid();

  $('#cmbProvider').on('change', function () {
    const provider = $(this).val();
    if (!provider) {
      $('#h1,#h2,#h3,#h4').show();
      $('#btnUpload').hide();
    } else {
      CheckProvider(provider);
    }
  });

  $('#cmbType').on('change', function () {
    $('#img').hide();
    if (this.selectedIndex === 2) DataBase();
    else Excel();
  });

  $('#cmbType').val('');
  $('#SelectType').hide();
  $('#DataBase').hide();
  $('#UpdateDBSetting').hide();
  $('#img').hide();

  // File input change
  $(document).on('change', '#jqxFileUpload', function () {
    const files = this.files;
    if (!files || !files.length) { Swal.fire('Warning!', 'Please select a file to upload.', 'warning'); $('#btnUpload').hide(); }
    else { $('#btnUpload').show(); }
  });

  // Button delegated handlers
  $(document).on('click', '#btnUpload',      function (e) { e.preventDefault(); _doUpload(); });
  $(document).on('click', '#btnProcess',     function (e) { e.preventDefault(); ProcessBill(); });
  $(document).on('click', '#btnSave',        function (e) { e.preventDefault(); SaveChanges(); });
  $(document).on('click', '#btnSubmit',      function (e) { e.preventDefault(); SubmitData(); });
  $(document).on('click', '#btnPrevSetting', function (e) { e.preventDefault(); GetSetting(); });
  $(document).on('click', '#bdClose',        function (e) { e.preventDefault(); closeBillDetailsModal(); });
  $(document).on('click', '#bdSendEmailGoto',function (e) { e.preventDefault(); window.location.href = '../../Import/UnAssigned'; });

  $(document).on('click', '#excelExport', function (e) {
    e.preventDefault();
    if (dtUploadHistory) window.saveMyFile(null, 'import_invoice_data.xls', '', 'application/vnd.ms-excel');
  });
});

function _doUpload() {
  const files = $('#jqxFileUpload')[0].files;
  if (!files || !files.length) { Swal.fire('Warning!', 'Please select a file to upload.', 'warning'); return; }
  const formData = new FormData();
  let file = null;
  for (let i = 0; i < files.length; i++) { file = files[i]; formData.append('fileToUpload', files[i]); }
  $.ajax({
    url: '../../Import/Upload', type: 'POST',
    data: formData, processData: false, contentType: false,
    success: function () { $('#btnUpload').hide(); FillSheet(file); },
    error: function () { Swal.fire('Error!', 'File upload failed.', 'error'); }
  });
}

function FillGrid() {
  TIS.ajax({
    url: '../../Import/GetUploadHistory',
    success: function (result) {
      const UploadList = result.UploadList || [];
      const canDelete  = result.IsDeleteButShow === 1;

      const cols = [
        { data: 'ID',           title: 'ID',           visible: false },
        { data: 'FileName',     title: 'File Name' },
        { data: 'BillDate',     title: 'Bill Date',    render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
        { data: 'UploadDate',   title: 'Upload Date',  render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
        { data: 'ProviderName', title: 'Provider' },
        { data: 'BillAmount',   title: 'Bill Amount',  render: function (d) { return parseFloat(d || 0).toFixed(3); } }
      ];

      if (canDelete) {
        cols.push({
          data: null, title: 'Delete', orderable: false,
          render: function (d, t, row) {
            return '<button class="btn btn-sm btn-danger btnDeleteBill" data-id="' + row.ID +
                   '" data-billdate="' + row.BillDate + '" data-providerid="' + row.ProviderID + '">' +
                   '<i class="fa fa-trash"></i></button>';
          }
        });
      }

      dtUploadHistory = TIS.makeTable('#grdData', cols, UploadList);

      $('#grdData').on('click', '.btnDeleteBill', function () {
        const $btn  = $(this);
        const id    = $btn.data('id');
        const bd    = $btn.data('billdate');
        const pid   = $btn.data('providerid');
        Swal.fire({
          title: 'Are you sure?', text: 'Do you want to delete this bill?',
          icon: 'warning', showCancelButton: true,
          confirmButtonText: 'Yes, delete!', cancelButtonText: 'Cancel',
          confirmButtonColor: '#e74c3c', cancelButtonColor: '#6c757d'
        }).then(function (r) {
          if (!r.isConfirmed) return;
          TIS.ajax({
            url: '../../Import/DeleteBill',
            data: { ID: id, BillDate: new Date(bd).toISOString().split('T')[0], ProviderID: pid },
            success: function (res) {
              Swal.fire(res.myMessage === 'succ'
                ? { title: 'Success!', text: 'Bill Deleted Successfully', icon: 'success' }
                : { title: 'Error!', text: 'Cannot complete transaction, contact Admin', icon: 'error' });
              FillGrid();
            }
          });
        });
      });
    }
  });
}

function FillSheet(fileInput) {
  if (!fileInput) return;
  const fileName = fileInput.name;
  $('#lblFileName').html(fileName);
  TIS.ajax({
    url: '../../Import/FillSheet', data: { FileName: fileName },
    success: function (result) {
      const $cmb = $('#cmbSheet').empty().append('<option value="">Select Sheet</option>');
      (result.dtSheet || []).forEach(function (s) {
        $cmb.append($('<option>').val(s.SheetName).text(s.SheetName));
      });
    },
    error: function () { Swal.fire('Error!', 'Failed to load sheets', 'error'); }
  });
}

function FillYear() {
  const $y = $('#cmbYear').empty().append('<option value="">Select Year</option>');
  for (let i = 2022; i <= 2030; i++) $y.append($('<option>').val(i).text(i));
  $y.val('');
}

function FillProvider() {
  TIS.ajax({
    url: '../../Admin/GetProvider',
    success: function (result) {
      const providers = result.ProviderList || [];
      ['#cmbProvider', '#cmbProvider2'].forEach(function (sel) {
        const $d = $(sel).empty().append('<option value="">Select Provider</option>');
        providers.forEach(function (p) { $d.append($('<option>').val(p.ID).text(p.NAME)); });
      });
    },
    error: function () { Swal.fire('Error!', 'Failed to load providers', 'error'); }
  });
}

function SubmitData() {
  const month    = $('#cmbMonth').val();
  const year     = $('#cmbYear').val();
  const provider = $('#cmbProvider').val();

  if (!month || month === '0') { Swal.fire('Warning!', 'Please Select Month', 'warning'); return; }
  if (!year)  { Swal.fire('Warning!', 'Please Select Year', 'warning'); return; }
  if (!provider) { Swal.fire('Warning!', 'Please Select Provider', 'warning'); return; }

  let sheetText = '';
  if (DbBased === 'False') {
    const sheetValue = $('#cmbSheet').val();
    if (!sheetValue) { Swal.fire('Warning!', 'Please Select Sheet', 'warning'); return; }
    sheetText = $('#cmbSheet option:selected').text();
  }

  // Duplicate check
  if (dtUploadHistory) {
    const yr = parseInt(year), mo = parseInt(month);
    const lastDay = new Date(yr, mo, 0);
    const lastStr = lastDay.toLocaleDateString('en-GB');
    let dup = false;
    dtUploadHistory.rows().every(function () {
      const d = this.data();
      if (new Date(d.BillDate).toLocaleDateString('en-GB') === lastStr &&
          String(d.ProviderID) === String(provider)) dup = true;
    });
    if (dup) { Swal.fire('Info', 'Bill Already Imported', 'info'); return; }
  }

  TIS.ajax({
    url: '../../Import/UploadFile',
    data: { FileName: $('#lblFileName').html(), SheetName: sheetText,
            Month: month, Year: year, ProviderID: provider, DbBased: DbBased },
    success: function (result) {
      $('#lblBillAmount').html(result.BillAmount);
      ImportData = result.gridData;
      if (ImportData && ImportData.length > 0) {
        FillImport(); $('#btnSave').show(); $('#btnReset').show();
      } else {
        $('#btnUpload').hide(); $('#btnReset').show(); $('#btnProcess').show();
      }
    }
  });
}

function FillImport() {
  dtImport = TIS.makeTable('#grdImport',
    [
      { data: 'ID',          title: 'ID' },
      { data: 'SUB_NO',      title: 'SUB_NO' },
      { data: 'BILLDATE',    title: 'BILLDATE',  render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
      { data: 'CALLDATE',    title: 'CALLDATE' },
      { data: 'TRANS_TYPE',  title: 'TRANS_TYPE' },
      { data: 'DESCRIPTION', title: 'DESCRIPTION' },
      { data: 'AMOUNT',      title: 'AMOUNT' },
      { data: 'DURATION',    title: 'DURATION' },
      { data: 'CALLTIME',    title: 'CALLTIME' }
    ],
    ImportData,
    { editable: false }
  );
}

function SaveChanges() {
  Swal.fire({
    title: 'Are you sure?', text: 'Do you want to save these changes?',
    icon: 'question', showCancelButton: true,
    confirmButtonText: 'Yes, save!', cancelButtonText: 'Cancel'
  }).then(function (r) { if (r.isConfirmed) performSaveChanges(); });
}

function performSaveChanges() {
  DataRows.forEach(function (rowdata) {
    const CallDate = new Date(rowdata.CALLDATE).toISOString().split('T')[0];
    TIS.ajax({
      url: '../../Import/UpdateImport',
      data: $.extend({}, rowdata, { CALLDATE: CallDate }),
      success: function (result) {
        ImportData = result.dtImp;
        if (ImportData && ImportData.length > 0) {
          FillImport();
        } else {
          if (dtImport) { dtImport.destroy(); $('#grdImport').empty(); }
          $('#btnSave').hide(); $('#btnUpload').hide(); $('#btnReset').show(); $('#btnProcess').show();
          Swal.fire('Success!', 'Changes Saved Successfully', 'success');
        }
      }
    });
  });
}

function ProcessBill() {
  TIS.ajax({
    url: '../../Import/ProcessBill',
    data: { DbBased: DbBased },
    success: function (result) {
      if (result && result.Message && result.Message.toLowerCase() === 'succ') {
        const bd = result.BillDetails || {};
        showBillDetailsModal({
          billedNotInSystem:      bd.BilledButNotInSystem            || { CountOfBills: 0, TotalAmount: 0 },
          inSystemNotAssigned:    bd.InSystemButNotAssigned          || { CountOfBills: 0, TotalAmount: 0 },
          assignedOutsideDates:   bd.AssignedButOutsideValidDates    || { CountOfBills: 0, TotalAmount: 0 }
        });
      } else {
        Swal.fire('Error!', 'Cannot complete transaction, contact Admin', 'error');
      }
      ClearImport(); FillGrid();
    }
  });
}

function ClearImport() {
  ['#btnProcess', '#btnUpload', '#btnSave', '#btnReset'].forEach(function (s) { $(s).hide(); });
  ['#cmbMonth', '#cmbYear', '#cmbProvider', '#cmbSheet'].forEach(function (s) { $(s).val(''); });
  $('#lblFileName, #lblBillAmount').html('');
  $('#jqxFileUpload').val('');
}

function CheckProvider(provider) {
  TIS.ajax({
    type: 'POST', url: '../../Import/CheckProvider',
    data: JSON.stringify({ value: { Provider: provider } }),
    success: function (result) {
      DbBased = result.DbBased;
      if (DbBased === 'True') { $('#h1,#h2,#h3,#h4').hide(); $('#btnUpload').show(); }
      else { $('#h1,#h2,#h3,#h4').show(); $('#btnUpload').hide(); }
    }
  });
}

function GetSetting() {
  const item = $('#cmbProvider2').val();
  if (!item) { TIS.notify($('#cmbProvider2'), 'Please Select Provider'); return; }
  TIS.ajax({
    url: '../../Import/GetSetting', data: { Provider: item },
    success: function (result) {
      const Setting = result.dtCol;
      if (result.dtDBCol) { GetDBSetting(result.dtDBCol); }
      else {
        $('#SelectFile').show(); $('#DataBase').hide();
        $('#cmbType').prop('selectedIndex', 1);
        const src = [Setting.Col1,Setting.Col2,Setting.Col3,Setting.Col4,Setting.Col5,Setting.Col6,Setting.Col7,Setting.Col8];
        ['#dd1','#dd2','#dd3','#dd4','#dd5','#dd6','#dd7','#dd8'].forEach(function (id, i) {
          bindDropdown($(id), src, i);
        });
      }
    }
  });
}

function bindDropdown($dropdown, options, selectedIndex) {
  $dropdown.empty().append('<option value="">Select Column</option>');
  (options || []).forEach(function (col, i) {
    $dropdown.append($('<option>').val(col).text(col).prop('selected', i === selectedIndex));
  });
}

function GetDBSetting(Data) {
  $('#DataBase').show(); $('#SelectFile').hide();
  $('#cmbType').prop('selectedIndex', 2);
  const src = [Data.Col1,Data.Col2,Data.Col3,Data.Col4,Data.Col5,Data.Col6,Data.Col7,Data.Col8];
  $('#txtDataBase').val(Data.dbConstr);
  $('#cmbViews').val(Data.dbTableName);
  ['#dd1','#dd2','#dd3','#dd4','#dd5','#dd6','#dd7','#dd8'].forEach(function (id, i) {
    bindDropdown($(id), src, i);
  });
}

function Excel() { $('#SelectFile').show(); $('#DataBase').hide(); $('#UpdateSetting').show(); $('#UpdateDBSetting').hide(); }
function DataBase() { $('#SelectFile').hide(); $('#UpdateSetting').hide(); $('#DataBase').show(); $('#UpdateDBSetting').show(); }

function UpdateSetting() {
  const vals = _collectSettingVals();
  if (!vals) return;
  Swal.fire({ title: 'Are you sure?', text: 'Do you want to update these settings?', icon: 'question', showCancelButton: true, confirmButtonText: 'Yes, update!' })
    .then(function (r) { if (r.isConfirmed) performUpdateSetting(vals); });
}

function performUpdateSetting(vals) {
  TIS.ajax({
    type: 'POST', url: '../../Import/UpdateSetting',
    data: JSON.stringify({ Clm: vals }),
    success: function (result) {
      ClearSettings();
      Swal.fire('Success!', result.Message || 'Settings Updated Successfully', 'success');
    },
    error: function () { Swal.fire('Error!', 'Failed to update settings', 'error'); }
  });
}

function _collectSettingVals() {
  const item = $('#cmbProvider2').val();
  if (!item) { TIS.notify($('#cmbProvider2'), 'Please Select Provider'); return null; }
  const ids = ['#dd1','#dd2','#dd3','#dd4','#dd5','#dd6','#dd7','#dd8'];
  const labels = ['Telephone No','Bill Date','Transaction Date','Call Type','Destination No','Time of Call','Duration (Sec)','Amount (KD)'];
  const clm = { Provider: item };
  for (let i = 0; i < ids.length; i++) {
    const v = $(ids[i]).val();
    if (!v) { TIS.notify($(ids[i]), 'Please Select ' + labels[i]); return null; }
    clm['Col' + (i + 1)] = v;
  }
  return clm;
}

function ClearSettings() {
  ['#dd1','#dd2','#dd3','#dd4','#dd5','#dd6','#dd7','#dd8','#cmbSheet2','#cmbProvider2','#cmbViews']
    .forEach(function (s) { $(s).empty().val(''); });
  $('#lblFileName2').html('');
  $('#cmbType').val('');
  $('#txtDataBase').val('');
  $('#img').hide();
}

function UpdateDBSetting() {
  const vals = _collectSettingVals();
  if (!vals) return;
  const db = $('#txtDataBase').val();
  const tn = $('#cmbViews').val();
  if (!db) { TIS.notify($('#txtDataBase'), 'Please Select Connection String'); return; }
  if (!tn) { TIS.notify($('#cmbViews'), 'Please Select Table Name'); return; }
  Swal.fire({ title: 'Are you sure?', text: 'Do you want to update database settings?', icon: 'question', showCancelButton: true, confirmButtonText: 'Yes, update!' })
    .then(function (r) { if (r.isConfirmed) performUpdateDBSetting($.extend(vals, { dbConstr: db, dbTableName: tn })); });
}

function performUpdateDBSetting(clm) {
  TIS.ajax({
    type: 'POST', url: '../../Import/UpdateDBSetting',
    data: JSON.stringify({ Clm: clm }),
    success: function (result) {
      ClearSettings();
      Swal.fire('Success!', result.Message || 'Database Settings Updated Successfully', 'success');
    },
    error: function () { Swal.fire('Error!', 'Failed to update database settings', 'error'); }
  });
}

function TestConn() {
  $('#img').hide();
  const db = $('#txtDataBase').val();
  if (!db) { TIS.notify($('#txtDataBase'), 'Please Select Connection String'); return; }
  TIS.ajax({
    type: 'POST', url: '../../Import/TestConn',
    data: JSON.stringify({ value: { dbConstr: db } }),
    success: function (result) {
      if (result.Error) {
        $('#img').show().html('<img src="../../images/Cross-Anim.gif">');
        Swal.fire('Error!', result.Error, 'error');
      } else {
        $('#img').show().html('<img src="../../images/Tick-Anim.gif">');
        const $v = $('#cmbViews').empty().append('<option value="">Select View</option>');
        (result.dtViews || []).forEach(function (p) { $v.append($('<option>').val(p).text(p)); });
        Swal.fire('Success!', 'Connection Successful', 'success');
      }
    }
  });
}

function showBillDetailsModal(details) {
  $('#billDetailsOverlay').remove();
  const billed   = details.billedNotInSystem    || { CountOfBills: 0, TotalAmount: 0 };
  const inSystem = details.inSystemNotAssigned  || { CountOfBills: 0, TotalAmount: 0 };
  const assigned = details.assignedOutsideDates || { CountOfBills: 0, TotalAmount: 0 };

  const html = `<div id="billDetailsOverlay">
    <div id="billDetailsModal">
      <h3>Bill loaded successfully! Summary of Un-Assigned Bills</h3>
      <table id="billDetailsTable">
        <tr><td><strong>Unregistered Mobile Numbers:</strong></td>
            <td style="text-align:right">Count: ${billed.CountOfBills||0}</td>
            <td style="text-align:right">Amount(kd): ${billed.TotalAmount}</td></tr>
        <tr><td><strong>Mobile Number not Assigned to any User:</strong></td>
            <td style="text-align:right">Count: ${inSystem.CountOfBills||0}</td>
            <td style="text-align:right">Amount(kd): ${inSystem.TotalAmount}</td></tr>
        <tr><td><strong>Assigned but outside valid Dates</strong></td>
            <td style="text-align:right">Count: ${assigned.CountOfBills||0}</td>
            <td style="text-align:right">Amount(kd): ${assigned.TotalAmount}</td></tr>
      </table>
      <div id="billDetailsBtns">
        <button id="bdSendEmail" class="bd-btn bd-btn-primary">Send Email</button>
        <button id="bdSendEmailGoto" class="bd-btn bd-btn-secondary">Goto Unassigned Bills</button>
        <button id="bdClose" class="bd-btn bd-btn-close">Close</button>
      </div>
    </div>
  </div>`;

  $('body').append(html);
  $('#billDetailsOverlay').hide().fadeIn(150);

  const payload = { BilledButNotInSystem: billed, InSystemButNotAssigned: inSystem, AssignedButOutsideValidDates: assigned };

  $(document).on('click', '#bdSendEmail', function () {
    TIS.ajax({
      type: 'POST', url: '../../Import/SendEmail',
      data: JSON.stringify({ BillDetails: payload }),
      success: function (result) {
        if (result && (result.Success || result.success || (result.Message && result.Message.toLowerCase() === 'succ')))
          Swal.fire('Success!', 'Email Sent Successfully', 'success');
        else
          Swal.fire('Error!', 'Failed to send email', 'error');
      },
      error: function () { Swal.fire('Error!', 'Failed to send email', 'error'); }
    });
  });
}

function closeBillDetailsModal() {
  $('#billDetailsOverlay').fadeOut(150, function () { $(this).remove(); });
}
