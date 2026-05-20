using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using System.Net.Mail;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

/// <summary>
/// Manages force-billing, bill status changes, re-assignment, and reimbursement.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class BillController : Controller
{
    private readonly DB _db;
    private readonly ILogger<BillController> _logger;

    public BillController(DB db, ILogger<BillController> logger)
    {
        _db     = db;
        _logger = logger;
    }

    // ── Views ─────────────────────────────────────────────────────────────────

    public IActionResult Index()
        => HttpContext.Session.GetString("EmpLoginName") is null
            ? View("AccessDenied")
            : View("ForceBill");

    public IActionResult ChangeStatus()
        => HttpContext.Session.GetString("EmpLoginName") is null
            ? View("AccessDenied")
            : View();

    public IActionResult ReAssignBill()
        => HttpContext.Session.GetString("EmpLoginName") is null
            ? View("AccessDenied")
            : View();

    public IActionResult ReImburseBill()
        => HttpContext.Session.GetString("EmpLoginName") is null
            ? View("AccessDenied")
            : View();

    // ── Force Bill ────────────────────────────────────────────────────────────

    [HttpGet]
    public IActionResult GetForceBill()
    {
        if (HttpContext.Session.GetString("CountryID") is null ||
            HttpContext.Session.GetString("EmpRoleID") is null)
            return Json(new { Fail = true, Message = "Session expired or missing CountryID/EmpRoleID" });

        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@RoleId",    SqlDbType.Int) { Value = int.Parse(HttpContext.Session.GetString("EmpRoleID")!) },
                new SqlParameter("@CountryId", SqlDbType.Int) { Value = int.Parse(HttpContext.Session.GetString("CountryID")!) }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_GetForceBills", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new Bill
            {
                Id           = Convert.ToInt32(r["BILL_ID"]),
                BillDate     = Convert.ToDateTime(r["BILLDATE"]),
                Mobile       = r["Mobile"].ToString(),
                ProviderName = r["ProviderName"].ToString(),
                TotalAmount  = Convert.ToDouble(r["Amount"]),
                EmpName      = r["EmployeeName"].ToString(),
                ManagerName  = r["ManagerName"].ToString(),
                Department   = r["ORG"].ToString()
            }).ToList();

            return Json(new { Bills = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetForceBill failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult ForceBill([FromBody] ForceBill bill)
    {
        if (bill?.BillId is null || bill.BillId.Length == 0)
            return Json(new { Success = false, Message = "No bills selected for processing" });

        try
        {
            // Pass bill IDs via temp table SP
            SqlParameter[] bulkP =
            [
                new SqlParameter("@BillIds", SqlDbType.VarChar) { Value = string.Join(",", bill.BillId) }
            ];
            _db.ExecuteStoredProc("sp_LoadTmpBillIds", bulkP);

            SqlParameter[] p =
            [
                new SqlParameter("@Status",    SqlDbType.Int)  { Value = bill.Status },
                new SqlParameter("@CallType",  SqlDbType.Int)  { Value = bill.CallType },
                new SqlParameter("@chkWavRtl", SqlDbType.Bit)  { Value = bill.WavRental },
                new SqlParameter("@chkWavBus", SqlDbType.Bit)  { Value = bill.WavBusiness },
                new SqlParameter("@chkTrain",  SqlDbType.Bit)  { Value = bill.Train },
                new SqlParameter("@UID",       SqlDbType.Int)  { Value = bill.Uid }
            ];
            _db.ExecuteStoredProc("sp_ForceBill", p);

            try
            {
                SendEmail();
                return Json(new { Success = true, Message = "Bills Successfully Processed" });
            }
            catch
            {
                return Json(new { Success = true, Message = "Bill Forced without Sending Email" });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ForceBill failed");
            return Json(new { Success = false, Message = "Failed to process bills" });
        }
    }

    // ── Search / filters ──────────────────────────────────────────────────────

    [HttpGet]
    public IActionResult GetSearchData([FromQuery] bool isStatus)
    {
        var countryId = int.Parse(HttpContext.Session.GetString("CountryID") ?? "0");
        var roleId    = int.Parse(HttpContext.Session.GetString("EmpRoleID") ?? "0");

        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@IsStatus",  SqlDbType.Bit) { Value = isStatus },
                new SqlParameter("@CountryID", SqlDbType.Int) { Value = countryId },
                new SqlParameter("@RoleID",    SqlDbType.Int) { Value = roleId }
            ];

            var ds        = _db.ExecuteStoredProcDataSet("sp_SearchBill", p);
            var employees = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Employee { EmpId = Convert.ToInt32(r["UID"]), EmpNo = r["EMPLOYEENO"].ToString(), EmpName = r["NAME"].ToString() }).ToList();
            var providers = ds.Tables[1].Rows.Cast<DataRow>()
                .Select(r => new Provider { Id = Convert.ToInt32(r["ID"]), Name = r["Name"].ToString()! }).ToList();
            var statuses  = ds.Tables.Count > 2
                ? ds.Tables[2].Rows.Cast<DataRow>().Select(r => new BillStatus { Id = Convert.ToInt32(r["ID"]), Name = r["Name"].ToString()! }).ToList()
                : new List<BillStatus>();

            return Json(new { EmpList = employees, ProviderList = providers, dtStatus = statuses });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetSearchData failed");
            return Json(new { Fail = true });
        }
    }

    [HttpGet]
    public IActionResult GetStatus()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetAllStatuses");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new BillStatus { Id = Convert.ToInt32(r["ID"]), Name = r["Name"].ToString()! })
                .ToList();
            return Json(new { dtStatus = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetStatus failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult Search([FromBody] Search search)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@Month",    SqlDbType.Int) { Value = search.Month },
                new SqlParameter("@Year",     SqlDbType.Int) { Value = search.Year },
                new SqlParameter("@UID",      SqlDbType.Int) { Value = search.Uid },
                new SqlParameter("@Status",   SqlDbType.Int) { Value = search.Status },
                new SqlParameter("@Provider", SqlDbType.Int) { Value = search.Provider }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("SP_ChangeBillStatus_Search", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new Bill
            {
                Id          = Convert.ToInt32(r["BILL_ID"]),
                BillDate    = Convert.ToDateTime(r["BILLDATE"]),
                Mobile      = r["SUB_NO"].ToString(),
                EmpName     = r["EMPLOYEENAME"].ToString(),
                ManagerName = r["Appr_Manager"].ToString(),
                TotalAmount = Convert.ToDouble(r["TOTALAMOUNT"]),
                StatusName  = r["STATUSNAME"].ToString(),
                StatusId    = Convert.ToInt32(r["STATUS"])
            }).ToList();

            return Json(new { dtData = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Search failed");
            return Json(new { success = false, message = ex.Message });
        }
    }

    [HttpPost]
    public IActionResult ChangeStatus([FromBody] int billId)
    {
        try
        {
            _db.ExecuteStoredProc("SP_ChangeBillStatus_Update",
            [
                new SqlParameter("@Bill_ID", billId)
            ]);

            try
            {
                SendEmail();
                return Json(new { success = true, message = "Status changed to Open successfully and email sent!" });
            }
            catch
            {
                return Json(new { success = true, emailFailed = true, message = "Bill Status Changed BUT Email sending failed!" });
            }
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ChangeStatus failed");
            return Json(new { success = false, message = ex.Message });
        }
    }

    [HttpPost]
    public IActionResult SearchOpenBill([FromBody] Search search)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@Month",    SqlDbType.Int) { Value = search.Month },
                new SqlParameter("@Year",     SqlDbType.Int) { Value = search.Year },
                new SqlParameter("@UID",      SqlDbType.Int) { Value = search.Uid },
                new SqlParameter("@Status",   SqlDbType.Int) { Value = search.Status },
                new SqlParameter("@Provider", SqlDbType.Int) { Value = search.Provider }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_ReAssignBill_Search", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new Bill
            {
                Id          = Convert.ToInt32(r["BILL_ID"]),
                BillDate    = Convert.ToDateTime(r["BILLDATE"]),
                Mobile      = r["SUB_NO"].ToString(),
                EmpName     = r["EMPLOYEENAME"].ToString(),
                ManagerName = r["Appr_Manager"].ToString(),
                TotalAmount = Convert.ToDouble(r["TOTALAMOUNT"]),
                StatusName  = r["STATUSNAME"].ToString(),
                Uid         = Convert.ToInt32(r["UID"])
            }).ToList();

            return Json(new { dtData = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "SearchOpenBill failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult SearchCloseBill([FromBody] Search search)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@Month",    SqlDbType.Int) { Value = search.Month },
                new SqlParameter("@Year",     SqlDbType.Int) { Value = search.Year },
                new SqlParameter("@Uid",      SqlDbType.Int) { Value = search.Uid },
                new SqlParameter("@Provider", SqlDbType.Int) { Value = search.Provider }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_SearchCloseBill", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new Bill
            {
                Id          = Convert.ToInt32(r["BILL_ID"]),
                BillDate    = Convert.ToDateTime(r["BILLDATE"]),
                Mobile      = r["SUB_NO"].ToString(),
                EmpName     = r["EMPLOYEENAME"].ToString(),
                ManagerName = r["Appr_Manager"].ToString(),
                TotalAmount = Convert.ToDouble(r["TOTALAMOUNT"]),
                StatusName  = r["STATUSNAME"].ToString()
            }).ToList();

            return Json(new { dtData = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "SearchCloseBill failed");
            return Json(new { Fail = true });
        }
    }

    // ── Bill actions ──────────────────────────────────────────────────────────

    [HttpPost]
    public IActionResult ReimbursingBill([FromBody] ForceBill bill)
    {
        var uid = HttpContext.Session.GetString("EmpUID") ?? "0";
        try
        {
            foreach (var billId in bill.BillId)
            {
                _db.ExecuteStoredProc("sp_ReimbursingBill",
                [
                    new SqlParameter("@BillId", SqlDbType.Int)     { Value = billId },
                    new SqlParameter("@UserId", SqlDbType.VarChar) { Value = uid }
                ]);
            }
            return Json(new { Message = "Success" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ReimbursingBill failed");
            LogAuditFail(13, "Re-ImbursementBill", uid, ex);
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult ChangeBillStatus([FromBody] ChangeBill cs)
    {
        var uid = HttpContext.Session.GetString("EmpUID") ?? "0";
        try
        {
            for (int i = 0; i < cs.BillId.Length; i++)
            {
                _db.ExecuteStoredProc("sp_ChangeBillStatusBatch",
                [
                    new SqlParameter("@BillId", SqlDbType.Int)     { Value = cs.BillId[i] },
                    new SqlParameter("@Status", SqlDbType.Int)     { Value = cs.Status[i] },
                    new SqlParameter("@UserId", SqlDbType.VarChar) { Value = uid }
                ]);
            }
            return Json(new { Message = "Success" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ChangeBillStatus failed");
            LogAuditFail(14, "Change Bill Status", uid, ex);
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult ReAssigningBill([FromBody] ChangeBill rb)
    {
        var uid = HttpContext.Session.GetString("EmpUID") ?? "0";
        try
        {
            for (int i = 0; i < rb.BillId.Length; i++)
            {
                _db.ExecuteStoredProc("sp_ReAssignBillBatch",
                [
                    new SqlParameter("@BillId", SqlDbType.Int)     { Value = rb.BillId[i] },
                    new SqlParameter("@NewUid", SqlDbType.Int)     { Value = rb.Uid[i] },
                    new SqlParameter("@UserId", SqlDbType.VarChar) { Value = uid }
                ]);
            }
            return Json(new { success = true, message = "Re-Assigned Successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ReAssigningBill failed");
            LogAuditFail(15, "Re-AssingBill", uid, ex);
            return Json(new { success = false, message = "Fail" });
        }
    }

    [HttpPost]
    public IActionResult ReAssignBill_Save([FromBody] ReAssignRequest req)
    {
        try
        {
            _db.ExecuteStoredProc("sp_ReAssignBill_Save",
            [
                new SqlParameter("@Bill_ID", SqlDbType.Int) { Value = req.BillId },
                new SqlParameter("@Uid",     SqlDbType.Int) { Value = req.Uid }
            ]);
            return Json(new { success = true, message = "Bill Re-Assigned successfully!" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ReAssignBill_Save failed");
            return Json(new { success = false, message = ex.Message });
        }
    }

    // ── Email ─────────────────────────────────────────────────────────────────

    public IActionResult SendEmail()
    {
        var ds = _db.ExecuteStoredProcDataSet("sp_GetEmailPipeLine");
        if (ds?.Tables[0].Rows.Count > 0)
        {
            var smtp = ds.Tables[2].Rows[0]["smtpsettings"].ToString()!;
            foreach (DataRow row in ds.Tables[0].Rows)
            {
                using var message = new MailMessage();
                message.To.Add(row["EmailTo"].ToString()!);
                message.From   = new MailAddress(row["EmailFrom"].ToString()!);
                message.Sender = new MailAddress(row["EmailFrom"].ToString()!);
                message.Subject = row["Subject"].ToString()!;
                message.Body    = row["EmailText"].ToString();
                message.IsBodyHtml = true;
                new SmtpClient(smtp) { UseDefaultCredentials = true }.Send(message);
            }

            _db.ExecuteStoredProc("sp_MarkAsSent",
            [
                new SqlParameter("@id", SqlDbType.Int) { Value = ds.Tables[1].Rows[0][0].ToString() }
            ]);
        }
        return Json(new { Message = "Email Sent" });
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private void LogAuditFail(int formId, string action, string userId, Exception ex)
    {
        try
        {
            _db.ExecuteStoredProc("sp_InsertAuditLog",
            [
                new SqlParameter("@FormId",     SqlDbType.Int)      { Value = formId },
                new SqlParameter("@ActionName", SqlDbType.VarChar)  { Value = action },
                new SqlParameter("@Result",     SqlDbType.VarChar)  { Value = "Fail" },
                new SqlParameter("@UserId",     SqlDbType.VarChar)  { Value = userId },
                new SqlParameter("@ErrorMsg",   SqlDbType.NVarChar) { Value = ex.ToString().Replace("'", " ") }
            ]);
        }
        catch { /* swallow */ }
    }

    // ── Request helper records ────────────────────────────────────────────────

    public record ReAssignRequest(int BillId, int Uid);
}
