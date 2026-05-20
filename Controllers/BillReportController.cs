// =============================================================================
// BillReportController.cs
// =============================================================================
using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class BillReportController : Controller
{
    private readonly DB _db;
    public BillReportController(DB db) => _db = db;

    public IActionResult Index()      => View();
    public IActionResult BillReport() => View();

    [HttpGet]
    public IActionResult GetReport([FromQuery] bool isStatus)
    {
        try
        {
            SqlParameter[] p = [new SqlParameter("@IsStatus", SqlDbType.Bit) { Value = isStatus }];
            var ds   = _db.ExecuteStoredProcDataSet("sp_BillReport", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new BillStatus { Id = Convert.ToInt32(r["ID"]), Name = r["Name"].ToString()! })
                .ToList();
            return Json(new { dtStatus = list });
        }
        catch { return Json(new { Fail = true }); }
    }

    [HttpGet]
    public IActionResult GetReportFiltersData()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetSalesReportFilterData");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Company { Id = Convert.ToInt32(r["ID"]), CompanyName = r["CompanyName"].ToString()! })
                .ToList();
            return Json(new { CompanyList = list });
        }
        catch { return Json(new { Fail = true }); }
    }

    [HttpPost]
    public IActionResult Search([FromBody] Search search)
    {
        if (string.IsNullOrEmpty(HttpContext.Session.GetString("EmpUID")))
            return Json(new { Fail = true });

        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@Month",     SqlDbType.Int) { Value = search.Month },
                new SqlParameter("@Year",      SqlDbType.Int) { Value = search.Year },
                new SqlParameter("@Status",    SqlDbType.Int) { Value = search.Status },
                new SqlParameter("@CompanyId", SqlDbType.Int) { Value = search.CompanyId }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_BillReportSearch", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new BillReport
            {
                BillId          = Convert.ToInt32(r["BILL_ID"]),
                SubNo           = r["SUB_NO"].ToString(),
                EmployeeNo      = r["EMPLOYEENO"].ToString(),
                EmployeeName    = r["EMPLOYEENAME"].ToString(),
                BillDate        = r["BILLDATE"].ToString(),
                TotalAmount     = r["TOTALAMOUNT"].ToString(),
                ManagerName     = r["ManagerName"].ToString(),
                BillStatus      = r["BillStatus"].ToString(),
                DateIdentified  = r["DateIdentified"].ToString(),
                LastUpdatedOn   = r["LASTUPDATEDON"].ToString(),
                ApprovedDate    = r["ApprovedDate"].ToString(),
                DeductibleAmount= r["DEDUCTIBLEAMOUNT"].ToString(),
                BusinessCharges = r["BUSINESSCHARGES"].ToString(),
                SubDescription  = r["SUB_DESC"].ToString(),
                Company         = r["CompanyName"].ToString(),
                PayrollCategory = r["PAYROLLCATEGORY"].ToString()
            }).ToList();

            return Json(new { dtData = list });
        }
        catch { return Json(new { Fail = true }); }
    }
}
