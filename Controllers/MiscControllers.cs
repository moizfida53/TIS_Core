using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

// =============================================================================
// EmailSMSReportController
// =============================================================================
/// <summary>
/// Provides search / filter views over the historical email and SMS send logs.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class EmailSmsReportController : Controller
{
    private readonly DB _db;
    public EmailSmsReportController(DB db) => _db = db;

    public IActionResult EmailSmsReport() => View();

    [HttpPost]
    public IActionResult SearchEmail([FromBody] EmailSms.EmailSmsSearch search)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@StartDate", SqlDbType.DateTime) { Value = search.StartDate },
                new SqlParameter("@EndDate",   SqlDbType.DateTime) { Value = search.EndDate },
                new SqlParameter("@Sent",      SqlDbType.Int)      { Value = search.Status }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_EmailReport", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new SendEmail
            {
                Id           = Convert.ToInt32(r["Id"]),
                TemplateId   = Convert.ToInt32(r["TemplateId"]),
                TemplateName = r["TemplateName"].ToString(),
                Subject      = r["Subject"].ToString(),
                EmailText    = r["Body"].ToString(),
                EmailFrom    = r["EmailFrom"].ToString(),
                EmailTo      = r["EmailTo"].ToString(),
                IsSent       = Convert.ToInt16(r["IsSent"]),
                SentOn       = r["SentOn"].ToString()
            }).ToList();

            return Json(new { dtEmailReport = list });
        }
        catch { return Json(new { Fail = true }); }
    }

    [HttpPost]
    public IActionResult SearchSms([FromBody] EmailSms.EmailSmsSearch search)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@StartDate", SqlDbType.DateTime) { Value = search.StartDate },
                new SqlParameter("@EndDate",   SqlDbType.DateTime) { Value = search.EndDate },
                new SqlParameter("@Sent",      SqlDbType.Int)      { Value = search.Status }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_SMSReport", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new SmsTemplate
            {
                Id              = Convert.ToInt32(r["ID"]),
                SmsTemplateId   = Convert.ToInt32(r["SMSTemplateID"]),
                SmsTemplateName = r["SMSTemplateName"].ToString()!,
                SmsTo           = r["SMSTo"].ToString(),
                Message         = r["Message"].ToString()!
            }).ToList();

            return Json(new { dtSMSReport = list });
        }
        catch { return Json(new { Fail = true }); }
    }
}

// =============================================================================
// TelephoneController
// =============================================================================
/// <summary>
/// Serves the Manage Telephone page and dropdown data for line types and cost centres.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class TelephoneController : Controller
{
    private readonly DB _db;
    public TelephoneController(DB db) => _db = db;

    public IActionResult Telephone()
        => HttpContext.Session.GetString("EmpLoginName") is null ? View("AccessDenied") : View();

    [HttpGet]
    public IActionResult GetLineTypes()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetLineTypes");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new { Id = r.Field<int>("Id"), Name = r.Field<string>("LineType") })
                .ToList();
            return Json(list);
        }
        catch (Exception ex)
        {
            return Json(new { Error = ex.Message });
        }
    }

    [HttpGet]
    public IActionResult GetCostCenter()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetCostCenter");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new
                {
                    Id   = r.Field<int>("Id"),
                    Code = r.Field<string>("Code"),
                    Name = r.Field<string>("CostCenter_Name")
                }).ToList();
            return Json(list);
        }
        catch (Exception ex)
        {
            return Json(new { Error = ex.Message });
        }
    }
}

// =============================================================================
// IndexController
// =============================================================================
/// <summary>
/// Default landing controller — all roles.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin, Roles.Employee)]
public class IndexController : Controller
{
    public IActionResult Index() => View();
}

// =============================================================================
// MarsaAPIController
// =============================================================================
/// <summary>
/// External API endpoints consumed by the Marsa mobile application.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class MarsaApiController : Controller
{
    private readonly DB _db;
    public MarsaApiController(DB db) => _db = db;

    public IActionResult Index() => View();

    [HttpGet]
    public IActionResult GetCountOfBillsByUserName([FromQuery] string userName)
    {
        try
        {
            var ds = _db.ExecuteStoredProcDataSet("API_GetCountofBillsByUserName",
                [new SqlParameter("@userName", SqlDbType.NVarChar) { Value = userName }]);

            return ds?.Tables[0].Rows.Count > 0
                ? Json(new { Message = "Success", countofBills = ds.Tables[0].Rows[0]["CountOfBill"] })
                : Json(new { Message = "No Data Found" });
        }
        catch { return Json(new { Message = "Fail" }); }
    }

    [HttpGet]
    public IActionResult GetPendingApprovalCountByUserName([FromQuery] string userName)
    {
        try
        {
            var ds = _db.ExecuteStoredProcDataSet("API_GetPendingApprovalCountByUserName",
                [new SqlParameter("@userName", SqlDbType.NVarChar) { Value = userName }]);

            return ds?.Tables[0].Rows.Count > 0
                ? Json(new { Message = "Success", countofBills = ds.Tables[0].Rows[0]["CountOfBill"] })
                : Json(new { Message = "No Data Found" });
        }
        catch { return Json(new { Message = "Fail" }); }
    }

    [HttpGet]
    public IActionResult GetBillDetailsByBillId([FromQuery] int billId)
    {
        try
        {
            var ds = _db.ExecuteStoredProcDataSet("API_GetBillDetailsByBillId",
                [new SqlParameter("@billId", SqlDbType.Int) { Value = billId }]);

            if (ds.Tables[0].Rows.Count == 0) return Json(new { Message = "No Data Found" });

            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new
            {
                BillId           = Convert.ToInt32(r["BILL_ID"]),
                BillDate         = Convert.ToDateTime(r["BILLDATE"]),
                SubNo            = r["SUB_NO"].ToString(),
                Name             = r["NAME"].ToString(),
                Org              = r["ORG"].ToString(),
                TotalAmount      = Convert.ToDecimal(r["TOTALAMOUNT"]),
                BusinessLimit    = Convert.ToDecimal(r["BUSSINESSLIMIT"]),
                BusinessCharges  = Convert.ToDecimal(r["BUSINESSCHARGES"]),
                DeductibleAmount = Convert.ToDecimal(r["DEDUCTIBLEAMOUNT"]),
                WaiverAmount     = Convert.ToDecimal(r["WAIVERAMOUNT"]),
                Comments         = r["COMMENTS"].ToString()
            }).ToList();

            return Json(new { Message = "Success", data = list });
        }
        catch { return Json(new { Message = "Fail" }); }
    }

    [HttpPost]
    public IActionResult UpdateBillByBillId([FromQuery] int billId, [FromQuery] int status, [FromQuery] string comments)
    {
        try
        {
            var ds = _db.ExecuteStoredProcDataSet("API_UpdateBillByBillId",
            [
                new SqlParameter("@billId",   SqlDbType.Int)      { Value = billId },
                new SqlParameter("@status",   SqlDbType.Int)      { Value = status },
                new SqlParameter("@comments", SqlDbType.NVarChar) { Value = comments }
            ]);

            return ds?.Tables[0].Rows[0]["Status"].ToString() == "Success"
                ? Json(new { Message = "Success" })
                : Json(new { Message = "Not Updated" });
        }
        catch { return Json(new { Message = "Fail" }); }
    }

    [HttpGet]
    public IActionResult ApprovalBillList([FromQuery] string username)
    {
        try
        {
            var ds = _db.ExecuteStoredProcDataSet("API_ApprovalBillList",
                [new SqlParameter("@Username", SqlDbType.NVarChar) { Value = username }]);

            if (ds.Tables[0].Rows.Count == 0) return Json(new { Message = "No Data Found" });

            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new
            {
                BillId               = Convert.ToInt32(r["BillID"]),
                BillAmount           = Convert.ToDecimal(r["BillAmount"]),
                BillDate             = Convert.ToDateTime(r["BillDate"]),
                EmployeeName         = r["EmployeeName"].ToString(),
                MobileNumber         = r["MobileNumber"].ToString(),
                BusinessCharges      = Convert.ToDecimal(r["BusinessCharges"]),
                PersonalCharges      = Convert.ToDecimal(r["PersonalCharges"]),
                WaiverAmount         = Convert.ToDecimal(r["WaiverAmount"]),
                WaiverComment        = r["WaiverComment"].ToString(),
                BussinessLimitCharges= Convert.ToDecimal(r["BussinessLimitCharges"]),
                Department           = r["Department"].ToString(),
                BussinessLimit       = Convert.ToDecimal(r["BussinessLimit"]),
                DeductibleAmount     = Convert.ToDecimal(r["DeductibleAmount"])
            }).ToList();

            return Json(new { Message = "Success", data = list });
        }
        catch { return Json(new { Message = "Fail" }); }
    }
}
