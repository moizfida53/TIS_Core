using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

// =============================================================================
// ReportChartController
// =============================================================================
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class ReportChartController : Controller
{
    private readonly DB _db;
    public ReportChartController(DB db) => _db = db;

    public IActionResult Index()       => View();
    public IActionResult ReportChart() => View();

    [HttpGet]
    public IActionResult GetReportChart()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_ReportChart");
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new Models.ReportChart
            {
                TransType = r["TRANS_TYPE"].ToString(),
                Amount    = r["Amount"].ToString(),
                Org       = r["ORG"].ToString()
            }).ToList();
            return Json(new { dtReportChart = list });
        }
        catch { return Json(new { Fail = true }); }
    }
}

// =============================================================================
// SAP_PendingController
// =============================================================================
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class SapPendingController : Controller
{
    private readonly DB _db;
    private readonly ILogger<SapPendingController> _logger;

    public SapPendingController(DB db, ILogger<SapPendingController> logger)
    {
        _db     = db;
        _logger = logger;
    }

    public IActionResult Index()       => View();
    public IActionResult SAP_Pending() => View();

    [HttpGet]
    public IActionResult GetSAPReport()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetSAPReport");
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new SapReport
            {
                BillId          = r["Bill_ID"].ToString(),
                BillDate        = r["BILLDATE"].ToString(),
                TelephoneNumber = r["SUB_NO"].ToString(),
                EmployeeNo      = r["EMPLOYEENO"].ToString(),
                EmployeeName    = r["EMPLOYEENAME"].ToString(),
                ManagerName     = r["LINEMANAGER"].ToString(),
                TotalAmount     = r["TOTALAMOUNT"].ToString(),
                BusinessCharges = r["BussCharged"].ToString(),
                PersonalCharges = r["PERSONALCHARGES"].ToString(),
                DeductibleAmount= r["DEDUCTIBLEAMOUNT"].ToString()
            }).ToList();

            return Json(new
            {
                dtbillDetails = list,
                PendingBills  = ds.Tables[1].Rows[0][0].ToString()
            });
        }
        catch (Exception ex)
        {
            AuditTrail(nameof(GetSAPReport), ex.ToString());
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult MarkAsPosted([FromBody] List<SapReport> value)
    {
        try
        {
            var username = HttpContext.Session.GetString("EmpLoginName") ?? string.Empty;
            foreach (var v in value)
            {
                _db.ExecuteStoredProc("sp_SAP_MarkAsPosted",
                [
                    new SqlParameter("@Username",        SqlDbType.NVarChar) { Value = username },
                    new SqlParameter("@Bill_ID",         SqlDbType.Int)      { Value = v.BillId },
                    new SqlParameter("@DeductibleAmount",SqlDbType.Decimal)  { Value = v.DeductibleAmount }
                ]);
            }
            return Json("'Success':'true'");
        }
        catch (Exception ex)
        {
            AuditTrail(nameof(MarkAsPosted), ex.ToString());
            return Json("'Fail':'true'");
        }
    }

    private void AuditTrail(string function, string error)
    {
        try
        {
            _db.ExecuteStoredProc("sp_Exception",
            [
                new SqlParameter("@Exception",    SqlDbType.NVarChar) { Value = error },
                new SqlParameter("@FunctionName", SqlDbType.NVarChar) { Value = function }
            ]);
        }
        catch { /* swallow */ }
    }
}

// =============================================================================
// DashboardController
// =============================================================================
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class DashboardController : Controller
{
    private readonly DB _db;
    private readonly ILogger<DashboardController> _logger;

    public DashboardController(DB db, ILogger<DashboardController> logger)
    {
        _db     = db;
        _logger = logger;
    }

    public IActionResult Index()
    {
        if (string.IsNullOrEmpty(HttpContext.Session.GetString("EmpLoginAs")))
            return View("AccessDenied");
        return View();
    }

    public IActionResult IndexNew()
    {
        var sessionValue = HttpContext.Session.GetString("EmpLoginAs");
        if (string.IsNullOrWhiteSpace(sessionValue))
            return View("AccessDenied");
        return View();
    }

    [HttpGet]
    public IActionResult GetDashboardData()
    {
        try
        {
            var ds = _db.ExecuteStoredProcDataSet("sp_GetDashboardData");
            return Json(new
            {
                Message                      = "Success",
                noOfUnIdentifiedBills        = ds.Tables[0].Rows[0][0].ToString(),
                totalAmountofUnAssignedBills = ds.Tables[1].Rows[0][0].ToString(),
                totalBillsinApprovalStage    = ds.Tables[2].Rows[0][0].ToString(),
                totalBillAmountforPOSTTOSAP  = ds.Tables[3].Rows[0][0].ToString(),
                dashboardChart1              = System.Text.Json.JsonSerializer.Serialize(ds.Tables[4]),
                dashboardChart2              = System.Text.Json.JsonSerializer.Serialize(ds.Tables[5]),
                dashboardChart3              = System.Text.Json.JsonSerializer.Serialize(ds.Tables[6]),
                dashboardChart4              = System.Text.Json.JsonSerializer.Serialize(ds.Tables[7])
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetDashboardData failed");
            return Json(new { Message = "Fail" });
        }
    }

    // ── Chart endpoints – all follow the same pattern ─────────────────────────

    [HttpGet]
    public IActionResult GetDashboardchart1data([FromQuery] int year)
        => RunChartQuery("sp_GetDashboardChart1", "TopBranchSales",
            [new SqlParameter("@Year", SqlDbType.Int) { Value = year }]);

    [HttpGet]
    public IActionResult GetDashboardchart2data([FromQuery] int year, [FromQuery] string transType)
        => RunChartQuery("sp_GetDashboardChart2", "TranstypewiseData",
            [
                new SqlParameter("@Year",       SqlDbType.Int)      { Value = year },
                new SqlParameter("@TRANS_TYPE", SqlDbType.NVarChar) { Value = transType }
            ]);

    [HttpGet]
    public IActionResult GetDashboardchart3data([FromQuery] string month, [FromQuery] int year)
        => RunChartQuery("sp_GetDashboardChart3", "monthTranstypewiseData",
            [
                new SqlParameter("@Year",  SqlDbType.Int) { Value = year },
                new SqlParameter("@Month", SqlDbType.Int) { Value = month }
            ]);

    [HttpGet]
    public IActionResult GetDashboardchart4data([FromQuery] int year)
        => RunChartQuery("sp_GetDashboardChart4", "TopBranchSales",
            [new SqlParameter("@Year", SqlDbType.Int) { Value = year }]);

    [HttpGet]
    public IActionResult GetDashboardchart5data([FromQuery] int year, [FromQuery] string calltypename)
        => RunChartQuery("sp_GetDashboardChart5", "calltypemonthlysale",
            [
                new SqlParameter("@Year",         SqlDbType.Int)      { Value = year },
                new SqlParameter("@calltypename", SqlDbType.NVarChar) { Value = calltypename }
            ]);

    [HttpGet]
    public IActionResult GetDashboardchart6data([FromQuery] int year, [FromQuery] string callType)
        => RunChartQuery("sp_GetDashboardChart6", "TopBranchSales",
            [
                new SqlParameter("@Year",      SqlDbType.Int)      { Value = year },
                new SqlParameter("@Call_type", SqlDbType.NVarChar) { Value = callType }
            ]);

    [HttpGet]
    public IActionResult GetDashboardchart7data([FromQuery] int year, [FromQuery] string outCountry, [FromQuery] string callType)
        => RunChartQuery("sp_GetDashboardChart7", "countrymonthlysale",
            [
                new SqlParameter("@Year",        SqlDbType.Int)      { Value = year },
                new SqlParameter("@Call_type",   SqlDbType.NVarChar) { Value = callType },
                new SqlParameter("@OUT_COUNTRY", SqlDbType.NVarChar) { Value = outCountry }
            ]);

    [HttpGet]
    public IActionResult Gettranstypedata()
    {
        // Use the recommended overload that accepts the `DB` instance from DI to avoid the obsolete API.
        var chart = new TransactionType().GetTransactionTypes(_db);
        return Json(chart);
    }

    [HttpGet]
    public IActionResult Getcalltypedetails([FromQuery] int year)
    {
        // Use the overload that accepts `DB`
        var chart = new TransactionType().GetCallTypes(_db, year);
        return Json(chart);
    }

    [HttpGet]
    public IActionResult GetINTCALLCNTdetails([FromQuery] int year, [FromQuery] string callType)
    {
        // Use the overload that accepts `DB`
        var chart = new TransactionType().GetInternationalCountrySums(_db, year, callType);
        return Json(chart);
    }

    [HttpGet]
    public IActionResult Getallcountryingrid([FromQuery] int year)
    {
        // Use the overload that accepts `DB`
        var chart = new TransactionType().GetCountryDetailsInGrid(_db, year);
        return Json(chart);
    }

    [HttpGet]
    public IActionResult Getallcountryingridmonthwise([FromQuery] int year, [FromQuery] int month)
    {
        // Use the overload that accepts `DB`
        var chart = new TransactionType().GetCountryMonthWiseInGrid(_db, year, month);
        return Json(chart);
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private IActionResult RunChartQuery(string spName, string resultKey, SqlParameter[] parameters)
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet(spName, parameters);
            var json = System.Text.Json.JsonSerializer.Serialize(ds.Tables[0]);
            return Json(new { Message = "Success", Result = new Dictionary<string, string> { [resultKey] = json } });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Chart query {SpName} failed", spName);
            return Json(new { Message = "Fail" });
        }
    }
}
