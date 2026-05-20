// ============================================================
// TIS - Telecom Invoicing System | myJS.js (Refactored)
// Removed: jqxWidgets | Added: DataTables + Bootstrap + AJAX
// ============================================================

'use strict';

// ─── Global State ──────────────────────────────────────────
var arrovalItem;
var bc, pc, ac, uc;
var blim, alim, plim;
var isbus, isper, HidePer;
var myPart = 1;
var GBillId = 0;
var attemp = 0;
var hardSelect = 0;
var itemData = [];
var Settings = {};
var currentValue = 0;
var employees;
var uid;
var AppBills;
var ArcBills;
var ExName;
var CName;
var myBillDet = [];
var myBills = [];
var myAB = [];
var myABB = [];
var DepartmentBillDet = [];
let SelectedtbIndex = 1;

// DataTable instances
var dtMaster = null;
var dtDetails = null;
var dtApprBills = null;
var dtApprDet = null;
var dtArcBills = null;
var dtDeptBills = null;
var dtDelegate = null;
var dtDataRoaming = null;

// ── Page Init ─────────────────────────────────────────
$(document).ready(function () {

    uid = 1;

    // Admin / Role visibility
    var roleId = '3';
    var adminRoleId = '3';
    if (roleId == '3' || roleId == '8' || roleId == '4') {
        $("#btnAdmin").show();
        $("#DataRoaming2").show();
        $("#DataRoamingTab").show();
        $('#chkMyBillsOnly').prop('checked', false);
        $("#myBillsFilter").css('display', 'flex');
        $("#aa").show();
    } else {
        if (adminRoleId == '3' || adminRoleId == '8' || roleId == '4') {
            $("#btnAdmin").show();
            $("#DataRoaming2").show();
            $("#DataRoamingTab").show();
        } else {
            $("#btnAdmin").hide();
            $("#DataRoaming2").hide();
        }
        $('#chkMyBillsOnly').prop('checked', false);
        $("#myBillsFilter").hide();
        $("#aa").hide();
    }

    $("#btnAdmin").off('click').on('click', function () { OpenAdmin(); });

    // Load data
    IndexLoad();
    GetDataRoaming();


    // Session tab restore
    var selTabIndex = window.sessionStorage['SelectedTabIndex'];
    if (selTabIndex > 0) {
        window.sessionStorage['SelectedTabIndex'] = 1;
        displayTabDetails(selTabIndex);
    } else if ($('#selectedTabId').val() > 0) {
        displayTabDetails($('#selectedTabId').val());
    }

    // Employee picker trigger
    $('#delegateModal').on('show.bs.modal', function () { GetDelegate(); });
    $('#employeePickerModal').on('show.bs.modal', function () { getEmpList(); });

    hideLoader();
});

// AJAX loader integration
$(document).ajaxStart(function () { showLoader(); })
    .ajaxComplete(function () { hideLoader(); })
    .ajaxStop(function () { hideLoader(); });

// ─── Loader ─────────────────────────────────────────────────
function showLoader() {
    $('#loading').show();
    $('#loaderDiv').show();
}

function hideLoader() {
    $('#loading').hide();
    $('#loaderDiv').hide();
}

// ─── Print / Archive Report ─────────────────────────────────
function getMyArcBill(arcbid) {
    $.ajax({
        type: "GET",
        cache: false,
        url: "/Ajax/getReportBillArchive",
        data: { billId: arcbid },
        contentType: "application/json; charset=utf-8",
        dataType: "json",
        success: function (result) {
            var myVariable = '';
            var myVariable1 = '';
            var tAmt = 0;
            var GAmt = 0;
            myVariable1 += buildArcHeader(result.archiveBill);
            for (var i = 0; i < result.trans.length; i++) {
                var currentGroup = result.trans[i];
                tAmt = 0;
                myVariable += buildReportHeader(currentGroup);
                for (var j = 0; j < result.rptBill.length; j++) {
                    var currentItem = result.rptBill[j];
                    if (currentItem.TransType == currentGroup.strTrans) {
                        tAmt += currentItem.amount;
                        GAmt += currentItem.amount;
                        myVariable += buildReportRow(currentItem);
                    }
                }
                myVariable += buildSubTotal(tAmt.toFixed(3));
            }
            myVariable += buildGrandTotal(GAmt.toFixed(3));
            $("#myBillTableArc").html(myVariable);
            var gridContent = myVariable1 + $("#finalHtmlArc").html();
            printWindow(gridContent);
        }
    });
}

function getDepartmentBill(departmentBillid) {
    $.ajax({
        type: "GET",
        cache: false,
        url: "/Ajax/getReportBillDepartment",
        data: { billId: departmentBillid },
        contentType: "application/json; charset=utf-8",
        dataType: "json",
        success: function (result) {
            var myVariable = '', myVariable1 = '', tAmt = 0, GAmt = 0;
            myVariable1 += buildArcHeader(result.archiveBill);
            for (var i = 0; i < result.trans.length; i++) {
                var currentGroup = result.trans[i];
                tAmt = 0;
                myVariable += buildReportHeader(currentGroup);
                for (var j = 0; j < result.rptBill.length; j++) {
                    var currentItem = result.rptBill[j];
                    if (currentItem.TransType == currentGroup.strTrans) {
                        tAmt += currentItem.amount;
                        GAmt += currentItem.amount;
                        myVariable += buildReportRow(currentItem);
                    }
                }
                myVariable += buildSubTotal(tAmt.toFixed(3));
            }
            myVariable += buildGrandTotal(GAmt.toFixed(3));
            $("#myBillTableArc").html(myVariable);
            var gridContent = myVariable1 + $("#finalHtmlArc").html();
            printWindow(gridContent);
        }
    });
}

function printNew() {
    $.ajax({
        type: "GET",
        cache: false,
        url: "/Ajax/getReportBill",
        data: { billId: GBillId },
        contentType: "application/json; charset=utf-8",
        dataType: "json",
        success: function (result) {
            var myVariable = '', tAmt = 0, GAmt = 0;
            for (var i = 0; i < result.trans.length; i++) {
                var currentGroup = result.trans[i];
                tAmt = 0;
                myVariable += buildReportHeader(currentGroup);
                for (var j = 0; j < result.rptBill.length; j++) {
                    var currentItem = result.rptBill[j];
                    GAmt += currentItem.amount;
                    if (currentItem.transType == currentGroup.strTrans) {
                        tAmt += currentItem.amount;
                        myVariable += buildReportRow(currentItem);
                    }
                }
                myVariable += buildSubTotal(tAmt);
            }
            myVariable += buildGrandTotal(GAmt);
            $("#myBillTable").html(myVariable);
            printWindow($("#finalHtml").html());
        }
    });
}

// ─── Print helpers ──────────────────────────────────────────
function buildArcHeader(bill) {
    if (!bill) return '';
    return `
    <table border="5" style="width:100%;border-spacing:1;">
      <tr><td style="text-align:right;padding:5px;">Employee Name</td><td><b>${bill.EMPLOYEENAME}</b></td>
          <td style="text-align:right;padding:5px;">Mobile Number</td><td><b>${bill.MOBILENO}</b></td></tr>
      <tr><td style="text-align:right;padding:5px;">Provider</td><td><b>${bill.PROVIDER}</b></td>
          <td style="text-align:right;padding:5px;">Bill Month</td><td><b>${bill.BILLDATE}</b></td></tr>
      <tr><td style="text-align:right;padding:5px;">Last Updated</td><td><b>${bill.LASTUPDATEDON}</b></td>
          <td style="text-align:right;padding:5px;">Comments</td><td><b>${bill.COMMENTS}</b></td></tr>
      <tr><td style="text-align:right;padding:5px;">Bill Status</td><td><b>${bill.STATUS}</b></td>
          <td style="text-align:right;padding:5px;">Bill Amount</td><td><b>${bill.TOTALAMOUNT}</b></td></tr>
      <tr><td style="text-align:right;padding:5px;">Allowance Limit</td><td><b>${bill.MONTHLYLIMIT}</b></td>
          <td style="text-align:right;padding:5px;">Business Limit</td><td><b>${bill.BUSSINESSLIMIT}</b></td></tr>
      <tr><td style="text-align:right;padding:5px;">Allowance Charges</td><td><b>${bill.PERSONALLIMITCHARGES}</b></td>
          <td style="text-align:right;padding:5px;">Business Charges</td><td><b>${bill.BUSINESSCHARGES}</b></td></tr>
      <tr><td style="text-align:right;padding:5px;">Personal Charges</td><td><b>${bill.PERSONALCHARGES}</b></td>
          <td style="text-align:right;padding:5px;">Waiver Amount</td><td><b>${bill.WAIVERAMOUNT}</b></td></tr>
      <tr><td style="text-align:right;padding:5px;">Deductable Amount</td><td colspan="3"><b>${bill.DEDUCTIBLEAMOUNT}</b></td></tr>
    </table>`;
}

function buildReportHeader(group) {
    return `<tr>
      <th style="width:15%;font-weight:bold;border-bottom:1pt solid black;text-align:center;">Transaction Type</th>
      <th style="width:10%;font-weight:bold;border-bottom:1pt solid black;text-align:center;">Subscrb No.</th>
      <th style="width:10%;font-weight:bold;border-bottom:1pt solid black;text-align:center;">Call Date</th>
      <th style="width:25%;font-weight:bold;border-bottom:1pt solid black;text-align:center;">Description</th>
      <th style="width:10%;font-weight:bold;border-bottom:1pt solid black;text-align:center;">Duration</th>
      <th style="width:15%;font-weight:bold;border-bottom:1pt solid black;text-align:center;">Call Type</th>
      <th style="width:10%;font-weight:bold;border-bottom:1pt solid black;text-align:center;">Amount</th>
    </tr>`;
}

function buildReportRow(item) {
    return `<tr>
      <td style="width:15%;text-align:center;">${item.transType || ''}</td>
      <td style="width:10%;text-align:center;">${item.callTime || ''}</td>
      <td style="width:10%;text-align:center;">${item.callDate || ''}</td>
      <td style="width:25%;text-align:center;">${item.description || ''}</td>
      <td style="width:10%;text-align:center;">${item.duration || ''}</td>
      <td style="width:15%;text-align:center;">${item.callType || ''}</td>
      <td style="width:10%;text-align:center;">${item.amount || ''}</td>
    </tr>`;
}

function buildSubTotal(tot) {
    return `<tr><td></td><td></td><td></td><td></td><td></td><td></td>
    <td style="width:15%;text-align:center;font-weight:bold;border-top:1pt solid black;border-bottom:1pt solid black">${tot}</td></tr>`;
}

function buildGrandTotal(gTot) {
    return `<tr><td></td><td></td><td></td><td></td><td></td><td></td>
    <td style="width:15%;text-align:center;font-weight:bold;border-top:1pt solid black;border-bottom:1pt solid black">${gTot}</td></tr>`;
}

function printWindow(content) {
    var newWindow = window.open('', '', 'width=900, height=950, scrollbars=1, top=1, left=1');
    var doc = newWindow.document.open();
    doc.write('<!DOCTYPE html><html><head><meta charset="utf-8"/><title>My Bill</title></head><body>' + content + '</body></html>');
    doc.close();
    newWindow.print();
}

// ─── Approval Window ────────────────────────────────────────
function openWindow(billid) {
    getApprovalBill(billid);
}

function getApprovalBill(billid) {
    $.ajax({
        type: "GET",
        cache: false,
        url: "/Ajax/getBillDetailsAppr",
        data: { id: billid, type: 1 },
        success: function (result) {
            setDataSourceGridApproval(result.bill_details);
            var modal = new bootstrap.Modal(document.getElementById('approvalDetailModal'));
            modal.show();
        }
    });
}

// ─── DoApprove ──────────────────────────────────────────────
function DoApprove(opt) {
    var myids = [];
    var selectedRows = [];
    if (dtApprBills) {
        dtApprBills.rows('.selected').every(function () {
            selectedRows.push(this.data());
        });
    }
    if (selectedRows.length === 0) { return; }

    for (var ii = 0; ii < selectedRows.length; ii++) {
        var selectedRowData = selectedRows[ii];
        for (var y = 0; y < myAB.length; y++) {
            var myim = myAB[y];
            if (myim.billId == selectedRowData.billId) {
                if ((myim.aComments == "" || myim.aComments.toString().trim() == "") && opt == 1) {
                    Swal.fire({ icon: 'error', title: 'Info Needed', text: 'Please Enter Comments for Rejection' });
                    return;
                }
                myids.push({ ID: selectedRowData.billId, Comm: myim.aComments });
                break;
            }
        }
    }

    var obji = { callLogs: myids, OPT: opt, UID: uid };
    $.ajax({
        type: "POST",
        cache: false,
        url: "/Ajax/ApproveBills",
        contentType: 'application/json',
        data: JSON.stringify(obji),
        success: function (result) {
            AppBills = result;
            setDataSourceApproval(result);
        }
    });
    $.ajax({
        type: "POST",
        cache: false,
        url: "/Ajax/SendEmail",
        data: JSON.stringify(obji),
        contentType: "application/json; charset=utf-8",
        dataType: "json",
        success: function () {
            Swal.fire({ icon: 'success', title: 'Success', text: 'Bill Processed Successfully', timer: 1500 });
        }
    });
}

// ─── Approval Detail Grid ───────────────────────────────────
function setDataSourceGridApproval(bill_details) {
    myBillDet = bill_details;
    if (dtApprDet) { dtApprDet.destroy(); dtApprDet = null; }
    $('#tblApprDet tbody').empty();

    var rows = '';
    (bill_details || []).forEach(function (r) {
        var ctLabel = r.callType == 1 ? 'Business' : r.callType == 2 ? 'Personal' : r.callType == 3 ? 'Allowance' : '';
        rows += `<tr>
          <td data-label="Call Date">${formatDate(r.callDate)}</td>
          <td data-label="Call Time">${formatTime(r.callTime)}</td>
          <td data-label="Trans Type">${r.transType || ''}</td>
          <td data-label="Description">${r.description || ''}</td>
          <td data-label="Duration">${r.duration || ''}</td>
          <td data-label="Amount" class="text-end">${parseFloat(r.amount || 0).toFixed(3)}</td>
          <td data-label="Call Type">${ctLabel}</td>
          <td data-label="Comment">${r.comment || ''}</td>
        </tr>`;
    });
    $('#tblApprDet tbody').html(rows);

    dtApprDet = $('#tblApprDet').DataTable({
        responsive: false,
        pageLength: 10,
        order: [[0, 'asc']],
        destroy: true,
        language: { search: '<i class="fa fa-search"></i>', searchPlaceholder: 'Search...' }
    });
}

// ─── Archived Bills Grid ────────────────────────────────────
function setDataSourceArchived(mybill) {
    myBillDet = mybill.dtBills || [];
    if (dtArcBills) { dtArcBills.destroy(); dtArcBills = null; }
    $('#tblArcBills tbody').empty();

    var rows = '';
    myBillDet.forEach(function (r) {
        rows += `<tr>
          <td data-label="Bill Date">${formatMonthYear(r.billDate)}</td>
          <td data-label="Provider">${r.provider || ''}</td>
          <td data-label="Employee Name">${r.employeeName || ''}</td>
          <td data-label="Mobile">${r.mobile || ''}</td>
          <td data-label="Amount" class="text-end">${parseFloat(r.totalAmount || 0).toFixed(3)}</td>
          <td data-label="Currency">${r.currency || ''}</td>
          <td data-label="Deduction" class="text-end">${parseFloat(r.deductable || 0).toFixed(3)}</td>
          <td data-label="Last Update">${r.lastUpdate || ''}</td>
          <td data-label="Status">${r.status || ''}</td>
          <td data-label="Action" class="text-center">
            <button class="btn btn-sm btn-outline-primary" onclick="getMyArcBill(${r.billId})">
              <i class="fa fa-print me-1"></i>View
            </button>
          </td>
        </tr>`;
    });
    $('#tblArcBills tbody').html(rows);

    dtArcBills = $('#tblArcBills').DataTable({
        responsive: false, pageLength: 10, destroy: true,
        language: { search: '<i class="fa fa-search"></i>', searchPlaceholder: 'Search...' }
    });

    var rowscounts = myBillDet.length;
    $('#lblBillsHistoryCnt').text(rowscounts);
    $('#lblBillsHistory').html(rowscounts);
}

// ─── Department Bills Grid ──────────────────────────────────
function setDataSourceDepartmentBill(DepartmentBill) {
    DepartmentBillDet = DepartmentBill.dtBills || [];
    if (dtDeptBills) { dtDeptBills.destroy(); dtDeptBills = null; }
    $('#tblDeptBills tbody').empty();

    var rows = '';
    DepartmentBillDet.forEach(function (r) {
        rows += `<tr>
          <td data-label="Bill Date">${formatMonthYear(r.billDate)}</td>
          <td data-label="Provider">${r.provider || ''}</td>
          <td data-label="Employee Name">${r.employeeName || ''}</td>
          <td data-label="Mobile">${r.mobile || ''}</td>
          <td data-label="Amount" class="text-end">${parseFloat(r.totalAmount || 0).toFixed(3)}</td>
          <td data-label="Currency">${r.currency || ''}</td>
          <td data-label="Deduction" class="text-end">${parseFloat(r.deductable || 0).toFixed(3)}</td>
          <td data-label="Last Update">${r.lastUpdate || ''}</td>
          <td data-label="Status">${r.status || ''}</td>
        </tr>`;
    });
    $('#tblDeptBills tbody').html(rows);

    dtDeptBills = $('#tblDeptBills').DataTable({
        responsive: false, pageLength: 10, destroy: true,
        language: { search: '<i class="fa fa-search"></i>', searchPlaceholder: 'Search...' }
    });

    var cnt = DepartmentBillDet.length;
    $('#lblBillsDepartmentCnt').text(cnt);
    $('#lblBillsDepartment').html(cnt);
}

// ─── Approval Bills Grid ────────────────────────────────────
function setDataSourceApproval(result) {
    myBills = result.dtBills || [];
    myAB = result.dtBills || [];

    if (dtApprBills) { dtApprBills.destroy(); dtApprBills = null; }
    $('#tblApprBills tbody').empty();

    var rows = '';
    myBills.forEach(function (r) {
        rows += `<tr data-billid="${r.billId}">
          <td data-label="Action" class="text-center">
            <button class="btn btn-sm btn-outline-info" onclick="openWindow(${r.billId})">
              <i class="fa fa-eye"></i>
            </button>
          </td>
          <td data-label="Bill Date">${r.billDate || ''}</td>
          <td data-label="Provider">${r.provider || ''}</td>
          <td data-label="Number">${r.subNo || ''}</td>
          <td data-label="Employee Name">${r.name || ''}</td>
          <td data-label="Bill Amount" class="text-end">${parseFloat(r.total || 0).toFixed(3)}</td>
          <td data-label="Currency">${r.currency || ''}</td>
          <td data-label="Business Limit" class="text-end">${r.businessLimit || ''}</td>
          <td data-label="Business Charges" class="text-end">${parseFloat(r.businessCharges || 0).toFixed(3)}</td>
          <td data-label="Waiver Amount">${r.waiverAmount || ''}</td>
          <td data-label="Emp. Comments">${r.comments || ''}</td>
          <td data-label="Reject Comments"><input type="text" class="form-control form-control-sm appr-comment-input" 
               id="txtComm${r.billId}" value="${r.aComments || ''}" 
               onblur="saveComment(${r.billId})" placeholder="Rejection comment..." /></td>
        </tr>`;
    });
    $('#tblApprBills tbody').html(rows);

    dtApprBills = $('#tblApprBills').DataTable({
        responsive: false, pageLength: 10, destroy: true,
        language: { search: '<i class="fa fa-search"></i>', searchPlaceholder: 'Search...' }
    });

    // Row selection (checkbox-style click)
    $('#tblApprBills tbody').off('click', 'tr').on('click', 'tr', function () {
        $(this).toggleClass('table-primary selected');
    });

    var cnt = myBills.length;
    $('#lblPendingApprovalCnt').text(cnt);
    $('#lblPendingApproval').html(cnt);
}

function saveComment(commentId) {
    if (commentId != 0) {
        for (var i = 0; i < myAB.length; i++) {
            if (myAB[i].BillId === commentId) {
                try { myAB[i].AComments = $('#txtComm' + commentId).val(); } catch (e) { }
            }
        }
    }
    for (var ii = 0; ii < myAB.length; ii++) {
        try { $('#txtComm' + myAB[ii].BillId).val(myAB[ii].AComments); } catch (e) { }
    }
}

// ─── Master Grid (with nested child) ───────────────────────
function setDataSourceGridMaster(result) {
    myBills = result.dtBills || [];

    if (dtMaster) { dtMaster.destroy(); dtMaster = null; }
    $('#tblBillMaster tbody').empty();

    // Remove all existing child rows
    $('#tblBillMaster tbody').find('.bill-child-row').remove();

    var rows = '';
    myBills.forEach(function (r) {
        rows += `<tr class="master-row" data-billid="${r.id}" data-managername="${r.managerName || ''}">
          <td data-label="Toggle" class="text-center expand-toggle" style="cursor:pointer;">
            <i class="fa fa-plus-circle text-primary"></i>
          </td>
          <td data-label="Provider">${r.providerName || ''}</td>
          <td data-label="Date">${formatMonthYear(r.billDate)}</td>
          <td data-label="Employee Name">${r.empName || ''}</td>
          <td data-label="Mobile" class="text-center">${r.mobile || ''}</td>
          <td data-label="Amount" class="text-center">${parseFloat(r.totalAmount || 0).toFixed(3)}</td>
          <td data-label="Currency" class="text-center">${r.currency || ''}</td>
          <td data-label="Last Updated" class="text-center">${r.lastUpdatedOn ? formatDateShort(r.lastUpdatedOn) : ''}</td>
          <td data-label="Comments">${r.comments || ''}</td>
        </tr>`;
    });
    $('#tblBillMaster tbody').html(rows);

    dtMaster = $('#tblBillMaster').DataTable({
        responsive: false,
        searching: false,
        info: false,
        lengthChange: false,
        pageLength: 7,
        destroy: true,
        dom: 'tp',
        order: [[2, 'desc']],
        columnDefs: [{ orderable: false, targets: 0 }],
        language: { search: '<i class="fa fa-search"></i>', searchPlaceholder: 'Search...' }
    });

    var cnt = myBills.length;
    $('#lblPendingIdentificationCnt').text(cnt);
    $('#lblPendingIdentificationCount').html(cnt);

    // ── Expand/Collapse child row on row click ────────────
    $('#tblBillMaster tbody').off('click', 'tr.master-row').on('click', 'tr.master-row', function (e) {
        if ($(e.target).closest('.bill-child-row').length) return;

        var $row = $(this);
        var billId = $row.data('billid');
        var managerName = $row.data('managername');

        // ── Mobile: open full-screen overlay instead ───────
        if (window.innerWidth <= 768) {
            GBillId = billId;
            $('#hdnBillID').val(billId);
            $('#txtManagerName').text(managerName);
            openMobileDetailOverlay(billId + '');
            return;
        }

        // ── Desktop: existing inline child-row logic ───────
        var $existingChild = $row.next('.bill-child-row');

        // Collapse all others
        $('#tblBillMaster tbody tr.bill-child-row').not($existingChild).remove();
        $('#tblBillMaster tbody tr.master-row').not($row).find('.expand-toggle i')
            .removeClass('fa-minus-circle text-danger').addClass('fa-plus-circle text-primary');
        $('#tblBillMaster tbody tr.master-row').not($row).removeClass('table-active');

        if ($existingChild.length > 0) {
            // Toggle off
            $existingChild.remove();
            $row.find('.expand-toggle i').removeClass('fa-minus-circle text-danger').addClass('fa-plus-circle text-primary');
            $row.removeClass('table-active');
        } else {
            // Expand
            $row.addClass('table-active');
            $row.find('.expand-toggle i').removeClass('fa-plus-circle text-primary').addClass('fa-minus-circle text-danger');
            GBillId = billId;
            $('#hdnBillID').val(billId);
            $('#txtManagerName').text(managerName);

            // Insert child placeholder row
            var colCount = $('#tblBillMaster thead tr th').length;
            var $childRow = $(`
              <tr class="bill-child-row">
                <td colspan="${colCount}" class="p-0 border-0">
                  <div class="child-container p-3">
                    <div class="d-flex align-items-center text-muted py-3">
                      <div class="spinner-border spinner-border-sm me-2" role="status"></div>
                      Loading bill details...
                    </div>
                  </div>
                </td>
              </tr>`);
            $row.after($childRow);
            getUBillDetails(billId + '', $childRow);
        }
    });
}

// ─── Bill Details (child) ───────────────────────────────────
function getUBillDetails(billid, $childRow) {
    $.ajax({
        type: "GET",
        cache: false,
        url: "/Ajax/getBillDetails",
        data: { id: billid, type: 0 },
        success: function (result) {
            Settings = result.setting;
            itemData = result.bill_details;
            myABB = result.bill_details;
            if (itemData) {
                for (var k = 0; k < itemData.length; k++) {
                    itemData[k].origCallType = itemData[k].callType;
                }
            }
            console.log(Settings);
            bc = 0.0; pc = 0.0; ac = 0.0; uc = 0.0;
            for (var i = 0; i < itemData.length; i++) {
                var item = itemData[i];
                var ct = parseInt(item.callType + '');
                if (ct == 0) uc += item.amount;
                if (ct == 1) bc += item.amount;
                if (ct == 2) pc += item.amount;
                if (ct == 3) ac += item.amount;
            }

            blim = result.blim;
            plim = result.plim;
            alim = result.mlim;
            isbus = Settings.dedBussinessCharges;
            isper = Settings.dedPersonalCharges;
            HidePer = Settings.hidePersonalLimit;

            var isallow = Settings.hideAllowanceLimit;
            var ispersonal = Settings.hidePersonalLimit;

            if (itemData.length > 0) {
                var childHtml = buildChildContent(result, isallow, ispersonal);
                $childRow.find('.child-container').html(childHtml);
                renderDetailsTable(itemData, $childRow);
                recalcTotals();
            } else {
                $childRow.find('.child-container').html('<p class="text-muted p-3">No bill details found.</p>');
            }
        }
    });
}

function buildChildContent(result, isallow, ispersonal) {
    var allowBlock = isallow ? '' : `
      <div class="bill-section allowance-section">
        <div class="bill-group">
            <div class="bill-group-title">Allowance</div>
            <div class="d-flex gap-3">

                <div class="bill-item">
                    <span class="info-label">Limit</span>
                    <span id="alimit" class="info-value">0.000</span>
                </div>

                <div class="bill-item">
                    <span class="info-label">Charges</span>
                    <span id="alwCharge" class="info-value">0.000</span>
                </div>

                <div class="bill-item">
                    <span class="info-label">Deduction</span>
                    <span id="atot" class="info-value fw-bold">0.000</span>
                </div>

            </div>
        </div>
      </div>`;

    var persBlock = false ? '' : `
      <div class="bill-section personal-section">
        <div class="bill-group">
            <span class="info-label">Personal Deduction</span>
            <span id="ptot" class="info-value fw-bold">0.000</span>
        </div>
      </div>`;

    return `
    <!-- Bill Details Header -->
    <div class="child-header d-flex align-items-center justify-content-between mb-3 px-3 pt-3">
      <div class="d-flex align-items-center gap-2">
        <button class="btn btn-sm btn-outline-secondary d-md-none me-2" onclick="closeChildRow()"><i class="fa fa-arrow-left"></i></button>
        <i class="fa fa-file-invoice text-primary fs-5"></i>
        <h6 class="mb-0 fw-bold text-primary">Bill Details</h6>
      </div>
      <div class="form-check form-switch mb-0">
        <input class="form-check-input" type="checkbox" id="chkLiveTag" role="switch">
        <label class="form-check-label small text-muted" for="chkLiveTag">Live Tag</label>
      </div>
    </div>

    <!-- Info Cards -->
    <div class="bill-info-card mb-3" id='something'>
        <div class="bill-info-container">
        ${allowBlock}
      <div class="bill-section business-section">
        <div class="bill-group">
            <div class="bill-group-title">Business</div>
            <div class="d-flex gap-3">
                <div class="bill-item">
                    <span class="info-label">Limit</span>
                    <span id="blimit" class="info-value">0.000</span>
                </div>

                <div class="bill-item">
                    <span class="info-label">Charges</span>
                    <span id="busCharge" class="info-value">0.000</span>
                </div>

                <div class="bill-item">
                    <span class="info-label">Deduction</span>
                    <span id="btot" class="info-value fw-bold">0.000</span>
                </div>
            </div>
        </div>
      </div>
      ${persBlock}
      <div class="bill-section net-total-section">
        <div class="bill-item net-total-item">
          <span class="info-label fw-bold">Net Deductable Amount</span>
          <span id="nettotal" class="value net-total">0.000</span>
        </div>
      </div>
    </div>
        </div>
    <!-- Details DataTable -->
    <div class="table-responsive mb-3">
      <table id="tblBillDetails" class="table table-sm table-hover table-bordered dt-details w-100">
        <thead class="table-dark">
          <tr>
            <th>Call Date</th>
            <th>Call Time</th>
            <th>Trans Type</th>
            <th>Description</th>
            <th>Contact</th>
            <th>Duration</th>
            <th class="text-end">Amount</th>
            <th>Call Type</th>
            <th>Comment</th>
          </tr>
        </thead>
        <tbody></tbody>
      </table>
    </div>

    <!-- Action Bar -->
    <div class="action-bar d-flex flex-wrap align-items-center justify-content-between gap-3 p-3 bg-light rounded-3 border">
      <div class="d-flex align-items-center flex-wrap gap-3">
        <div class="d-flex align-items-center gap-2">
          <label class="form-label mb-0 fw-semibold small">Select All Call Type</label>
          <select class="form-select form-select-sm" style="min-width:160px;" id="cmbChangeOpt">
            <option value="0">Unidentified</option>
            <option value="1">All</option>
          </select>
        </div>
        <div class="d-flex align-items-center gap-2">
          <label class="form-label mb-0 fw-semibold small">As</label>
          <select class="form-select form-select-sm" style="min-width:160px;" id="myCallType" onchange="ChangeCallType()">
            <option value="">Select</option>
            <option value="1">Business</option>
            <option value="2">Personal</option>
          </select>
        </div>
      </div>
      <div class="d-flex align-items-center gap-2 flex-wrap">
        <input type="hidden" id="hdnBillID" value="0" />
        <span id="txtManagerName" style="display:none;"></span>
        <button class="btn btn-primary btn-sm" id="btnSave" onclick="SaveChanges()">
          <i class="fa fa-floppy-disk me-1"></i> Save
        </button>
        <button class="btn btn-secondary btn-sm" onclick="Print()">
          <i class="fa fa-print me-1"></i> Print Bill
        </button>
        <button class="btn btn-success btn-sm" id="btnProcess" onclick="ProcessBill()">
          <i class="fa fa-check-circle me-1"></i> Process Bill
        </button>
      </div>
    </div>`;
}

function renderDetailsTable(bill_details, $childRow) {
    myABB = bill_details;
    if (dtDetails) { try { dtDetails.destroy(); } catch (e) { } dtDetails = null; }

    var rows = '';
    (bill_details || []).forEach(function (r) {
        var ct = parseInt(r.callType + '');
        var s1 = ct == 1 ? 'checked' : '';
        var s2 = ct == 2 ? 'checked' : '';
        var s3 = ct == 3 ? 'checked' : '';
        var s5 = ct == 5 ? 'checked' : '';
        var s4 = ct == 4 ? 'checked' : '';

        var radioHtml = '';
        if (r.locked) {
            if (ct == 1) radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="1" onclick="handleClick(this,${r.id})" disabled ${s1}> Business</label>`;
            if (ct == 2) radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="2" onclick="handleClick(this,${r.id})" disabled ${s2}> Personal</label>`;
            if (ct == 3) radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="3" onclick="handleClick(this,${r.id})" disabled ${s3}> Allowance</label>`;
            if (ct == 5) radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="5" onclick="handleClick(this,${r.id})" disabled ${s5}> Ext.Allow</label>`;
        } else {
            radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="1" onclick="handleClick(this,${r.id})" ${s1}> Business</label>`;
            radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="2" onclick="handleClick(this,${r.id})" ${s2}> Personal</label>`;
            if (ct == 3) radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="3" onclick="handleClick(this,${r.id})" ${s3}> Allowance</label>`;
            if (ct == 5) radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="5" onclick="handleClick(this,${r.id})"> Ext.Allow</label>`;
            if (Settings && Settings.enableDiscrepancy) {
                radioHtml += `<label class="radio-lbl"><input type="radio" name="rd${r.id}" value="4" onclick="handleClick(this,${r.id})" ${s4}> Faulty</label>`;
            }
        }

        var rowClass = (ct == 0) ? 'class="unidentified-row"' : '';
        rows += `<tr ${rowClass}>
          <td data-label="Call Date">${formatDate(r.callDate)}</td>
          <td data-label="Call Time">${formatTime(r.callTime)}</td>
          <td data-label="Trans Type">${r.transType || ''}</td>
          <td data-label="Description">${r.description || ''}</td>
          <td data-label="Contact">${r.name || ''}</td>
          <td data-label="Duration">${r.duration || ''}</td>
          <td data-label="Amount" class="text-end">${parseFloat(r.amount || 0).toFixed(3)}</td>
          <td data-label="Call Type"><div class="radio-group">${radioHtml}</div></td>
          <td data-label="Comment"><input type="text" id="txtComment${r.Id}" class="form-control form-control-sm comment-input"
               value="${(r.comment || '').replace(/"/g, '&quot;')}" onblur="saveComments(${r.id})" /></td>
        </tr>`;
    });

    var $tbl = $childRow.find('#tblBillDetails');
    $tbl.find('tbody').html(rows);

    // Set limit values
    $('#blimit').html(parseFloat(blim || 0).toFixed(3));
    $('#plimit').html(parseFloat(plim || 0).toFixed(3));
    $('#alimit').html(parseFloat(alim || 0).toFixed(3));
    $('#alwCharge').html(ac.toFixed(3));
    $('#busCharge').html(bc.toFixed(3));
    $('#perCharge').html(pc.toFixed(3));

    dtDetails = $tbl.DataTable({
        responsive: false,
        paging: false,
        searching: false,
        info: false,
        destroy: true,
        order: [[0, 'asc']],
        columnDefs: [{ orderable: false, targets: [7, 8] }]
    });
}

function closeChildRow() {
    $('.bill-child-row').remove();
    $('.master-row').removeClass('table-active');
    $('.expand-toggle i').removeClass('fa-minus-circle text-danger').addClass('fa-plus-circle text-primary');
}

// ─── saveComments ───────────────────────────────────────────
function saveComments(commentId) {
    if (commentId != 0) {
        for (var i = 0; i < myABB.length; i++) {
            if (myABB[i].Id === commentId) {
                try { myABB[i].Comment = $('#txtComment' + commentId).val(); } catch (e) { }
            }
        }
    }
    for (var ii = 0; ii < myABB.length; ii++) {
        try { $('#txtComment' + myABB[ii].Id).val(myABB[ii].Comment); } catch (e) { }
    }
}

// ─── Recalculate Totals ──────────────────────────────────────
function recalcTotals() {
    var BL = parseFloat(blim || 0);
    var BC = parseFloat(bc || 0);
    var PL = parseFloat(plim || 0);
    var PC = parseFloat(pc || 0);
    var AL = parseFloat(alim || 0);
    var AC = parseFloat(ac || 0);

    if (BC > BL && isbus) {
        $('#btot').html((Settings.isZeroUnlimited && BL == 0) ? '0.000' : (BC - BL).toFixed(3));
    } else { $('#btot').html('0.000'); }

    if (PC > PL && isper) {
        $('#ptot').html((Settings.isZeroUnlimited2 && PL == 0) ? '0.000' : (PC - PL).toFixed(3));
    } else { $('#ptot').html('0.000'); }

    if (HidePer) { $('#plimit').html('0.000'); $('#ptot').html(PC.toFixed(3)); }

    if (AC > AL) { $('#atot').html((AC - AL).toFixed(3)); } else { $('#atot').html('0.000'); }

    var net = parseFloat($('#ptot').html() || 0) + parseFloat($('#btot').html() || 0) + parseFloat($('#atot').html() || 0);
    $('#nettotal').html(net.toFixed(3));
}

// ─── handleClick (radio buttons in details table) ──────────
function handleClick(myRadio, id) {
    if ($("#chkLiveTag").is(':checked')) {
        LiveTag(myRadio, id);
        return;
    }
    var oldVal;
    for (var i = 0; i < itemData.length; i++) {
        if (itemData[i].id === id) {
            oldVal = itemData[i].callType;
            itemData[i].callType = myRadio.value;
            break;
        }
    }
    var ct = parseInt(myRadio.value);
    var ct1 = parseInt(oldVal);
    var item = itemData.filter(function (el) { return el.id == id; })[0];

    if (ct == 0) uc += item.amount; if (ct == 1) bc += item.amount;
    if (ct == 2) pc += item.amount; if (ct == 3) ac += item.amount;
    if (ct1 == 0) uc -= item.amount; if (ct1 == 1) bc -= item.amount;
    if (ct1 == 2) pc -= item.amount; if (ct1 == 3) ac -= item.amount;

    $('#alwCharge').html(ac.toFixed(3));
    $('#busCharge').html(bc.toFixed(3));
    $('#perCharge').html(pc.toFixed(3));

    // Update row class
    var $row = $("input[name='rd" + id + "']").closest('tr');
    if (ct == 0) { $row.addClass('unidentified-row'); } else { $row.removeClass('unidentified-row'); }

    recalcTotals();
}

// ─── LiveTag ────────────────────────────────────────────────
function LiveTag(myRadio, id) {
    var LTItem = itemData.filter(function (el) { return el.id == id; });
    if (!LTItem.length) return;
    bc = 0; pc = 0; ac = 0; uc = 0;
    for (var i = 0; i < itemData.length; i++) {
        var curItem = itemData[i];
        if (curItem.transType == LTItem[0].transType && curItem.description == LTItem[0].description && !curItem.locked) {
            curItem.callType = myRadio.value;
            $("input[name='rd" + curItem.id + "'][value=" + curItem.callType + "]").prop('checked', true);
        }
        var ct = parseInt(curItem.callType + '');
        if (ct == 0) uc += curItem.amount;
        if (ct == 1) bc += curItem.amount;
        if (ct == 2) pc += curItem.amount;
        if (ct == 3) ac += curItem.amount;
    }
    $('#alwCharge').html(ac.toFixed(3));
    $('#busCharge').html(bc.toFixed(3));
    $('#perCharge').html(pc.toFixed(3));
    recalcTotals();
}

// ─── ChangeCallType ─────────────────────────────────────────
function ChangeCallType() {
    if (!$('#myCallType').val()) return;
    bc = 0; pc = 0; ac = 0; uc = 0;
    for (var i = 0; i < itemData.length; i++) {
        var curItem = itemData[i];
        var isUnident = (curItem.origCallType == 0 && $('#cmbChangeOpt').val() == 0 && !curItem.locked);
        var isAll = ($('#cmbChangeOpt').val() == 1 && !curItem.locked);
        if (isUnident || isAll) {
            curItem.callType = $('#myCallType').val();
            $("input[name='rd" + curItem.id + "'][value=" + curItem.callType + "]").prop('checked', true);
        }
        var ct = parseInt(curItem.callType + '');
        if (ct == 0) uc += curItem.amount;
        if (ct == 1) bc += curItem.amount;
        if (ct == 2) pc += curItem.amount;
        if (ct == 3) ac += curItem.amount;
    }
    $('#alwCharge').html(ac.toFixed(3));
    $('#busCharge').html(bc.toFixed(3));
    $('#perCharge').html(pc.toFixed(3));
    recalcTotals();
    // Refresh unidentified row highlighting
    (itemData || []).forEach(function (r) {
        var $row = $("input[name='rd" + r.id + "']").closest('tr');
        if (parseInt(r.callType) == 0) { $row.addClass('unidentified-row'); } else { $row.removeClass('unidentified-row'); }
    });
}

// ─── SaveChanges ─────────────────────────────────────────────
function SaveChanges() {
    var obji = { BillDetails: itemData };
    $.ajax({
        type: "POST",
        cache: false,
        url: "/Ajax/UpdateRecord",
        data: JSON.stringify(obji),
        contentType: "application/json; charset=utf-8",
        dataType: "json",
        success: function () {
            Swal.fire({ icon: 'success', title: 'Saved', text: 'Changes Saved Successfully', timer: 1500, showConfirmButton: false });
        }
    });
}

// ─── Print ──────────────────────────────────────────────────
function Print() {
    if ($('#hdnBillID').val() > 0) {
        getMyArcBill($('#hdnBillID').val());
    }
}

// ─── ProcessBill ─────────────────────────────────────────────
function ProcessBill() {
    var curData = (itemData || []).filter(function (el) { return el.callType == 0; });
    if (curData.length > 0) {
        Swal.fire({ icon: 'error', title: 'Info Needed', text: 'Please Identify All Records' });
        return;
    }

    var managerName = $("#txtManagerName").text() || "Not Assigned";

    Swal.fire({
        html: `
        <div style="display:flex;flex-direction:column;align-items:flex-start;text-align:left;gap:10px;font-size:15px;line-height:1.5;">
          <div><strong>Line Manager:</strong> <span>${managerName}</span></div>
          <div>Are you sure you want to send the bill for approval?</div>
          <hr style="width:100%;margin:10px 0;border-color:#eee;">
          <div id="divWB" class="form-check mb-2">
            <input type="checkbox" id="chkW1Swal" class="form-check-input"/>
            <label for="chkW1Swal" class="form-check-label">Request Waive for Business Charges</label>
          </div>
          <div id="divWA" class="form-check mb-3">
            <input type="checkbox" id="chkW2Swal" class="form-check-input"/>
            <label for="chkW2Swal" class="form-check-label">Request Waive for Allowance Charges</label>
          </div>
          <textarea id="txtProcessCommentSwal" rows="3" class="form-control mb-3" style="display:none;width:100%;"
                    placeholder="Add comments (if any)..."></textarea>
        </div>`,
        showCancelButton: true,
        confirmButtonText: 'Yes, Send it',
        cancelButtonText: 'Cancel',
        reverseButtons: true,
        width: 480,
        didOpen: function () { showWaiveSwal(); }
    }).then(function (result) {
        if (result.isConfirmed) {
            var isW1 = $("#chkW1Swal").is(':checked');
            var isW2 = $("#chkW2Swal").is(':checked');
            var comment = $("#txtProcessCommentSwal").val() || '';
            var wamt = 0.0;
            if (isW1) wamt += parseFloat($('#btot').html() || 0);
            if (isW2) wamt += parseFloat($('#atot').html() || 0);

            var objNew = {
                BusinessCharges: $('#busCharge').html(),
                PersonalCharges: $('#perCharge').html(),
                PersonalLimitCharges: $('#atot').html(),
                DeductibleAmount: $('#nettotal').html(),
                TOTALAMOUNT: 0,
                comments: comment,
                BID: GBillId,
                UID: uid,
                WaiverAmt: wamt
            };
            var obji = { callLogs: itemData, close: objNew };

            Swal.fire({ title: 'Please Wait', html: 'Processing...', allowOutsideClick: false, showConfirmButton: false, didOpen: function () { Swal.showLoading(); } });

            $.ajax({
                type: "POST", cache: false, url: "/Ajax/SaveCallLogs",
                data: JSON.stringify(obji), contentType: "application/json; charset=utf-8", dataType: "json",
                success: function (res) {
                    setDataSourceGridMaster(res);
                    $.ajax({
                        type: "POST", cache: false, url: "/Ajax/SendEmail",
                        data: JSON.stringify(obji), contentType: "application/json; charset=utf-8", dataType: "json",
                        success: function () {
                            Swal.close();
                            Swal.fire({ icon: 'success', title: 'Success', text: 'Bill processed successfully!', timer: 1500, showConfirmButton: false }).then(function () { IndexLoad(); });
                        },
                        error: function (xhr, s, e) { Swal.close(); Swal.fire({ icon: 'error', title: 'Email Error!', text: 'Failed to send email: ' + e }); }
                    });
                },
                error: function (xhr, s, e) { Swal.close(); Swal.fire({ icon: 'error', title: 'Error!', text: 'An error occurred: ' + e }); }
            });
        }
    });
}

function showWaiveSwal() {
    $('#divWA').show(); $('#divWB').show(); $('#txtProcessCommentSwal').val('');
    if (Settings && Settings.isAllowWaiver) {
        if (parseFloat($('#atot').html() || 0) <= 0) { $('#divWA').hide(); } else { $('#txtProcessCommentSwal').show(); }
        if (parseFloat($('#btot').html() || 0) <= 0) { $('#divWB').hide(); } else { $('#txtProcessCommentSwal').show(); }
    } else { $('#divWA').hide(); $('#divWB').hide(); }
}

// ─── Delegate ────────────────────────────────────────────────
function getEmpList() {
    $.ajax({
        type: "GET", cache: false, url: "/Ajax/getEmployees",
        success: function (result) {
            employees = result.empList || [];
            if (dtDelegate) { dtDelegate.destroy(); dtDelegate = null; }
            $('#tblManager tbody').empty();
            var rows = '';
            employees.forEach(function (e) {
                rows += `<tr data-empid="${e.empId}" data-empno="${e.empNo}" style="cursor:pointer;">
                  <td data-label="Emp ID">${e.empId}</td><td data-label="Name">${e.empName || ''}</td><td data-label="Emp No">${e.empNo || ''}</td>
                </tr>`;
            });
            $('#tblManager tbody').html(rows);
            dtDelegate = $('#tblManager').DataTable({ responsive: false, pageLength: 5, destroy: true });
            $('#tblManager tbody').off('click', 'tr').on('click', 'tr', function () {
                var empId = $(this).data('empid');
                var empNo = $(this).data('empno');
                var empName = $(this).find('td:nth-child(2)').text();
                $('#hidManager').val(empId);
                $('#btnManagerLabel').text(empName + ' - ' + empNo);
                $('#employeePickerModal').modal('hide');
            });
        }
    });
}

function delegateBill() {
    var date1 = $('#StartInput').val();
    var date2 = $('#EndInput').val();
    if (!date1 || !date2) { Swal.fire({ icon: 'warning', title: 'Validation', text: 'Please select Start and End dates.' }); return; }
    if (new Date(date1) > new Date(date2)) { Swal.fire({ icon: 'warning', title: 'Validation', text: 'Start Date cannot be after End Date.' }); return; }
    var DelG = { "secid": $('#hidManager').val(), "managerid": uid, "app": $("#chkApp").is(':checked'), "idt": $("#chkIdt").is(':checked'), "sdate": date1, "edate": date2 };
    $.ajax({
        type: "GET", cache: false, url: "../../Ajax/SaveDelegate", contentType: 'application/json', data: DelG,
        success: function () { Swal.fire({ icon: 'success', title: 'Success', text: 'Delegation Saved Successfully', timer: 1500 }); GetDelegate(); }
    });
}

function GetDelegate() {
    $.ajax({
        type: "POST", url: "/Ajax/GetDelegate", data: { 'UID': uid },
        success: function (result) {
            var SecData = result.dtSec || [];
            if (dtDelegate) { try { dtDelegate.destroy(); } catch (e) { } dtDelegate = null; }
            $('#tblDelegate tbody').empty();
            var rows = '';
            SecData.forEach(function (r) {
                rows += `<tr data-id="${r.ID}">
                  <td data-label="Delegate To">${r.SecName || ''}</td>
                  <td data-label="Identify" class="text-center"><input type="checkbox" ${r.idt ? 'checked' : ''} disabled></td>
                  <td data-label="Approve" class="text-center"><input type="checkbox" ${r.app ? 'checked' : ''} disabled></td>
                  <td data-label="Start Date">${formatDateShort(r.sdate)}</td>
                  <td data-label="End Date">${formatDateShort(r.edate)}</td>
                  <td data-label="Action" class="text-center">
                    <button class="btn btn-sm btn-danger" onclick="DeleteDelegate(${r.ID})">
                      <i class="fa fa-trash"></i>
                    </button>
                  </td>
                </tr>`;
            });
            $('#tblDelegate tbody').html(rows);
            dtDelegate = $('#tblDelegate').DataTable({ responsive: false, pageLength: 5, destroy: true });

            $('#tblDelegate tbody').off('click', 'tr').on('click', 'tr', function () {
                var id = $(this).data('id');
                var row = SecData.find(function (r) { return r.id == id; });
                if (!row) return;
                $('#hidDID').val(row.ID);
                $('#hidManager').val(row.secid);
                $('#btnManagerLabel').text(row.SecName);
                $('#chkIdt').prop('checked', row.idt);
                $('#chkApp').prop('checked', row.app);
                $('#StartInput').val(row.sdate ? row.sdate.substring(0, 10) : '');
                $('#EndInput').val(row.edate ? row.edate.substring(0, 10) : '');
                $('#btnAdd').hide(); $('#btnUpdate').show();
            });
        }
    });
}

function UpdateDelegate() {
    var date1 = $('#StartInput').val();
    var date2 = $('#EndInput').val();
    if (new Date(date1) > new Date(date2)) { Swal.fire({ icon: 'warning', text: 'Start Date cannot be after End Date' }); return; }
    var DelG = { "ID": $('#hidDID').val(), "secid": $('#hidManager').val(), "managerid": uid, "app": $("#chkApp").is(':checked'), "idt": $("#chkIdt").is(':checked'), "sdate": date1, "edate": date2 };
    $.ajax({
        type: "GET", cache: false, url: "/Ajax/UpdateDelegate", contentType: 'application/json', data: DelG,
        success: function (result) {
            if (result.Message == 'Sucessfully Updated') { Swal.fire({ icon: 'success', title: 'Success', text: 'Delegation Updated Successfully', timer: 1500 }); }
            else { Swal.fire({ icon: 'error', title: 'Error', text: 'Sorry cannot complete transaction' }); }
            ClearDelegate(); GetDelegate();
        }
    });
}

function DeleteDelegate(id) {
    Swal.fire({ icon: 'warning', title: 'Confirm Delete', text: 'Delete this delegation?', showCancelButton: true, confirmButtonText: 'Yes, Delete' }).then(function (r) {
        if (r.isConfirmed) {
            $.ajax({
                type: "GET", cache: false, url: "/Ajax/DeleteDelegate", contentType: 'application/json', data: { ID: id },
                success: function (result) {
                    ClearDelegate();
                    if (result.myMessage == 'succ') { Swal.fire({ icon: 'success', title: 'Deleted', timer: 1200 }); }
                    else { Swal.fire({ icon: 'error', title: 'Error', text: 'Cannot complete transaction' }); }
                    GetDelegate();
                }
            });
        }
    });
}

function ClearDelegate() {
    $('#hidDID').val(''); $('#hidManager').val('');
    $('#btnManagerLabel').text('Select Employee');
    $('#chkIdt').prop('checked', false); $('#chkApp').prop('checked', false);
    $('#StartInput').val(''); $('#EndInput').val('');
    $('#btnAdd').show(); $('#btnUpdate').hide();
}

// ─── Data Roaming ────────────────────────────────────────────
function GetDataRoaming() {
    //$.ajax({
    //    type: "GET", cache: false, url: "/Admin/GetDataRoaming",
    //    success: function (result) { FillDataRoaming(result.dtCountry || []); }
    //});
}

function FillDataRoaming(Country) {
    if (dtDataRoaming) { dtDataRoaming.destroy(); dtDataRoaming = null; }
    $('#tblDataRoaming tbody').empty();
    var rows = '';
    Country.forEach(function (r) {
        rows += `<tr data-id="${r.ID}" style="cursor:pointer;">
          <td data-label="Country">${r.Country || ''}</td><td data-label="Operator">${r.Operator || ''}</td>
          <td data-label="Action" class="text-center">
            <button class="btn btn-sm btn-outline-warning me-1" onclick="editRoamingRow(${r.ID},'${(r.Country || '').replace(/'/g, "\\'")}','${(r.Operator || '').replace(/'/g, "\\'")}')">
              <i class="fa fa-edit"></i>
            </button>
            <button class="btn btn-sm btn-outline-danger" onclick="DeleteDataRoaming(${r.ID})">
              <i class="fa fa-trash"></i>
            </button>
          </td>
        </tr>`;
    });
    $('#tblDataRoaming tbody').html(rows);
    dtDataRoaming = $('#tblDataRoaming').DataTable({ responsive: false, pageLength: 10, destroy: true });
}

function editRoamingRow(id, country, operator) {
    $('#hidID').val(id); $('#txtCountryName').val(country); $('#txtOperator').val(operator);
    $('#btnAddDataRoaming').hide(); $('#btnUpdateDataRoaming').show(); $('#btnDeleteDataRoaming').show();
}

function AddDataRoaming() {
    if (!$('#txtCountryName').val()) { Swal.fire({ icon: 'warning', text: 'Please fill Country' }); return; }
    if (!$('#txtOperator').val()) { Swal.fire({ icon: 'warning', text: 'Please fill Operator' }); return; }
    $.ajax({
        type: "POST", url: "/Admin/AddDataRoaming",
        data: JSON.stringify({ value: { Country: $('#txtCountryName').val(), Operator: $('#txtOperator').val() } }),
        contentType: "application/json; charset=utf-8", dataType: "json",
        success: function (result) {
            ClearDataRoaming(); GetDataRoaming();
            Swal.fire({ icon: result.myMessage == 'Success' ? 'success' : 'error', title: result.myMessage == 'Success' ? 'Added' : 'Error', timer: 1200 });
        }
    });
}

function UpdateDataRoaming() {
    if (!$('#txtCountryName').val() || !$('#txtOperator').val()) { Swal.fire({ icon: 'warning', text: 'Please fill all fields' }); return; }
    $.ajax({
        type: "POST", url: "/Admin/UpdateDataRoaming",
        data: JSON.stringify({ value: { ID: $('#hidID').val(), Country: $('#txtCountryName').val(), Operator: $('#txtOperator').val() } }),
        contentType: "application/json; charset=utf-8", dataType: "json",
        success: function (result) {
            ClearDataRoaming(); GetDataRoaming();
            Swal.fire({ icon: result.myMessage == 'Success' ? 'success' : 'error', title: result.myMessage == 'Success' ? 'Updated' : 'Error', timer: 1200 });
        }
    });
}

function DeleteDataRoaming(id) {
    var targetId = id || $('#hidID').val();
    Swal.fire({ icon: 'warning', title: 'Confirm', text: 'Delete this entry?', showCancelButton: true, confirmButtonText: 'Yes, Delete' }).then(function (r) {
        if (r.isConfirmed) {
            $.ajax({
                type: "GET", cache: false, url: "/Admin/DeleteDataRoaming", data: { ID: targetId },
                success: function (result) {
                    ClearDataRoaming(); GetDataRoaming();
                    Swal.fire({ icon: result.myMessage == 'Success' ? 'success' : 'error', timer: 1200 });
                }
            });
        }
    });
}

function ClearDataRoaming() {
    $('#hidID').val(''); $('#txtCountryName').val(''); $('#txtOperator').val('');
    $('#btnAddDataRoaming').show(); $('#btnUpdateDataRoaming').hide(); $('#btnDeleteDataRoaming').hide();
}

// ─── Contact ─────────────────────────────────────────────────
function SaveContact() {
    var selectedRow = null;
    if (dtDetails) {
        var idx = dtDetails.rows('.selected').indexes();
        if (idx.length > 0) { selectedRow = dtDetails.row(idx[0]).data(); }
    }
    if (!selectedRow) { Swal.fire({ icon: 'warning', text: 'Please select a row first.' }); return; }
    var ContactName = $("#txtContactName").val();
    var value = ExName ? { ExName: ExName, Name: ContactName, DialledNo: selectedRow.DialledNo, Uid: selectedRow.Auid }
        : { Name: ContactName, DialledNo: selectedRow.DialledNo, Uid: selectedRow.Auid };
    $.ajax({
        type: "POST", url: "/Admin/SaveContact",
        data: JSON.stringify({ value: value }), contentType: "application/json; charset=utf-8", dataType: "json",
        success: function (result) {
            if (result.Message) { Swal.fire({ icon: 'success', text: result.Message, timer: 1200 }); getUBillDetails(GBillId); $('#contactModal').modal('hide'); $('#txtContactName').val(''); }
            if (result.MessageError) { Swal.fire({ icon: 'error', text: result.MessageError }); }
        }
    });
}

// ─── Show My Bills Filter ────────────────────────────────────
function showMyBills() {
    if (!dtMaster) return;
    if ($("#chkMyBillsOnly").is(':checked')) {
        dtMaster.column(3).search(String(uid), false, false).draw();
    } else {
        dtMaster.column(3).search('').draw();
    }
}

// ─── Tabs ────────────────────────────────────────────────────
function displayTabDetails(CardNo) {
    IndexLoad();
    var tabEl = null;
    if (CardNo == 1) tabEl = document.querySelector('#tab-identification');
    else if (CardNo == 2) tabEl = document.querySelector('#tab-approval');
    else if (CardNo == 3) tabEl = document.querySelector('#tab-history');
    else if (CardNo == 4) tabEl = document.querySelector('#tab-department');
    if (tabEl) { new bootstrap.Tab(tabEl).show(); }
}

// ─── IndexLoad ──────────────────────────────────────────────
function IndexLoad() {
    $.ajax({
        type: "GET", cache: false, url: "/Ajax/getBills", data: { uid: uid },
        success: function (result) {
            setDataSourceGridMaster(result);
            employees = result.EmpList;
        }
    });
    bindApprovalBills();
    bindArchivedBills();
    if ($('#tab-pane-department').length > 0) { bindDepartmentBills(); }
}

function bindIdentificationBills() {
    $.ajax({
        type: "GET", cache: false, url: "/Ajax/getBills", data: { uid: uid },
        success: function (result) { hideLoader(); setDataSourceGridMaster(result); employees = result.EmpList; }
    });
}

function bindApprovalBills() {

    $.ajax({
        type: "GET",
        url: "/Ajax/getApprovalBills",
        data: { uid: uid },
        dataType: "json",
        success: function (result) {

            hideLoader();
            AppBills = result;

            if (!result.dtBills || result.dtBills.length === 0) {

                document.getElementById("tab-approval-item").style.display = "none";
                document.getElementById("tab-pane-approval").style.display = "none";

            } else {

                document.getElementById("tab-approval-item").style.display = "block";
                document.getElementById("tab-pane-approval").style.display = "block";

                setDataSourceApproval(AppBills);
            }
        }
    });

}

function bindArchivedBills() {
    $.ajax({
        type: "GET", cache: false, url: "/Ajax/getArchivedBills", data: { uid: uid },
        contentType: "application/json; charset=utf-8", dataType: "json",
        success: function (result) { hideLoader(); ArcBills = result; setDataSourceArchived(ArcBills); }
    });
}

function bindDepartmentBills() {
    if ($('#tab-pane-department').length > 0) {
        $.ajax({
            type: "GET", cache: false, url: "/Ajax/getDepartmentBills", data: { uid: uid },
            contentType: "application/json; charset=utf-8", dataType: "json",
            success: function (result) { hideLoader(); setDataSourceDepartmentBill(result); }
        });
    }
}

// ─── Date Formatters ─────────────────────────────────────────
function formatDate(val) {
    if (!val) return '';
    var d = new Date(val);
    if (isNaN(d)) return val;
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear();
}

function formatDateShort(val) {
    if (!val) return '';
    var d = new Date(val);
    if (isNaN(d)) return val;
    var months = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    return months[d.getMonth()] + ' ' + d.getDate() + ', ' + String(d.getFullYear()).slice(-2);
}

function formatMonthYear(val) {
    if (!val) return '';
    var d = new Date(val);
    if (isNaN(d)) return val;
    var months = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
    return months[d.getMonth()] + ' ' + d.getFullYear();
}

function formatTime(val) {
    if (!val) return '';
    var d = new Date(val);
    if (isNaN(d)) return val;
    var h = d.getHours(), m = d.getMinutes(), ampm = h >= 12 ? 'PM' : 'AM';
    h = h % 12; h = h ? h : 12;
    return h + ':' + String(m).padStart(2, '0') + ' ' + ampm;
}

function OpenAdmin() {
    window.location.href = '/Admin/Index';
}

// ═══════════════════════════════════════════════════════════════
//  MOBILE DETAIL OVERLAY MODULE
//  Replaces the inline child-row expansion on screens ≤768px.
//  Renders a full-screen overlay with:
//    • Fixed summary strip  (atot / btot / ptot / nettotal)
//    • Swipeable carousel   (one card per bill detail row)
//    • Fixed action bar     (bulk-type selects + Save / Print / Process)
// ═══════════════════════════════════════════════════════════════

/* ── Ensure the overlay DOM exists once ─────────────────────── */
(function injectOverlayDOM() {
    if (document.getElementById('mobileDetailOverlay')) return;
    var html = `
    <div id="mobileDetailOverlay">

      <!-- Header -->
      <div class="mdo__header">
        <button class="mdo__back-btn" onclick="closeMobileDetailOverlay()" aria-label="Back">
          <i class="fa fa-arrow-left"></i>
        </button>
        <span class="mdo__title">Bill Details</span>
        <div class="mdo__live-tag">
          <div class="form-check form-switch mb-0">
            <input class="form-check-input" type="checkbox" id="chkLiveTagMobile" role="switch">
            <label class="form-check-label mdo__live-tag" for="chkLiveTagMobile">Live</label>
          </div>
        </div>
      </div>

      <!-- Summary strip -->
      <div class="mdo__summary">
        <div class="mdo__pill">
          <span class="mdo__pill-label">Allowance</span>
          <span class="mdo__pill-value" id="mdoAtot">0.000</span>
        </div>
        <div class="mdo__pill">
          <span class="mdo__pill-label">Business</span>
          <span class="mdo__pill-value" id="mdoBtot">0.000</span>
        </div>
        <div class="mdo__pill">
          <span class="mdo__pill-label">Personal</span>
          <span class="mdo__pill-value" id="mdoPtot">0.000</span>
        </div>
        <div class="mdo__pill mdo__pill--net">
          <span class="mdo__pill-label">Net Deductable</span>
          <span class="mdo__pill-value" id="mdoNet">0.000</span>
        </div>
      </div>

      <!-- Carousel area -->
      <div class="mdo__carousel-wrap" id="mdoCarouselWrap">
        <!-- loader shown while fetching -->
        <div id="mdoLoader" class="d-flex align-items-center justify-content-center gap-2 py-5 text-muted">
          <div class="spinner-border spinner-border-sm" role="status"></div>
          <span>Loading details...</span>
        </div>

        <!-- swipe hint (auto-fades) -->
        <div class="mdo__swipe-hint d-none" id="mdoSwipeHint">
          <i class="fa fa-hand-pointer"></i>
          Swipe cards left &amp; right
        </div>

        <!-- counter -->
        <div class="mdo__counter d-none" id="mdoCounter">1 / 0</div>

        <!-- track -->
        <div class="mdo__carousel-track d-none" id="mdoTrack"></div>

        <!-- dots -->
        <div class="mdo__dots d-none" id="mdoDots"></div>
      </div>

      <!-- Action bar -->
      <div class="mdo__actions">
        <div class="mdo__actions-selects">
          <select id="mdoCmbChangeOpt" class="form-select form-select-sm">
            <option value="0">Unidentified</option>
            <option value="1">All</option>
          </select>
          <select id="mdoMyCallType" class="form-select form-select-sm" onchange="mdoBulkChangeCallType()">
            <option value="">Set type</option>
            <option value="1">Business</option>
            <option value="2">Personal</option>
          </select>
        </div>
        <div class="mdo__actions-btns">
          <button class="btn btn-primary btn-sm" onclick="SaveChanges()">
            <i class="fa fa-floppy-disk me-1"></i>Save
          </button>
          <button class="btn btn-secondary btn-sm" onclick="Print()">
            <i class="fa fa-print"></i>
          </button>
          <button class="btn btn-success btn-sm" onclick="ProcessBill()">
            <i class="fa fa-check-circle me-1"></i>Process
          </button>
        </div>
      </div>

    </div>`;
    document.body.insertAdjacentHTML('beforeend', html);
    _mdoBindSwipeHardware();
})();

/* ── Open overlay ────────────────────────────────────────────── */
function openMobileDetailOverlay(billId) {
    var $ov = $('#mobileDetailOverlay');

    // Reset UI
    $('#mdoLoader').removeClass('d-none');
    $('#mdoTrack').addClass('d-none').empty();
    $('#mdoDots').addClass('d-none').empty();
    $('#mdoCounter').addClass('d-none');
    $('#mdoSwipeHint').addClass('d-none');
    $('#mdoAtot,#mdoBtot,#mdoPtot,#mdoNet').text('0.000');

    // Show overlay (display:flex triggers, then transition slides in)
    $ov.css('display', 'flex');
    // allow one frame for display:flex to apply before adding transform class
    requestAnimationFrame(function () {
        requestAnimationFrame(function () {
            $ov.addClass('mdo--open');
        });
    });

    // Prevent body scroll
    document.body.style.overflow = 'hidden';

    // Fetch data
    $.ajax({
        type: 'GET',
        cache: false,
        url: '/Ajax/getBillDetails',
        data: { id: billId, type: 0 },
        success: function (result) {
            Settings = result.setting;
            itemData = result.bill_details;
            myABB = result.bill_details;
            if (itemData) {
                for (var k = 0; k < itemData.length; k++) {
                    itemData[k].origCallType = itemData[k].callType;
                }
            }

            bc = 0; pc = 0; ac = 0; uc = 0;
            (itemData || []).forEach(function (item) {
                var ct = parseInt(item.callType + '');
                if (ct === 0) uc += item.amount;
                if (ct === 1) bc += item.amount;
                if (ct === 2) pc += item.amount;
                if (ct === 3) ac += item.amount;
            });

            blim = result.blim;
            plim = result.plim;
            alim = result.mlim;
            isbus = Settings.dedBussinessCharges;
            isper = Settings.dedPersonalCharges;
            HidePer = Settings.hidePersonalLimit;

            _mdoRecalcSummary();
            _mdoBuildCarousel(itemData);
        },
        error: function () {
            $('#mdoLoader').html('<p class="text-danger p-3">Failed to load bill details.</p>');
        }
    });
}

/* ── Close overlay ───────────────────────────────────────────── */
function closeMobileDetailOverlay() {
    var $ov = $('#mobileDetailOverlay');
    $ov.removeClass('mdo--open');
    // wait for transition then hide
    setTimeout(function () {
        $ov.css('display', 'none');
    }, 340);
    document.body.style.overflow = '';
}

/* ── Recalc summary pills (mirrors recalcTotals) ─────────────── */
function _mdoRecalcSummary() {
    var BL = parseFloat(blim || 0);
    var BC = parseFloat(bc || 0);
    var PL = parseFloat(plim || 0);
    var PC = parseFloat(pc || 0);
    var AL = parseFloat(alim || 0);
    var AC = parseFloat(ac || 0);

    var btotVal = 0, ptotVal = 0, atotVal = 0;

    if (BC > BL && isbus) {
        btotVal = (Settings && Settings.isZeroUnlimited && BL === 0) ? 0 : BC - BL;
    }
    if (PC > PL && isper) {
        ptotVal = (Settings && Settings.isZeroUnlimited2 && PL === 0) ? 0 : PC - PL;
    }
    if (HidePer) { ptotVal = PC; }
    if (AC > AL) { atotVal = AC - AL; }

    var net = atotVal + btotVal + ptotVal;

    $('#mdoAtot').text(atotVal.toFixed(3));
    $('#mdoBtot').text(btotVal.toFixed(3));
    $('#mdoPtot').text(ptotVal.toFixed(3));
    $('#mdoNet').text(net.toFixed(3));

    // also keep original DOM ids in sync (used by SaveChanges etc.)
    $('#atot').text(atotVal.toFixed(3));
    $('#btot').text(btotVal.toFixed(3));
    $('#ptot').text(ptotVal.toFixed(3));
    $('#nettotal').text(net.toFixed(3));
}

/* ── Build carousel cards ────────────────────────────────────── */
function _mdoBuildCarousel(details) {
    $('#mdoLoader').addClass('d-none');

    if (!details || details.length === 0) {
        $('#mdoLoader').removeClass('d-none').html('<p class="text-muted p-4 text-center">No bill details found.</p>');
        return;
    }

    var $track = $('#mdoTrack').empty();
    var $dots = $('#mdoDots').empty();
    var total = details.length;

    // Build dot indicators (max 12 shown, rest implied by counter)
    var maxDots = 12;
    if (total <= maxDots) {
        for (var d = 0; d < total; d++) {
            $dots.append('<div class="mdo__dot' + (d === 0 ? ' is-active' : '') + '" data-idx="' + d + '"></div>');
        }
    }

    // Build one card per detail row
    details.forEach(function (r, idx) {
        var ct = parseInt(r.callType + '');
        var typeClass = _mdoCallTypeClass(ct);
        var typeName = _mdoCallTypeName(ct);

        // Radio buttons
        var radios = '';
        if (r.locked) {
            // locked – show only the selected type as a static pill
            radios = '<span class="mdo__radio-btn is-active type-' + _mdoCallTypeCss(ct) + '">' + typeName + '</span>';
        } else {
            [[1, 'Business', 'type-business'], [2, 'Personal', 'type-personal']].forEach(function (opt) {
                var activeClass = ct === opt[0] ? ' is-active ' + opt[2] : '';
                radios += `<label class="mdo__radio-btn${activeClass}" data-rowid="${r.id}" data-val="${opt[0]}">
                             <input type="radio" name="rdm${r.id}" value="${opt[0]}" ${ct === opt[0] ? 'checked' : ''}>
                             ${opt[1]}
                           </label>`;
            });
            if (ct === 3) {
                radios += `<label class="mdo__radio-btn is-active type-allowance" data-rowid="${r.id}" data-val="3">
                             <input type="radio" name="rdm${r.id}" value="3" checked> Allowance
                           </label>`;
            }
            if (ct === 5) {
                radios += `<label class="mdo__radio-btn is-active type-ext" data-rowid="${r.id}" data-val="5">
                             <input type="radio" name="rdm${r.id}" value="5" checked> Ext.Allow
                           </label>`;
            }
            if (Settings && Settings.enableDiscrepancy) {
                var f = ct === 4 ? ' is-active type-faulty' : '';
                radios += `<label class="mdo__radio-btn${f}" data-rowid="${r.id}" data-val="4">
                             <input type="radio" name="rdm${r.id}" value="4" ${ct === 4 ? 'checked' : ''}> Faulty
                           </label>`;
            }
        }

        var card = `
        <div class="mdo__card mdo__card--${typeClass}" data-idx="${idx}">
          <div class="mdo__card-accent"></div>
          <div class="mdo__card-body">
            <span class="mdo__card-badge">${typeName}</span>

            <div class="mdo__card-row">
              <span class="mdo__card-row-label">Date</span>
              <span class="mdo__card-row-value">${formatDate(r.callDate)}</span>
            </div>
            <div class="mdo__card-row">
              <span class="mdo__card-row-label">Time</span>
              <span class="mdo__card-row-value">${formatTime(r.callTime)}</span>
            </div>
            <div class="mdo__card-row">
              <span class="mdo__card-row-label">Trans Type</span>
              <span class="mdo__card-row-value">${r.transType || '—'}</span>
            </div>
            <div class="mdo__card-row">
              <span class="mdo__card-row-label">Description</span>
              <span class="mdo__card-row-value">${r.description || '—'}</span>
            </div>
            <div class="mdo__card-row">
              <span class="mdo__card-row-label">Contact</span>
              <span class="mdo__card-row-value">${r.name || '—'}</span>
            </div>
            <div class="mdo__card-row">
              <span class="mdo__card-row-label">Duration</span>
              <span class="mdo__card-row-value">${r.duration || '—'}</span>
            </div>
            <div class="mdo__card-row">
              <span class="mdo__card-row-label">Amount</span>
              <span class="mdo__card-row-value mdo__card-amount">${parseFloat(r.amount || 0).toFixed(3)}</span>
            </div>

            ${r.locked ? '' : `
            <div class="mdo__card-radio-wrap">
              <span class="mdo__card-radio-label">Call Type</span>
              <div class="mdo__radio-group" id="mdoRadioGroup${r.id}">
                ${radios}
              </div>
            </div>
            <div class="mdo__card-comment">
              <input type="text"
                     id="mdoComment${r.id}"
                     class="form-control"
                     placeholder="Add comment…"
                     value="${(r.comment || '').replace(/"/g, '&quot;')}"
                     onblur="mdoSaveComment(${r.id})" />
            </div>`}
          </div>
        </div>`;

        $track.append(card);
    });

    // Show elements
    $track.removeClass('d-none');
    $dots.removeClass('d-none');
    $('#mdoCounter').removeClass('d-none').text('1 / ' + total);
    $('#mdoSwipeHint').removeClass('d-none');

    // Delegate radio click on track
    $track.off('click', '.mdo__radio-btn').on('click', '.mdo__radio-btn', function () {
        var $lbl = $(this);
        var rowId = parseInt($lbl.data('rowid'));
        var val = parseInt($lbl.data('val'));
        // Sync the hidden radio
        $lbl.closest('.mdo__radio-group').find('.mdo__radio-btn').removeClass('is-active type-business type-personal type-allowance type-ext type-faulty');
        $lbl.addClass('is-active ' + _mdoRadioActiveClass(val));
        $lbl.find('input[type="radio"]').prop('checked', true);
        // Re-use existing handleClick logic by building a fake radio input
        var fakeRadio = { value: val };
        handleClick(fakeRadio, rowId);
        _mdoRecalcSummary();
        // Update card accent colour
        var $card = $lbl.closest('.mdo__card');
        $card.attr('class', 'mdo__card mdo__card--' + _mdoCallTypeClass(val));
        $card.find('.mdo__card-badge').text(_mdoCallTypeName(val));
    });

    // Scroll → update dots + counter
    var scrollTimer;
    $track[0].addEventListener('scroll', function () {
        clearTimeout(scrollTimer);
        scrollTimer = setTimeout(function () {
            var trackEl = document.getElementById('mdoTrack');
            var cardW = trackEl.firstElementChild ? trackEl.firstElementChild.offsetWidth + 12 : 1;
            var newIdx = Math.round(trackEl.scrollLeft / cardW);
            newIdx = Math.max(0, Math.min(newIdx, total - 1));
            $('#mdoCounter').text((newIdx + 1) + ' / ' + total);
            $('#mdoDots .mdo__dot').removeClass('is-active');
            $('#mdoDots .mdo__dot[data-idx="' + newIdx + '"]').addClass('is-active');
        }, 50);
    }, { passive: true });
}

/* ── Mouse drag-to-scroll on carousel track ─────────────────── */
function _mdoBindSwipeHardware() {
    $(document).on('mousedown', '#mdoTrack', function (e) {
        var el = this;
        var startX = e.pageX - el.offsetLeft;
        var scrollL = el.scrollLeft;
        $(el).addClass('is-dragging');
        $(document).on('mousemove.mdodrag', function (ev) {
            var x = ev.pageX - el.offsetLeft;
            el.scrollLeft = scrollL - (x - startX);
        });
        $(document).on('mouseup.mdodrag mouseleave.mdodrag', function () {
            $(el).removeClass('is-dragging');
            $(document).off('.mdodrag');
        });
    });
}

/* ── Bulk call-type change from action bar ───────────────────── */
function mdoBulkChangeCallType() {
    var newType = parseInt($('#mdoMyCallType').val() || '0');
    if (!newType) return;
    var scope = $('#mdoCmbChangeOpt').val(); // '0'=unidentified, '1'=all
    (itemData || []).forEach(function (item) {
        if (item.locked) return;
        if (scope === '0' && parseInt(item.callType + '') !== 0) return;
        var fakeRadio = { value: newType };
        handleClick(fakeRadio, item.id);
        // Update card visuals
        var $group = $('#mdoRadioGroup' + item.id);
        $group.find('.mdo__radio-btn').removeClass('is-active type-business type-personal type-allowance type-ext type-faulty');
        $group.find('.mdo__radio-btn[data-val="' + newType + '"]').addClass('is-active ' + _mdoRadioActiveClass(newType));
        var $card = $group.closest('.mdo__card');
        $card.attr('class', 'mdo__card mdo__card--' + _mdoCallTypeClass(newType));
        $card.find('.mdo__card-badge').text(_mdoCallTypeName(newType));
    });
    _mdoRecalcSummary();
    $('#mdoMyCallType').val('');
}

/* ── Persist comment from mobile card ───────────────────────── */
function mdoSaveComment(commentId) {
    var val = $('#mdoComment' + commentId).val();
    for (var i = 0; i < myABB.length; i++) {
        if (myABB[i].id === commentId || myABB[i].Id === commentId) {
            myABB[i].Comment = val;
            myABB[i].comment = val;
        }
    }
}

/* ── Helper: call type → CSS modifier ───────────────────────── */
function _mdoCallTypeClass(ct) {
    ct = parseInt(ct + '');
    if (ct === 1) return 'business';
    if (ct === 2) return 'personal';
    if (ct === 3) return 'allowance';
    if (ct === 4) return 'faulty';
    if (ct === 5) return 'ext';
    return 'unidentified';
}

function _mdoCallTypeName(ct) {
    ct = parseInt(ct + '');
    if (ct === 1) return 'Business';
    if (ct === 2) return 'Personal';
    if (ct === 3) return 'Allowance';
    if (ct === 4) return 'Faulty';
    if (ct === 5) return 'Ext.Allow';
    return 'Unidentified';
}

function _mdoCallTypeCss(ct) {
    ct = parseInt(ct + '');
    if (ct === 1) return 'business';
    if (ct === 2) return 'personal';
    if (ct === 3) return 'allowance';
    if (ct === 4) return 'faulty';
    if (ct === 5) return 'ext';
    return 'unidentified';
}

function _mdoRadioActiveClass(val) {
    val = parseInt(val + '');
    if (val === 1) return 'type-business';
    if (val === 2) return 'type-personal';
    if (val === 3) return 'type-allowance';
    if (val === 4) return 'type-faulty';
    if (val === 5) return 'type-ext';
    return '';
}

/* ── Android hardware back button support ────────────────────── */
window.addEventListener('popstate', function () {
    if ($('#mobileDetailOverlay').hasClass('mdo--open')) {
        closeMobileDetailOverlay();
    }
});