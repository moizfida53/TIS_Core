using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class PivotController : Controller
{
    private readonly DB _db;
    public PivotController(DB db) => _db = db;

    public IActionResult Index() => View();
    public IActionResult Pivot() => View();

    [HttpGet]
    public IActionResult GetPivot()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_vwSub1Pivot");
            var list = ds.Tables[1].Rows.Cast<DataRow>().Select(r => new Models.Pivot
            {
                SubNo     = Convert.ToInt32(r["SUB_NO"]),
                TransType = r["TRANS_TYPE"].ToString(),
                Amount    = Convert.ToDecimal(r["AMOUNT"]),
                BillDate  = r["BILLDATE"].ToString()
            }).ToList();

            return Json(new { dtPivot = list });
        }
        catch { return Json(new { Fail = true }); }
    }

    [HttpPost]
    public IActionResult Save([FromBody] PivotData value)
    {
        try
        {
            _db.ExecuteStoredProc("sp_SavePivot",
            [
                new SqlParameter("@Object", SqlDbType.NVarChar) { Value = value.Object ?? string.Empty }
            ]);
            return Json("Success");
        }
        catch { return Json(new { Fail = true }); }
    }

    [HttpGet]
    public IActionResult Restore()
    {
        try
        {
            var ds     = _db.ExecuteStoredProcDataSet("sp_RestorePivot");
            var result = ds.Tables[0].Rows.Count > 0 ? ds.Tables[0].Rows[0]["Object"].ToString() : string.Empty;
            return Json(new { dtPivot = result });
        }
        catch { return Json(new { Fail = true }); }
    }
}
