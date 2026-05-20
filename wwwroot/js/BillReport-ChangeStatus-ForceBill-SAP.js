/**
 * BillReport.js  – Refactored (Bootstrap 5, DataTables, no jqxWidgets)
 */

let BillReportCompanies  = [];
let BRselectedYear    = 0;
let BRselectedMonth   = 0;
let BRselectedStatus  = 0;
let BRselectedCompany = 0;

let dtBillReport = null;

$(document).ready(function () {
  $('#cmbMonth').val('0');

  $('#cmbMonth').on('change', function () { BRselectedMonth  = $(this).val(); });
  $('#cmbStatus').on('change', function () { BRselectedStatus = $(this).val(); });
  $('#cmbCompany').on('change', function () {
    BRselectedCompany = $(this).val();
    $('#hidCompany').val(BRselectedCompany);
  });

  $(document).on('click', '#btnSearch', function () { BillSearch(); });
  $(document).on('click', '#btnCancel', function () { BillClear(); });
  $(document).on('click', '#btnBillReportExport', function (e) {
    e.preventDefault(); BillExportToExcel();
  });

  BillFillYear();
  GetCompanyList();

  if ($('#isFinanceRoleUser').val() === '1') {
    $('#tdCompanyDropdown, #tdCompanylbl').hide();
  } else {
    $('#tdCompanyDropdown, #tdCompanylbl').show();
  }
});

function GetCompanyList() {
  TIS.ajax({
    url: '../../BillReport/GetReportFiltersData',
    success: function (result) {
      BillReportCompanies = result.CompanyList || [];
      BillFillCompany();
    }
  });
}

function BillFillCompany() {
  const $d = $('#cmbCompany').empty().append('<option value="">Select Company</option>');
  BillReportCompanies.forEach(function (c) {
    $d.append($('<option>').val(c.ID).text(c.COMPANY));
  });
}

function BillFillYear() {
  const $d = $('#cmbYear').empty().append('<option value="">Select Year</option>');
  for (let i = 2020; i <= 2030; i++) $d.append($('<option>').val(i).text(i));
}

function BillSearch() {
  const Search = {
    Month: BRselectedMonth,
    Year:  $('#cmbYear').val() || 0,
    Status: BRselectedStatus,
    CompanyId: BRselectedCompany
  };

  TIS.ajax({
    type: 'POST', url: '../../BillReport/Search',
    data: JSON.stringify({ Search: Search }),
    success: function (result) {
      BillFillGrid(result.dtData);
      $('#grdData').show();
    }
  });
}

function BillFillGrid(dtData) {
  dtBillReport = TIS.makeTable('#grdData',
    [
      { data: 'BILL_ID',          title: 'ID',              visible: false },
      { data: 'EMPLOYEENO',       title: 'Employee No.',    className: 'text-center' },
      { data: 'EMPLOYEENAME',     title: 'Employee Name' },
      { data: 'SUB_NO',           title: 'Mobile' },
      { data: 'SUB_DESC',         title: 'Description' },
      { data: 'ManagerName',      title: 'Manager' },
      { data: 'BILLDATE',         title: 'Bill Date',       render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
      { data: 'TOTALAMOUNT',      title: 'Bill Amount',     render: function (d) { return parseFloat(d||0).toFixed(3); } },
      { data: 'DEDUCTIBLEAMOUNT', title: 'Deductible',      render: function (d) { return parseFloat(d||0).toFixed(3); } },
      { data: 'BUSINESSCHARGES',  title: 'Business Charge', render: function (d) { return parseFloat(d||0).toFixed(3); } },
      { data: 'Company',          title: 'Company' },
      { data: 'PAYROLLCATEGORY',  title: 'Payroll Category' },
      { data: 'BillStatus',       title: 'Bill Status' },
      { data: 'LASTUPDATEDON',    title: 'Last Updated',    render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } }
    ],
    dtData,
    { grouping: false }
  );
}

function BillClear() {
  $('#cmbMonth').val('0');
  $('#cmbYear, #cmbStatus, #cmbCompany').val('');
  $('#hidEmp').val('');
  if (dtBillReport) { dtBillReport.destroy(); $('#grdData').hide(); dtBillReport = null; }
}

function BillExportToExcel() {
  if (dtBillReport) window.saveMyFile(null, 'Bill Status Report.xls', '', 'application/vnd.ms-excel');
}

// ─────────────────────────────────────────────────────────────
// ChangeStatus.js – Refactored
// ─────────────────────────────────────────────────────────────
let CSEmployees = [];
let CSProvider  = [];
let dtCSData    = null;

$(document).ready(function () {
  $(document).on('click', '#btnOpenCSEmployee', function () { CSFillEmployee(); $('#modalCSEmployee').modal('show'); });
  $(document).on('click', '#btnSearch',  function () { CSSearch(); });
  $(document).on('click', '#btnCancel',  function () { location.reload(); });

  CSFillYear();
  CSGetData();
});

function CSGetData() {
  TIS.ajax({
    url: '../../Bill/GetSearchData',
    data: { IsStatus: 'true' },
    success: function (result) {
      CSEmployees = result.EmpList    || [];
      CSProvider  = result.ProviderList || [];
      CSFillProvider(CSProvider);
    }
  });
}

function CSFillYear() {
  const $d = $('#cmbYear').empty().append('<option value="">Select Year</option>');
  for (let i = 2023; i <= 2030; i++) $d.append($('<option>').val(i).text(i));
}

function CSFillProvider(prov) {
  const $d = $('#cmbProvider').empty().append('<option value="">Select Provider</option>');
  (prov || []).forEach(function (p) { $d.append($('<option>').val(p.ID).text(p.NAME)); });
}

function CSFillEmployee() {
  if ($.fn.DataTable.isDataTable('#grdCSEmployee')) $('#grdCSEmployee').DataTable().destroy();
  TIS.makeTable('#grdCSEmployee',
    [
      { data: 'EmpId',   title: 'EID' },
      { data: 'EmpName', title: 'Emp Name' },
      { data: 'EmpNo',   title: 'Emp No' }
    ], CSEmployees
  );
  TIS.onRowSelect($('#grdCSEmployee').DataTable(), function (row) {
    $('#hidEmp').val(row.EmpId);
    $('#btnOpenCSEmployee').text(row.EmpName + ' – ' + row.EmpNo);
    $('#modalCSEmployee').modal('hide');
  });
}

function CSSearch() {
  const Search = {
    Month:    $('#cmbMonth').val() || 0,
    Year:     $('#cmbYear').val()  || 0,
    Provider: $('#cmbProvider').val() || 0,
    Status:   0,
    UID:      $('#hidEmp').val() || 0
  };

  TIS.ajax({
    type: 'POST', url: '../../Bill/Search',
    data: JSON.stringify({ Search: Search }),
    success: function (result) {
      CSFillGrid(result.dtData);
      $('#grdData').show();
    }
  });
}

function CSFillGrid(dtData) {
  dtCSData = TIS.makeTable('#grdData',
    [
      { data: 'Id',         title: 'Id',           visible: false },
      { data: 'BillDate',   title: 'Bill Date',    render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
      { data: 'Mobile',     title: 'Mobile' },
      { data: 'EmpName',    title: 'Employee Name' },
      { data: 'ManagerName',title: 'Manager Name' },
      { data: 'TotalAmount',title: 'Amount',       render: function (d) { return parseFloat(d||0).toFixed(3); } },
      { data: 'StatusName', title: 'Status' },
      {
        data: null, title: 'Change To', orderable: false,
        render: function (d, t, row) {
          return '<button class="btn btn-sm btn-warning btn-status-change" data-id="' + row.Id + '"><i class="fa fa-exchange-alt me-1"></i>Open</button>';
        }
      }
    ],
    dtData
  );

  $(document).on('click', '.btn-status-change', function (e) {
    e.stopPropagation();
    const billId = $(this).data('id');

    Swal.fire({
      title: 'Change Status?', text: "Do you want to change this bill's status to Open?",
      icon: 'question', showCancelButton: true,
      confirmButtonText: 'Yes, Change', cancelButtonText: 'No, Cancel',
      confirmButtonColor: '#3085d6', cancelButtonColor: '#d33'
    }).then(function (r) {
      if (!r.isConfirmed) return;

      Swal.fire({ title: 'Please wait…', text: 'Updating bill status…', allowOutsideClick: false, allowEscapeKey: false, didOpen: function () { Swal.showLoading(); } });

      $.ajax({
        url: '/Bill/ChangeStatus', type: 'POST', data: { billId: billId },
        success: function (response) {
          Swal.close();
          if (response.success) {
            Swal.fire('Updated!', response.message, 'success').then(function () { CSSearch(); });
          } else {
            Swal.fire('Error', response.message, 'error');
          }
        },
        error: function (xhr, status, err) { Swal.fire('Error', err, 'error'); }
      });
    });
  });
}

// ─────────────────────────────────────────────────────────────
// Force-bill.js – Refactored
// ─────────────────────────────────────────────────────────────
$(document).ready(function () {
  // Force bill modal
  $('#btnForceBillOpen').on('click', function () {
    const count = dtForceBill ? dtForceBill.rows({ selected: true }).count() : 0;
    if (count === 0) { _showFBAlert('warning', 'No Selection', 'Please select at least one bill to force.'); return; }
    $('#forceBillModal').modal('show');
  });

  $('#btnForceBill').on('click', function () { ForceBill(); });

  FBFillGrid();
});

let dtForceBill = null;

function FBFillGrid() {
  TIS.ajax({
    url: '../../Bill/GetForceBill',
    success: function (result) {
      dtForceBill = TIS.makeTable('#grdData',
        [
          { data: 'Id',           title: 'Bill ID',   visible: false },
          { data: 'BillDate',     title: 'Bill Date', render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB', { month: 'long', year: 'numeric' }) : ''; } },
          { data: 'EmpName',      title: 'Employee Name' },
          { data: 'ManagerName',  title: 'Manager Name' },
          { data: 'Department',   title: 'Department' },
          { data: 'Mobile',       title: 'Mobile' },
          { data: 'ProviderName', title: 'Provider' },
          { data: 'TotalAmount',  title: 'Total Amount' }
        ],
        result.Bills || [],
        { select: { style: 'multi' } }
      );
    }
  });
}

function ForceBill() {
  $('#forceBillModal').modal('hide');

  const BillID = [];
  if (dtForceBill) {
    dtForceBill.rows({ selected: true }).every(function () {
      BillID.push(this.data().Id);
    });
  }

  if (!BillID.length) { _showFBAlert('warning', 'No Selection', 'Please select at least one bill.'); return; }

  const uid = sessionStorage.getItem('UID');
  const Force = {
    BillID: BillID,
    Status:      $('#cmbStatus').val(),
    CallType:    $('#cmbCallType').val(),
    WavRental:   $('#chkWavRtl').is(':checked'),
    WavBusiness: $('#chkWavBus').is(':checked'),
    Train:       $('#chkAlwTrain').is(':checked'),
    UID:         uid
  };

  TIS.showLoader();
  TIS.ajax({
    type: 'POST', url: '../../Bill/ForceBill',
    data: JSON.stringify({ Bill: Force }),
    success: function () {
      TIS.hideLoader();
      _showFBAlert('success', 'Success', 'Bill Forced Successfully');
      FBClear(); FBFillGrid();
    },
    error: function () {
      TIS.hideLoader();
      _showFBAlert('warning', 'Error', 'Failed to force bill. Please try again.');
    }
  });
}

function FBClear() {
  if (dtForceBill) dtForceBill.rows({ selected: true }).deselect();
  $('#cmbStatus').val('4');
  $('#cmbCallType').val('2');
}

function _showFBAlert(type, title, message) {
  Swal.fire({ title: title, text: message, icon: type === 'warning' ? 'warning' : 'success' });
}

// ─────────────────────────────────────────────────────────────
// SAP-Pending.js – Refactored
// ─────────────────────────────────────────────────────────────
let dtSAPReport = null;

$(document).ready(function () {
  SAPGetReport();

  $(document).on('click', '#btnExportToExcelSAP', function (e) { e.preventDefault(); SAPExportToExcel(); });
  $(document).on('click', '#btnPostSAP',          function (e) { e.preventDefault(); PostSAP(); });
  $(document).on('click', '#btnUpdateSAP',        function (e) { e.preventDefault(); UpdateSAP(); });
});

function SAPGetReport() {
  TIS.ajax({
    url: '../SAP_Pending/GetSAPReport',
    success: function (result) {
      $('#PendingBills').text(result.PendingBills || 0);
      dtSAPReport = TIS.makeTable('#grdReport',
        [
          { data: 'BillDate',          title: 'Bill Date',       render: function (d) { return d ? new Date(d).toLocaleDateString('en-GB') : ''; } },
          { data: 'TelephoneNumber',   title: 'Telephone No.' },
          { data: 'Bill_ID',           title: 'Bill ID',          visible: false },
          { data: 'EMPLOYEENO',        title: 'Employee ID' },
          { data: 'EmployeeName',      title: 'Employee Name' },
          { data: 'ManagerName',       title: 'Line Manager' },
          { data: 'TotalAmount',       title: 'Total Amount' },
          { data: 'BusinessCharges',   title: 'Business Charges' },
          { data: 'PersonalCharges',   title: 'Personal Charges' },
          { data: 'DeductibleAmount',  title: 'Deductible Amount' }
        ],
        result.dtbillDetails || [],
        { select: { style: 'multi' } }
      );
    }
  });
}

function PostSAP() {
  TIS.ajax({
    url: '../SAP_Pending/postSAP',
    success: function (result) { alert(result.Message); }
  });
}

function SAPExportToExcel() {
  if (dtSAPReport) window.saveMyFile(null, 'BAPI Report.xls', '', 'application/vnd.ms-excel');
}

function UpdateSAP() {
  $.alert.open('confirm', 'Are you sure you want to Mark as Posted?', function (btn) {
    if (btn !== 'yes') return;
    const rows = [];
    if (dtSAPReport) {
      dtSAPReport.rows({ selected: true }).every(function () { rows.push(this.data()); });
    }
    TIS.ajax({
      type: 'POST', url: '../SAP_Pending/MarkAsPosted',
      data: JSON.stringify({ value: rows }),
      success: function () {
        SAPGetReport();
        if (dtSAPReport) dtSAPReport.rows({ selected: true }).deselect();
      }
    });
  });
}
