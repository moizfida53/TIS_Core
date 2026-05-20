using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using Microsoft.Extensions.Configuration;
using System.Data;
using System.Net.Mail;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

/// <summary>
/// Manages bulk email and SMS group dispatch, template management, and send logs.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
[RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
public class EmailSmsController : Controller
{
    private readonly DB _db;
    private readonly IConfiguration _config;
    private readonly ILogger<EmailSmsController> _logger;

    public EmailSmsController(DB db, IConfiguration config, ILogger<EmailSmsController> logger)
    {
        _db     = db;
        _config = config;
        _logger = logger;
    }

    public IActionResult EmailSms() => View();

    // ── Email Groups ──────────────────────────────────────────────────────────

    [HttpGet]
    public IActionResult GetGroups()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetGroups");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new EmailSms.EmailGroup { GroupId = Convert.ToInt32(r["GroupID"]), GroupName = r["GroupName"].ToString() })
                .ToList();
            return Json(new { dtGroups = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetGroups)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult SendEmail([FromBody] EmailSms.EmailGroup value)
    {
        try
        {
            var dedupEmails = string.Join(",",
                (value.Emails ?? string.Empty).Replace(" ", "").Split(',').Reverse().Distinct());

            SqlParameter[] p =
            [
                new SqlParameter("@GroupList",  SqlDbType.VarChar)  { Value = value.CheckedGroupList ?? string.Empty },
                new SqlParameter("@Subject",    SqlDbType.VarChar)  { Value = value.Subject          ?? string.Empty },
                new SqlParameter("@TemplateID", SqlDbType.Int)      { Value = value.TemplateId },
                new SqlParameter("@Email",      SqlDbType.NVarChar) { Value = dedupEmails }
            ];

            var ds   = _db.ExecuteStoredProcDataSet("sp_SendGroupEmail", p);
            var host = ds.Tables[1].Rows[0]["smtpsettings"].ToString()!;

            foreach (DataRow row in ds.Tables[0].Rows)
            {
                try
                {
                    DispatchGroupEmail(row, host, bodyField: "Body");
                    MarkGroupEmailSent(row["ID"].ToString()!);
                }
                catch (Exception ex)
                {
                    LogAuditFail("SendEmail-inner", ex, formId: 4);
                }
            }

            return Json(new { Message = "Success" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(SendEmail)); return Json(new { Message = "Error" }); }
    }

    [HttpGet]
    public IActionResult GetTemplate()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GroupEmailTemplate");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Template
                {
                    TemplateId   = Convert.ToInt32(r["Template_ID"]),
                    TemplateName = r["TemplateName"].ToString()!,
                    Subject      = r["TemplateName"].ToString()!,
                    TemplateText = r["Body"].ToString()!
                }).ToList();
            return Json(new { dtTemplate = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetTemplate)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult GetEmails([FromBody] EmailSms.EmailGroup value)
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetEmails",
                [new SqlParameter("@GroupID", SqlDbType.NVarChar) { Value = value.GroupIds ?? string.Empty }]);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new Email { Emails = r["Emails"].ToString()! })
                .ToList();
            return Json(new { dtEmail = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetEmails)); return Json(new { Message = "Error" }); }
    }

    [HttpGet]
    public IActionResult GetEmployees()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetEmployeesForGroup");
            var emp1 = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new EmailSms.Employees { Uid = Convert.ToInt32(r["UID"]), Username = r["USERNAME"].ToString(), Email = r["Email"].ToString(), Org = r["ORG"].ToString() })
                .ToList();
            var emp2 = ds.Tables[1].Rows.Cast<DataRow>()
                .Select(r => new EmailSms.Employees { Uid = Convert.ToInt32(r["UID"]), Username = r["USERNAME"].ToString(), SubNo = r["SUB_NO"].ToString(), Org = r["ORG"].ToString() })
                .ToList();
            return Json(new { dtEmpList = emp1, dtEmpList1 = emp2 });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetEmployees)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult AddUpdateGroup([FromBody] EmailSms.Employees value)
    {
        try
        {
            var uids = value.Emp is not null ? string.Join(",", value.Emp) : string.Empty;
            _db.ExecuteStoredProc("sp_AddUpdateGroup",
            [
                new SqlParameter("@UIDs",      SqlDbType.NVarChar) { Value = uids },
                new SqlParameter("@GroupName", SqlDbType.NVarChar) { Value = value.GroupName ?? string.Empty },
                new SqlParameter("@GroupID",   SqlDbType.Int)      { Value = value.GroupId },
                new SqlParameter("@IsUpdated", SqlDbType.Int)      { Value = value.IsUpdated }
            ]);
            return Json(new { Message = "Success" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(AddUpdateGroup)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult GetGroupDetails([FromBody] EmailSms.EmailGroup value)
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetGroupDetails",
                [new SqlParameter("@GroupID", SqlDbType.NVarChar) { Value = value.GroupId }]);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new EmailSms.Employees { Uid = Convert.ToInt32(r["UID"]) })
                .ToList();
            return Json(new { dtUIDs = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetGroupDetails)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult DeleteGroup([FromBody] EmailSms.EmailGroup value)
    {
        try
        {
            _db.ExecuteStoredProc("sp_DeleteGroup",
                [new SqlParameter("@GroupID", SqlDbType.Int) { Value = value.GroupId }]);
            return Json(new { Message = "Deleted Successfully" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(DeleteGroup)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult CreateTemplate([FromBody] Template value)
    {
        try
        {
            _db.ExecuteStoredProc("sp_CreateTemplate",
            [
                new SqlParameter("@TemplateName", SqlDbType.NVarChar) { Value = value.TemplateName },
                new SqlParameter("@Subject",      SqlDbType.NVarChar) { Value = value.Subject },
                new SqlParameter("@TemplateText", SqlDbType.NVarChar) { Value = value.TemplateText }
            ]);
            return Json(new { Message = "Added Successfully" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(CreateTemplate)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult SaveTemplate([FromBody] Template value)
    {
        try
        {
            _db.ExecuteStoredProc("sp_SaveTemplate",
            [
                new SqlParameter("@TemplateName", SqlDbType.NVarChar) { Value = value.TemplateName },
                new SqlParameter("@Subject",      SqlDbType.NVarChar) { Value = value.Subject },
                new SqlParameter("@TemplateText", SqlDbType.NVarChar) { Value = value.TemplateText },
                new SqlParameter("@TemplateId",   SqlDbType.NVarChar) { Value = value.TemplateId }
            ]);
            return Json(new { Message = "Added Successfully" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(SaveTemplate)); return Json(new { Message = "Error" }); }
    }

    // ── SMS Groups ────────────────────────────────────────────────────────────

    [HttpGet]
    public IActionResult GetSmsGroups()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetSMSGroups");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new EmailSms.EmailGroup { GroupId = Convert.ToInt32(r["GroupID"]), GroupName = r["GroupName"].ToString() })
                .ToList();
            return Json(new { dtSMSGroups = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetSmsGroups)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult GetMobileNo([FromBody] EmailSms.SmsGroup value)
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetMobileNos",
                [new SqlParameter("@GroupID", SqlDbType.NVarChar) { Value = value.GroupIds ?? string.Empty }]);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new EmailSms.Mobile { MobileNo = r["MobileNo"].ToString() })
                .ToList();
            return Json(new { dtMobile = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetMobileNo)); return Json(new { Message = "Error" }); }
    }

    [HttpGet]
    public IActionResult GetSmsTemplate()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GroupSMSTemplate");
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new SmsTemplate
                {
                    SmsTemplateId   = Convert.ToInt32(r["SMSTemplate_ID"]),
                    SmsTemplateName = r["SMSTemplateName"].ToString()!,
                    Message         = r["Message"].ToString()!,
                    Language        = Convert.ToInt32(r["Language"])
                }).ToList();
            return Json(new { dtTemplate = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetSmsTemplate)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult SendSms([FromBody] EmailSms.SmsGroup value)
    {
        var smsUser = _config["SMSSenderUserName"] ?? string.Empty;
        var smsPwd  = _config["SMSSenderPassword"] ?? string.Empty;
        var smsSid  = _config["SMSSenderID"]       ?? string.Empty;
        var lang    = string.IsNullOrEmpty(value.Language.ToString()) ? "1" : value.Language.ToString();

        try
        {
            var numbers = (value.MobileNos ?? string.Empty)
                .Replace(" ", "").Split(',').Reverse().Distinct().ToList();

            foreach (var mobile in numbers)
            {
                var url      = $"http://www.brazilboxtech.com/api/send.aspx?username={smsUser}&password={smsPwd}&language={lang}&sender={smsSid}&mobile=965{mobile}&message= {value.Sms}";
                var response = new HttpClient().GetStringAsync(url).Result;
                int isSent   = response.Contains("OK") ? 1 : 0;

                _db.ExecuteStoredProc("sp_SMSLog",
                [
                    new SqlParameter("@TemplateID", SqlDbType.Int)      { Value = value.TemplateId },
                    new SqlParameter("@SMSTo",      SqlDbType.NVarChar) { Value = mobile },
                    new SqlParameter("@Message",    SqlDbType.NVarChar) { Value = value.Sms ?? string.Empty },
                    new SqlParameter("@IsSent",     SqlDbType.Int)      { Value = isSent },
                    new SqlParameter("@Language",   SqlDbType.Int)      { Value = lang }
                ]);
            }

            return Json(new { Message = "Success" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(SendSms)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult CreateSmsTemplate([FromBody] SmsTemplate value)
    {
        try
        {
            _db.ExecuteStoredProc("sp_CreateSMSTemplate",
            [
                new SqlParameter("@SMSTemplateName", SqlDbType.NVarChar) { Value = value.SmsTemplateName },
                new SqlParameter("@Message",         SqlDbType.NVarChar) { Value = value.Message },
                new SqlParameter("@Language",        SqlDbType.Int)      { Value = value.Language }
            ]);
            return Json(new { Message = "Added Successfully" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(CreateSmsTemplate)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult SaveSmsTemplate([FromBody] SmsTemplate value)
    {
        try
        {
            _db.ExecuteStoredProc("sp_SaveSMSTemplate",
            [
                new SqlParameter("@SMSTemplateName", SqlDbType.NVarChar) { Value = value.SmsTemplateName },
                new SqlParameter("@Message",         SqlDbType.NVarChar) { Value = value.Message },
                new SqlParameter("@SMSTemplateId",   SqlDbType.NVarChar) { Value = value.SmsTemplateId },
                new SqlParameter("@Language",        SqlDbType.Int)      { Value = value.Language }
            ]);
            return Json(new { Message = "Added Successfully" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(SaveSmsTemplate)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult SmsAddUpdateGroup([FromBody] EmailSms.Employees value)
    {
        try
        {
            var subNos = value.SubNos is not null ? string.Join(",", value.SubNos) : string.Empty;
            _db.ExecuteStoredProc("sp_SMSAddUpdateGroup",
            [
                new SqlParameter("@SUB_NOs",   SqlDbType.NVarChar) { Value = subNos },
                new SqlParameter("@GroupName", SqlDbType.NVarChar) { Value = value.GroupName ?? string.Empty },
                new SqlParameter("@GroupID",   SqlDbType.Int)      { Value = value.GroupId },
                new SqlParameter("@IsUpdated", SqlDbType.Int)      { Value = value.IsUpdated }
            ]);
            return Json(new { Message = "Success" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(SmsAddUpdateGroup)); return Json(new { Message = "Fail" }); }
    }

    [HttpPost]
    public IActionResult GetSmsGroupDetails([FromBody] EmailSms.SmsGroup value)
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetSMSGroupDetails",
                [new SqlParameter("@GroupID", SqlDbType.NVarChar) { Value = value.GroupId }]);
            var list = ds.Tables[0].Rows.Cast<DataRow>()
                .Select(r => new EmailSms.Employees { SubNo = r["Mobile"].ToString() })
                .ToList();
            return Json(new { dtSUB_NOs = list });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(GetSmsGroupDetails)); return Json(new { Message = "Error" }); }
    }

    [HttpPost]
    public IActionResult DeleteSmsGroup([FromBody] EmailSms.EmailGroup value)
    {
        try
        {
            _db.ExecuteStoredProc("sp_DeleteSMSGroup",
                [new SqlParameter("@GroupID", SqlDbType.Int) { Value = value.GroupId }]);
            return Json(new { Message = "Deleted Successfully" });
        }
        catch (Exception ex) { _logger.LogError(ex, nameof(DeleteSmsGroup)); return Json(new { Message = "Error" }); }
    }

    // ── Logs ──────────────────────────────────────────────────────────────────

    [HttpGet]
    public IActionResult GetLogEmails()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetLogEmails");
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
            return Json(new { dtSendEmail = list });
        }
        catch { return Json(new { Fail = true }); }
    }

    [HttpPost]
    public IActionResult Send([FromBody] SendEmail value)
    {
        foreach (var emailId in value.EmailId ?? [])
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetGroupEmail",
                [new SqlParameter("@ID", SqlDbType.Int) { Value = emailId }]);
            var host = ds.Tables[1].Rows[0]["smtpsettings"].ToString()!;

            foreach (DataRow row in ds.Tables[0].Rows)
            {
                try
                {
                    DispatchGroupEmail(row, host, bodyField: "Body");
                    MarkGroupEmailSent(row["ID"].ToString()!);
                }
                catch (Exception ex)
                {
                    LogAuditFail("Send-inner", ex, formId: 4);
                }
            }
        }
        return Json(new { Message = "Email Sent" });
    }

    [HttpPost]
    public IActionResult DeleteEmail([FromBody] SendEmail value)
    {
        foreach (var emailId in value.EmailId ?? [])
        {
            try
            {
                _db.ExecuteStoredProcDataSet("sp_DeleteLogEmail",
                    [new SqlParameter("@Id", SqlDbType.Int) { Value = emailId }]);
            }
            catch { return Json(new { Message = "Fail" }); }
        }
        return Json(new { Message = "Deleted" });
    }

    [HttpGet]
    public IActionResult GetLogSms()
    {
        try
        {
            var ds      = _db.ExecuteStoredProcDataSet("sp_GetLogSMS");
            var list    = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new SmsTemplate
            {
                Id              = Convert.ToInt32(r["ID"]),
                SmsTemplateId   = Convert.ToInt32(r["SMSTemplateID"]),
                SmsTemplateName = r["SMSTemplateName"].ToString()!,
                SmsTo           = r["SMSTo"].ToString(),
                Message         = r["Message"].ToString()!
            }).ToList();
            var balance = ds.Tables[1].Rows[0][0].ToString();
            return Json(new { dtSendSMS = list, SMSBalance = balance });
        }
        catch { return Json(new { Fail = true }); }
    }

    [HttpPost]
    public IActionResult SendSms2([FromBody] SmsTemplate value)
    {
        var smsUser = _config["SMSSenderUserName"] ?? string.Empty;
        var smsPwd  = _config["SMSSenderPassword"] ?? string.Empty;
        var smsSid  = _config["SMSSenderID"]       ?? string.Empty;

        foreach (var smsId in value.SmsId ?? [])
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetGroupSMS",
                [new SqlParameter("@ID", SqlDbType.Int) { Value = smsId }]);
            var lang = string.IsNullOrEmpty(ds.Tables[0].Rows[0]["Language"].ToString()) ? "1" : ds.Tables[0].Rows[0]["Language"].ToString();

            foreach (DataRow row in ds.Tables[0].Rows)
            {
                try
                {
                    var mobile  = row["SMSTo"].ToString()!;
                    var msg     = row["Message"].ToString()!;
                    var url     = $"http://www.brazilboxtech.com/api/send.aspx?username={smsUser}&password={smsPwd}&language={lang}&sender={smsSid}&mobile=965{mobile}&message= {msg}";
                    var resp    = new HttpClient().GetStringAsync(url).Result;
                    int isSent  = resp.Contains("OK") ? 1 : 0;

                    _db.ExecuteStoredProc("sp_SMSLogMarkAsSent",
                    [
                        new SqlParameter("@ID",       SqlDbType.Int)      { Value = row["ID"].ToString() },
                        new SqlParameter("@IsSent",   SqlDbType.Int)      { Value = isSent },
                        new SqlParameter("@Language", SqlDbType.Int)      { Value = lang },
                        new SqlParameter("@Message",  SqlDbType.NVarChar) { Value = msg }
                    ]);
                }
                catch (Exception ex)
                {
                    LogAuditFail("SendSms2-inner", ex, formId: 4);
                }
            }
        }
        return Json(new { Message = "Success" });
    }

    [HttpPost]
    public IActionResult DeleteSms([FromBody] SmsTemplate value)
    {
        foreach (var smsId in value.SmsId ?? [])
        {
            try
            {
                _db.ExecuteStoredProcDataSet("sp_DeleteLogSMS",
                    [new SqlParameter("@ID", SqlDbType.Int) { Value = smsId }]);
            }
            catch { return Json(new { Message = "Fail" }); }
        }
        return Json(new { Message = "Deleted" });
    }

    [HttpPost]
    public IActionResult DeleteEmailTemplate([FromBody] SendEmail value)
    {
        try
        {
            _db.ExecuteStoredProcDataSet("sp_DeleteEmailTemplate",
                [new SqlParameter("@ID", SqlDbType.Int) { Value = value.TemplateId }]);
            return Json(new { Message = "Deleted" });
        }
        catch { return Json(new { Message = "Fail" }); }
    }

    [HttpPost]
    public IActionResult DeleteSmsTemplate([FromBody] SendEmail value)
    {
        try
        {
            _db.ExecuteStoredProcDataSet("sp_DeleteSMSTemplate",
                [new SqlParameter("@ID", SqlDbType.Int) { Value = value.TemplateId }]);
            return Json(new { Message = "Deleted" });
        }
        catch { return Json(new { Message = "Fail" }); }
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private static void DispatchGroupEmail(DataRow row, string host, string bodyField)
    {
        using var message = new MailMessage();
        message.To.Add(row["EmailTo"].ToString()!);
        message.From      = new MailAddress(row["EmailFrom"].ToString()!);
        message.Sender    = new MailAddress(row["EmailFrom"].ToString()!);
        message.Subject   = row["Subject"].ToString()!;
        message.Body      = row[bodyField].ToString();
        message.IsBodyHtml= true;
        new SmtpClient(host) { UseDefaultCredentials = true }.Send(message);
    }

    private void MarkGroupEmailSent(string id)
        => _db.ExecuteStoredProc("sp_GroupEmailMarkAsSent",
            [new SqlParameter("@ID", SqlDbType.Int) { Value = id }]);

    private string CurrentUid() => HttpContext.Session.GetString("EmpUID") ?? "0";

    private void LogAuditFail(string action, Exception ex, int formId = 1)
    {
        _logger.LogError(ex, "Action={Action} failed", action);
        try
        {
            _db.ExecuteStoredProc("sp_InsertAuditLog",
            [
                new SqlParameter("@FormId",     SqlDbType.Int)      { Value = formId },
                new SqlParameter("@ActionName", SqlDbType.VarChar)  { Value = action },
                new SqlParameter("@Result",     SqlDbType.VarChar)  { Value = "Fail" },
                new SqlParameter("@UserId",     SqlDbType.VarChar)  { Value = CurrentUid() },
                new SqlParameter("@ErrorMsg",   SqlDbType.NVarChar) { Value = ex.ToString().Replace("'", " ") }
            ]);
        }
        catch { /* swallow */ }
    }
}
