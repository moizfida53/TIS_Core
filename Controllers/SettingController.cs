using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

/// <summary>
/// Manages system configuration, provider setup, and call-classification policy rules.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class SettingController : Controller
{
    private readonly DB _db;
    private readonly ILogger<SettingController> _logger;

    public SettingController(DB db, ILogger<SettingController> logger)
    {
        _db     = db;
        _logger = logger;
    }

    // ── Views ─────────────────────────────────────────────────────────────────

    public IActionResult Index()
        => HttpContext.Session.GetString("EmpLoginName") is null ? View("AccessDenied") : View("Config");

    public IActionResult Policy()
        => HttpContext.Session.GetString("EmpLoginName") is null ? View("AccessDenied") : View("ManageCallType");

    public IActionResult Provider()
        => HttpContext.Session.GetString("EmpLoginName") is null ? View("AccessDenied") : View();

    // ── Policy helpers ────────────────────────────────────────────────────────

    [HttpPost]
    public IActionResult FillTransType([FromBody] Models.Policy ct)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@ProviderID", SqlDbType.Int) { Value = ct.ProviderId }
            ];
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetCallRecordTransTypes", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Models.Policy { TransType = r["TRANS_TYPE"].ToString() })
                .ToList();
            return Json(new { dtTransType = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "FillTransType failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult FillDesc([FromBody] Models.Policy ct)
    {
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@TransType",  SqlDbType.VarChar) { Value = ct.TransType ?? string.Empty },
                new SqlParameter("@ProviderID", SqlDbType.Int)     { Value = ct.ProviderId }
            ];
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetCallRecordDescriptions", p);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Models.Policy { Description = r["DESCRIPTION"].ToString() })
                .ToList();
            return Json(new { dtdesc = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "FillDesc failed");
            return Json(new { Fail = true });
        }
    }

    [HttpGet]
    public IActionResult GetCallType()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetCallTypes");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new CallType { Id = Convert.ToInt32(r["ID"]), Name = r["Name"].ToString()! })
                .ToList();
            return Json(new { CallTypeList = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetCallType failed");
            return Json(new { Fail = true });
        }
    }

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
            _logger.LogError(ex, "GetLineTypes failed");
            return Json(new { Fail = true });
        }
    }

    [HttpGet]
    public IActionResult GetEmployee()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetEmpCallId");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new EmpSub
                {
                    Uid          = Convert.ToInt32(r["UID"]),
                    EmployeeName = r["NAME"].ToString(),
                    Org          = r["ORG"].ToString(),
                    SubNoId      = Convert.ToInt32(r["Subs_no_ID"]),
                    SubNo        = r["SUB_NO"].ToString()
                }).ToList();
            return Json(new { dtEmp = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetEmployee failed");
            return Json(new { Fail = true });
        }
    }

    [HttpGet]
    public IActionResult GetPolicy()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetAllPolicies");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Models.Policy
                {
                    Id           = Convert.ToInt32(r["id"]),
                    ProviderId   = Convert.ToInt32(r["provider"]),
                    ProviderName = r["providername"].ToString(),
                    TransType    = r["Provider_type_desc"].ToString(),
                    Description  = r["destination_desc"].ToString(),
                    CallTypeId   = Convert.ToInt32(r["call_type"]),
                    CallType     = r["call_type_desc"].ToString(),
                    LineTypeId   = Convert.ToInt32(r["LineType"]),
                    LineType     = r["LineTypeName"].ToString(),
                    IsAll        = Convert.ToBoolean(r["IsAll"]),
                    IsSupImp     = Convert.ToBoolean(r["Superimpose_train"])
                }).ToList();
            return Json(new { dtPolicy = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetPolicy failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult AddPolicy([FromBody] Models.Policy policy)
    {
        var uid = HttpContext.Session.GetString("EmpUID") ?? "0";
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@ProviderID",  SqlDbType.Int)      { Value = policy.ProviderId },
                new SqlParameter("@TransType",   SqlDbType.VarChar)  { Value = policy.TransType   ?? (object)DBNull.Value },
                new SqlParameter("@Destination", SqlDbType.VarChar)  { Value = policy.Description ?? (object)DBNull.Value },
                new SqlParameter("@CallTypeID",  SqlDbType.Int)      { Value = policy.CallTypeId },
                new SqlParameter("@IsAll",       SqlDbType.Bit)      { Value = policy.IsAll },
                new SqlParameter("@IsSupImp",    SqlDbType.Bit)      { Value = policy.IsSupImp },
                new SqlParameter("@LineTypeID",  SqlDbType.Int)      { Value = policy.LineTypeId },
                new SqlParameter("@IsAllDesc",   SqlDbType.Bit)      { Value = policy.IsAllDesc },
                new SqlParameter("@EmpIds",      SqlDbType.VarChar)  { Value = policy.Emp is not null ? string.Join(",", policy.Emp) : (object)DBNull.Value },
                new SqlParameter("@NumIds",      SqlDbType.VarChar)  { Value = policy.Num is not null ? string.Join(",", policy.Num) : (object)DBNull.Value },
                new SqlParameter("@UserId",      SqlDbType.VarChar)  { Value = uid }
            ];
            _db.ExecuteStoredProc("sp_AddPolicy", p);
            return Json(new { Message = "Policy Added Successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AddPolicy failed");
            LogAuditFail(18, "ADD POLICY", uid, ex);
            return Json(new { Message = "Error Please Contact Your Manager" });
        }
    }

    [HttpPost]
    public IActionResult UpdatePolicy([FromBody] Models.Policy policy)
    {
        var uid = HttpContext.Session.GetString("EmpUID") ?? "0";
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@ID",      SqlDbType.Int)     { Value = policy.Id },
                new SqlParameter("@IsAll",   SqlDbType.Bit)     { Value = policy.IsAll },
                new SqlParameter("@IsSupImp",SqlDbType.Bit)     { Value = policy.IsSupImp },
                new SqlParameter("@EmpIds",  SqlDbType.VarChar) { Value = policy.Emp is not null ? string.Join(",", policy.Emp) : (object)DBNull.Value },
                new SqlParameter("@NumIds",  SqlDbType.VarChar) { Value = policy.Num is not null ? string.Join(",", policy.Num) : (object)DBNull.Value },
                new SqlParameter("@UserId",  SqlDbType.VarChar) { Value = uid }
            ];
            _db.ExecuteStoredProc("sp_UpdatePolicy", p);
            return Json(new { Message = "Policy Updated Successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "UpdatePolicy failed");
            LogAuditFail(18, "UPDATE POLICY", uid, ex);
            return Json(new { Message = "Error Please Contact Your Manager" });
        }
    }

    [HttpPost]
    public IActionResult ApplyPolicy()
    {
        try
        {
            _db.ExecuteStoredProc("sp_ApplyPolicy");
            return Json(new { Message = "Policy Applied Successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "ApplyPolicy failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult DeletePolicy([FromBody] Models.Policy policy)
    {
        try
        {
            _db.ExecuteStoredProc("sp_DeletePolicy",
            [
                new SqlParameter("@ID", SqlDbType.VarChar) { Value = policy.Id }
            ]);
            return Json(new { Message = "Deleted Successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "DeletePolicy failed");
            return Json(new { Fail = true });
        }
    }

    [HttpGet]
    public IActionResult GetPolicyDetail([FromQuery] int id)
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetPolicyDetail", [new SqlParameter("@ID", id)]);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Models.Policy { Id = Convert.ToInt32(r["Sub_No_ID"]) })
                .ToList();
            return Json(new { dtID = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetPolicyDetail failed");
            return Json(new { Fail = true });
        }
    }

    [HttpGet]
    public IActionResult GetEmpList([FromQuery] int id)
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetPolicyEmpList", [new SqlParameter("@ID", id)]);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Employee { EmpName = r["NAME"].ToString(), EmpNo = r["EMPLOYEENO"].ToString() })
                .ToList();
            return Json(new { dtEmp = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetEmpList failed");
            return Json(new { Fail = true });
        }
    }

    // ── Configuration ─────────────────────────────────────────────────────────

    [HttpGet]
    public IActionResult GetConfig()
    {
        try
        {
            var ds = _db.ExecuteStoredProcDataSet("sp_GetConfig");
            var r  = ds.Tables[0].Rows[0];
            return Json(new
            {
                dtConfig = new Config
                {
                    EmpReminder        = r["EmpReminder"].ToString(),
                    MgrReminder        = r["MgrComplaintReminder"].ToString(),
                    FbReminder         = r["ForceBillReminder"].ToString(),
                    LmReminder         = r["LMReminder"].ToString(),
                    Smtp               = r["SMTPSettings"].ToString(),
                    AdminEmail         = r["AdminEmail"].ToString(),
                    HostUrl            = r["HostUrl"].ToString(),
                    SupGrade           = r["SuperGrade"].ToString(),
                    EnableGrade        = Convert.ToBoolean(r["EnableGrade"]),
                    DntSndEmail        = Convert.ToBoolean(r["NotSendMail"]),
                    HidePerCalls       = Convert.ToBoolean(r["HidePersonalCalls"]),
                    GmApp              = Convert.ToBoolean(r["skipGMApproval"]),
                    EnableDiscrepancy  = Convert.ToBoolean(r["EnableDiscrepancy"]),
                    SkipAppBusZero     = Convert.ToBoolean(r["SkipApprovalBuss"]),
                    DedBusCharges      = Convert.ToBoolean(r["DedBussinessCharges"]),
                    ZeroUnlimited      = Convert.ToBoolean(r["BusinessZeroAsUnlimited"]),
                    AlwWav             = Convert.ToBoolean(r["AllowWaiver"]),
                    EnableDelete       = Convert.ToBoolean(r["DeleteBut"]),
                    AlwTrainFb         = Convert.ToBoolean(r["AllowTrainForceBill"]),
                    HideAllowanceLimit = Convert.ToBoolean(r["HideAllowanceLimit"]),
                    HidePersonalLimit  = Convert.ToBoolean(r["HidePersonalLimit"])
                }
            });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetConfig failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult SaveConfig([FromBody] Config config)
    {
        var uid = HttpContext.Session.GetString("EmpUID") ?? "0";
        try
        {
            SqlParameter[] p =
            [
                new SqlParameter("@EmpReminder",        SqlDbType.VarChar) { Value = config.EmpReminder        ?? string.Empty },
                new SqlParameter("@MgrReminder",        SqlDbType.VarChar) { Value = config.MgrReminder        ?? string.Empty },
                new SqlParameter("@FbReminder",         SqlDbType.VarChar) { Value = config.FbReminder         ?? string.Empty },
                new SqlParameter("@LmReminder",         SqlDbType.VarChar) { Value = config.LmReminder         ?? string.Empty },
                new SqlParameter("@Smtp",               SqlDbType.VarChar) { Value = config.Smtp               ?? string.Empty },
                new SqlParameter("@AdminEmail",         SqlDbType.VarChar) { Value = config.AdminEmail         ?? string.Empty },
                new SqlParameter("@HostUrl",            SqlDbType.VarChar) { Value = config.HostUrl            ?? string.Empty },
                new SqlParameter("@SupGrade",           SqlDbType.VarChar) { Value = config.SupGrade           ?? string.Empty },
                new SqlParameter("@EnableGrade",        SqlDbType.Bit)     { Value = config.EnableGrade },
                new SqlParameter("@DntSndEmail",        SqlDbType.Bit)     { Value = config.DntSndEmail },
                new SqlParameter("@HidePerCalls",       SqlDbType.Bit)     { Value = config.HidePerCalls },
                new SqlParameter("@GmApp",              SqlDbType.Bit)     { Value = config.GmApp },
                new SqlParameter("@EnableDiscrepancy",  SqlDbType.Bit)     { Value = config.EnableDiscrepancy },
                new SqlParameter("@SkipAppBusZero",     SqlDbType.Bit)     { Value = config.SkipAppBusZero },
                new SqlParameter("@DedBusCharges",      SqlDbType.Bit)     { Value = config.DedBusCharges },
                new SqlParameter("@ZeroUnlimited",      SqlDbType.Bit)     { Value = config.ZeroUnlimited },
                new SqlParameter("@AlwWav",             SqlDbType.Bit)     { Value = config.AlwWav },
                new SqlParameter("@EnableDelete",       SqlDbType.Bit)     { Value = config.EnableDelete },
                new SqlParameter("@AlwTrainFb",         SqlDbType.Bit)     { Value = config.AlwTrainFb },
                new SqlParameter("@HideAllowanceLimit", SqlDbType.Bit)     { Value = config.HideAllowanceLimit },
                new SqlParameter("@HidePersonalLimit",  SqlDbType.Bit)     { Value = config.HidePersonalLimit },
                new SqlParameter("@UserId",             SqlDbType.VarChar) { Value = uid }
            ];
            _db.ExecuteStoredProc("sp_SaveConfig", p);
            return Json(new { Message = "Configuration Saved Successfully" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "SaveConfig failed");
            LogAuditFail(17, "Save Configuration", uid, ex);
            return Json(new { Message = ex.ToString() });
        }
    }

    // ── Provider management ───────────────────────────────────────────────────

    [HttpGet]
    public IActionResult GetProvider()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetProviderList");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Provider
                {
                    Id        = Convert.ToInt32(r["ID"]),
                    Name      = r["Name"].ToString()!,
                    IsVoip    = Convert.ToBoolean(r["IsVoip"]),
                    CountryId = Convert.ToInt32(r["COUNTRYID"])
                }).ToList();
            return Json(new { ProviderList = list });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "GetProvider failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult AddProvider([FromBody] Provider provider)
    {
        try
        {
            _db.ExecuteStoredProc("sp_AddProvider",
            [
                new SqlParameter("@Name",   SqlDbType.VarChar) { Value = provider.Name },
                new SqlParameter("@IsVoip", SqlDbType.Bit)     { Value = provider.IsVoip ?? false }
            ]);
            return Json(new { Message = "Success" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "AddProvider failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult UpdateProvider([FromBody] Provider provider)
    {
        try
        {
            _db.ExecuteStoredProc("sp_UpdateProvider",
            [
                new SqlParameter("@ID",     SqlDbType.Int)     { Value = provider.Id },
                new SqlParameter("@Name",   SqlDbType.VarChar) { Value = provider.Name },
                new SqlParameter("@IsVoip", SqlDbType.Bit)     { Value = provider.IsVoip ?? false }
            ]);
            return Json(new { Message = "Success" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "UpdateProvider failed");
            return Json(new { Fail = true });
        }
    }

    [HttpPost]
    public IActionResult DeleteProvider([FromBody] Provider provider)
    {
        try
        {
            _db.ExecuteStoredProc("sp_DeleteProvider",
            [
                new SqlParameter("@ID", SqlDbType.Int) { Value = provider.Id }
            ]);
            return Json(new { Message = "Success" });
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "DeleteProvider failed");
            return Json(new { Fail = true });
        }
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
}
