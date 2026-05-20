using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class ReportController : Controller
{
    private readonly DB _db;
    public ReportController(DB db) => _db = db;

    public IActionResult Index()  => View();
    public IActionResult Report() => View();

    [HttpGet]
    public IActionResult GetReport([FromQuery] bool isStatus)
    {
        try
        {
            SqlParameter[] p = [new SqlParameter("@IsStatus", SqlDbType.Bit) { Value = isStatus }];
            var ds        = _db.ExecuteStoredProcDataSet("sp_Report", p);
            var providers = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Provider { Id = Convert.ToInt32(r["ID"]), Name = r["Name"].ToString()! }).ToList();
            var statuses  = ds.Tables.Count > 1
                ? ds.Tables[1].Rows.Cast<DataRow>()
                    .Select(r => new BillStatus { Id = Convert.ToInt32(r["ID"]), Name = r["Name"].ToString()! }).ToList()
                : new List<BillStatus>();

            return Json(new { ProviderList = providers, dtStatus = statuses });
        }
        catch { return Json(new { Fail = true }); }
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
                new SqlParameter("@Status",   SqlDbType.Int) { Value = search.Status },
                new SqlParameter("@Provider", SqlDbType.Int) { Value = search.Provider }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_ReportSearch", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new BillData
            {
                BillId       = Convert.ToInt32(r["BILL_ID"]),
                SubNo        = r["SUB_NO"].ToString(),
                EmployeeName = r["EMPLOYEENAME"].ToString(),
                BillDate     = r["BILLDATE"].ToString(),
                TotalAmount  = r["TOTALAMOUNT"].ToString(),
                LmEmail      = r["LMEmail"].ToString()
            }).ToList();

            return Json(new { dtData = list });
        }
        catch { return Json(new { Fail = true }); }
    }
}
