using Microsoft.AspNetCore.Mvc;
using Microsoft.Data.SqlClient;
using System.Data;
using System.Net.Mail;
using TIS.Filters;
using TIS.Helpers;
using TIS.Models;

namespace TIS.Controllers;

/// <summary>
/// Manages manual email dispatch, reminder triggers, and the email queue view.
/// All data access via stored procedures — zero inline SQL.
/// </summary>
public class SendEmailController : Controller
{
    private readonly DB _db;
    private readonly ILogger<SendEmailController> _logger;

    public SendEmailController(DB db, ILogger<SendEmailController> logger)
    {
        _db     = db;
        _logger = logger;
    }

    // ── Views ─────────────────────────────────────────────────────────────────

    [RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
    public IActionResult SendEmail() => View();

    // ── Email queue ───────────────────────────────────────────────────────────

    [RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
    [HttpGet]
    public IActionResult GetEmail()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetSendEmail");
            var list = ds.Tables[0].Rows.Cast<DataRow>().Select(r => new Models.SendEmail
            {
                Id        = Convert.ToInt32(r["Id"]),
                TemplateId= Convert.ToInt32(r["TemplateId"]),
                BillId    = Convert.ToInt32(r["Bill_Id"]),
                Subject   = r["Subject"].ToString(),
                EmailText = r["EmailText"].ToString(),
                EmailFrom = r["EmailFrom"].ToString(),
                EmailTo   = r["EmailTo"].ToString(),
                Cc        = r["CC"].ToString(),
                Sent      = Convert.ToBoolean(r["sent"]),
                SentOn    = r["senton"].ToString()
            }).ToList();
            return Json(new { dtSendEmail = list });
        }
        catch { return Json(new { Fail = true }); }
    }

    // ── Reminder triggers (called by scheduler / background jobs) ─────────────

    public void SetReminder()
    {
        _db.ExecuteStoredProcDataSet("sp_BillIdentification_Reminder");
        GetAndSendPendingEmail();
    }

    public void SetForceBillReminder()
    {
        _db.ExecuteStoredProcDataSet("sp_ForceBill_Reminder");
        GetAndSendPendingEmail();
    }

    public void SetForceBillReminderNew()
    {
        _db.ExecuteStoredProcDataSet("sp_SetForceBill_ReminderNew");
        GetAndSendPendingEmail();
    }

    public void SetBillReminderNew()
    {
        _db.ExecuteStoredProcDataSet("sp_SetBill_ReminderNew");
        GetAndSendPendingEmail();
    }

    public void SetBillApprovalReminderNew()
    {
        _db.ExecuteStoredProcDataSet("SP_BillApprovalReminder_New");
        GetAndSendPendingEmail();
    }

    // ── Send / save / delete ──────────────────────────────────────────────────

    [RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
    [HttpPost]
    public IActionResult Send([FromBody] Models.SendEmail value)
    {
        foreach (var bid in value.Bid ?? [])
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetEmail",
                [new SqlParameter("@bid", SqlDbType.Int) { Value = bid }]);
            var host = ds.Tables[2].Rows[0]["smtpsettings"].ToString()!;

            foreach (DataRow row in ds.Tables[0].Rows)
            {
                try
                {
                    var emailTo = row["EmailTo"].ToString()!;
                    var cc      = row["CC"].ToString()!;
                    if (!IsValidEmail(emailTo)) continue;
                    if (!string.IsNullOrEmpty(cc) && !IsValidEmail(cc)) continue;

                    using var message = new MailMessage();
                    message.To.Add(emailTo);
                    if (!string.IsNullOrEmpty(cc)) message.CC.Add(cc);
                    message.From      = new MailAddress(row["EmailFrom"].ToString()!);
                    message.Sender    = new MailAddress(row["EmailFrom"].ToString()!);
                    message.Subject   = row["Subject"].ToString()!;
                    message.Body      = row["EmailText"].ToString();
                    message.IsBodyHtml= true;
                    new SmtpClient(host) { UseDefaultCredentials = true }.Send(message);

                    _db.ExecuteStoredProcDataSet("sp_MarkAsSent",
                        [new SqlParameter("@id", SqlDbType.Int) { Value = row["Id"].ToString() }]);
                }
                catch (Exception ex)
                {
                    LogAuditFail("Send-inner", ex, formId: 4);
                    return Json(new { Message = "Fail" });
                }
            }
        }
        return Json(new { Message = "Email Sent" });
    }

    [RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
    [HttpPost]
    public IActionResult Save([FromBody] Models.SendEmail value)
    {
        try
        {
            _db.ExecuteStoredProcDataSet("sp_Save",
            [
                new SqlParameter("@Bill_Id",   SqlDbType.Int)      { Value = value.BillId },
                new SqlParameter("@EmailText", SqlDbType.NVarChar) { Value = value.EmailText ?? string.Empty },
                new SqlParameter("@EmailTo",   SqlDbType.NVarChar) { Value = value.EmailTo   ?? string.Empty },
                new SqlParameter("@CC",        SqlDbType.NVarChar) { Value = value.Cc        ?? string.Empty }
            ]);
            return Json(new { Message = "Success" });
        }
        catch { return Json(new { Fail = true }); }
    }

    [RoleAuthorize(Roles.Administrator, Roles.SuperAdmin)]
    [HttpPost]
    public IActionResult DeleteEmail([FromBody] Models.SendEmail value)
    {
        foreach (var emailId in value.EmailId ?? [])
        {
            try
            {
                _db.ExecuteStoredProcDataSet("sp_DeleteEmail",
                    [new SqlParameter("@Id", SqlDbType.Int) { Value = emailId }]);
            }
            catch { return Json(new { Message = "Fail" }); }
        }
        return Json(new { Message = "Deleted" });
    }

    // ── Pending email dispatcher (shared by all reminder methods) ─────────────

    [HttpGet]
    public IActionResult GetAndSendPendingEmail()
    {
        try
        {
            var ds   = _db.ExecuteStoredProcDataSet("sp_GetPendingEmail");
            var smtp = ds.Tables[2].Rows[0]["smtpsettings"].ToString()!;

            foreach (DataRow dr in ds.Tables[0].Rows)
            {
                try
                {
                    using var mail = new MailMessage();
                    mail.To.Add(dr["EmailTo"].ToString()!);
                    if (!string.IsNullOrEmpty(dr["CC"].ToString()))
                        mail.CC.Add(dr["CC"].ToString()!);
                    mail.From      = new MailAddress(dr["EmailFrom"].ToString()!);
                    mail.Sender    = new MailAddress(dr["EmailFrom"].ToString()!);
                    mail.Subject   = dr["Subject"].ToString()!;
                    mail.Body      = dr["EmailText"].ToString();
                    mail.IsBodyHtml= true;
                    new SmtpClient(smtp) { UseDefaultCredentials = true }.Send(mail);

                    _db.ExecuteStoredProcDataSet("sp_MarkAsSent",
                        [new SqlParameter("@id", SqlDbType.Int) { Value = dr["Id"].ToString() }]);
                }
                catch (Exception ex)
                {
                    LogAuditFail("GetAndSendPendingEmail-inner", ex, formId: 4);
                    return Json(new { Message = "Fail" });
                }
            }
            return Json(new { Message = "Email Sent" });
        }
        catch { return Json(new { Fail = true }); }
    }

    // ── Private helpers ───────────────────────────────────────────────────────

    private static bool IsValidEmail(string email)
    {
        if (string.IsNullOrWhiteSpace(email)) return false;
        int atIdx  = email.IndexOf('@');
        int dotIdx = email.LastIndexOf('.');
        return atIdx > 0 && dotIdx > atIdx + 1 && dotIdx < email.Length - 1;
    }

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
