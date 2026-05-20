using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

/// <summary>
/// Provides audit trail search and detail drill-down.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class AuditReportController : Controller
{
    private readonly DB _db;

    public AuditReportController(DB db) => _db = db;

    public IActionResult Index()       => View();
    public IActionResult AuditReport() => View();

    [HttpGet]
    public IActionResult GetEmp()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetAllEmployeesForAudit");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Employee
                {
                    UserName = r["USERNAME"].ToString(),
                    EmpNo    = r["EMPLOYEENO"].ToString(),
                    Uid      = Convert.ToInt32(r["Uid"]),
                    EmpName  = r["NAME"].ToString()
                }).ToList();

            return Json(new { EmpList = list });
        }
        catch (Exception ex)
        {
            return Json(new { Error = ex.Message });
        }
    }

    [HttpPost]
    public IActionResult Search([FromBody] SearchR search)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@StartDate", SqlDbType.DateTime) { Value = search.StartDate },
                new SqlParameter("@EndDate",   SqlDbType.DateTime) { Value = search.EndDate },
                new SqlParameter("@Event",     SqlDbType.Int)      { Value = search.Event },
                new SqlParameter("@Uid",       SqlDbType.VarChar)  { Value = search.Uid ?? string.Empty },
                new SqlParameter("@Status",    SqlDbType.VarChar)  { Value = search.Status ?? string.Empty }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_AuditReportSearch", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new AuditReport
                {
                    Id         = Convert.ToInt32(r["ID"]),
                    ActionName = r["ACTION_NAME"].ToString(),
                    Result     = r["RESULT"].ToString(),
                    User       = r["USER"].ToString(),
                    UserId     = r["USERID"].ToString(),
                    Date       = r["DATE1"].ToString(),
                    FormId     = Convert.ToInt32(r["FORM_ID"])
                }).ToList();

            return Json(new { dtAuditReport = list });
        }
        catch (Exception ex)
        {
            return Json(new { Error = ex.Message });
        }
    }

    [HttpPost]
    public IActionResult Details([FromBody] Details detail)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@AtId", SqlDbType.Int) { Value = detail.AtId }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_AuditReportDetails", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Details
                {
                    Id        = Convert.ToInt32(r["ID"]),
                    Sno       = Convert.ToInt32(r["SNO"]),
                    AtId      = Convert.ToInt32(r["AT_ID"]),
                    OldValue  = r["OLD_VALUE"].ToString(),
                    NewValue  = r["NEW_VALUE"].ToString(),
                    FieldName = r["FIELD_NAME"].ToString()
                }).ToList();

            return Json(new { dtDetails = list });
        }
        catch (Exception ex)
        {
            return Json(new { Error = ex.Message });
        }
    }
}
